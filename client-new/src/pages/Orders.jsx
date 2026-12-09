import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/Navbar";
import { toLocalDateKey } from "../utils/date";
import { exportOrdersToCsv } from "../utils/csv";
import { openWhatsAppOrderMessage } from "../utils/whatsapp";
import { getSlaStatus } from "../utils/sla";
import { useLiveEvents } from "../hooks/useLiveEvents";
import InvoiceModal from "../components/InvoiceModal";
import BatchManifestModal from "../components/BatchManifestModal";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import {
  FiPackage,
  FiUser,
  FiTruck,
  FiCheckCircle,
  FiSend,
  FiClock,
  FiShield,
  FiSearch,
  FiFilter,
  FiChevronLeft,
  FiChevronRight,
  FiCalendar,
  FiCopy,
  FiRotateCcw,
  FiDownload,
  FiPrinter,
  FiEdit2,
  FiXCircle,
  FiX,
  FiZap,
  FiMapPin,
  FiKey,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import Swal from "sweetalert2";

function Orders() {
  const [isLoading, setIsLoading] = useState(null);
  const [orders, setOrders] = useState([]);
  const [deliveryBoys, setDeliveryBoys] = useState([]);
  const [selectedBoy, setSelectedBoy] = useState({});
  const [loading, setLoading] = useState(true);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [editOrder, setEditOrder] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [autoDispatching, setAutoDispatching] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkRiderId, setBulkRiderId] = useState("");
  const [manifestOpen, setManifestOpen] = useState(false);
  const [bundleSuggestions, setBundleSuggestions] = useState([]);

  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [slotFilter, setSlotFilter] = useState("All");
  const [branchFilter, setBranchFilter] = useState("All");
  const [branches, setBranches] = useState([]);
  const [boyFilter, setBoyFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 10;

  const refreshOrders = useCallback(() => {
    Promise.all([
      API.get("/orders"),
      API.get("/users/delivery-boys"),
      API.get("/orders/bundle-suggestions").catch(() => ({ data: [] })),
      API.get("/branches").catch(() => ({ data: [] })),
    ])
      .then(([ordersRes, boysRes, bundleRes, branchRes]) => {
        setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
        setDeliveryBoys(Array.isArray(boysRes.data) ? boysRes.data : []);
        setBundleSuggestions(Array.isArray(bundleRes.data) ? bundleRes.data : []);
        setBranches(Array.isArray(branchRes.data) ? branchRes.data : []);
      })
      .catch((error) => {
        console.error("Error loading orders:", error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    refreshOrders();
  }, [refreshOrders]);

  useLiveEvents((ev) => {
    if (ev?.type?.startsWith("order:")) {
      refreshOrders();
    }
  }, true);

  const handleResendOtp = async (order) => {
    try {
      const { data } = await API.post(`/orders/${order.orderId}/resend-otp`);
      if (data?.order) {
        setOrders((prev) => prev.map((o) => (o.orderId === order.orderId ? data.order : o)));
      }
      const ask = await Swal.fire({
        icon: "success",
        title: `New OTP: ${data.verificationCode}`,
        text: "Share this new verification OTP with the customer via WhatsApp?",
        showCancelButton: true,
        confirmButtonText: "Send on WhatsApp",
        confirmButtonColor: "#10b981",
        background: "#1e293b",
        color: "#fff",
      });
      if (ask.isConfirmed) {
        openWhatsAppOrderMessage(
          order,
          `Your new HubCenter delivery verification OTP for #${order.orderId} is ${data.verificationCode}.`
        );
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "OTP Regeneration Failed",
        text: err.response?.data?.message || "Could not regenerate OTP.",
        background: "#1e293b",
        color: "#fff",
      });
    }
  };

  const assignHandler = async (orderId, currentAssignedId) => {
    const deliveryBoyId = selectedBoy[orderId] ?? currentAssignedId;

    if (!deliveryBoyId) {
      return Swal.fire({
        icon: "warning",
        title: "Wait!",
        text: "Please select a delivery partner",
        confirmButtonColor: "#4f46e5",
        background: "#1e293b",
        color: "#fff",
      });
    }

    try {
      setIsLoading(orderId);
      const { data } = await API.put("/orders/assign", {
        orderId,
        deliveryBoyId,
      });

      Swal.fire({
        icon: "success",
        title: "Assigned!",
        text: "Delivery partner assigned successfully!",
        timer: 2000,
        showConfirmButton: false,
        background: "#1e293b",
        color: "#fff",
      });

      const updatedOrder = data?.order;
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order.orderId === orderId
            ? {
                ...order,
                ...(updatedOrder || {}),
                orderStatus: updatedOrder?.orderStatus || "Assigned",
                assignedDeliveryBoy:
                  updatedOrder?.assignedDeliveryBoy ||
                  deliveryBoys.find((b) => b._id === deliveryBoyId) ||
                  order.assignedDeliveryBoy,
                assignedAt: updatedOrder?.assignedAt || new Date().toISOString(),
              }
            : order
        )
      );
    } catch (error) {
      console.error("Assignment failed", error);
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text:
          error.response?.data?.message ||
          "Something went wrong during assignment.",
        confirmButtonColor: "#ef4444",
        background: "#1e293b",
        color: "#fff",
      });
    } finally {
      setIsLoading(null);
    }
  };

  const handleAutoDispatch = async () => {
    try {
      setAutoDispatching(true);
      const { data } = await API.post("/orders/auto-assign");
      if (Array.isArray(data?.orders) && data.orders.length > 0) {
        const updatedMap = new Map(data.orders.map((o) => [o.orderId, o]));
        setOrders((prev) => prev.map((o) => updatedMap.get(o.orderId) || o));
      }
      Swal.fire({
        icon: data?.assignedCount > 0 ? "success" : "info",
        title: "Smart Auto-Dispatch",
        text: data?.message || "Auto-dispatch complete.",
        background: "#1e293b",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Auto-Dispatch Failed",
        text: err.response?.data?.message || "Unable to auto-assign orders.",
        background: "#1e293b",
        color: "#fff",
      });
    } finally {
      setAutoDispatching(false);
    }
  };

  const handleVerifyRx = async (orderId, approved) => {
    try {
      const { data } = await API.put(`/orders/${orderId}/rx-verify`, { approved });
      setOrders((prev) => prev.map((o) => (o.orderId === orderId ? data : o)));
      Swal.fire({
        icon: "success",
        title: approved ? "Rx Approved for Dispatch" : "Rx Marked Rejected",
        timer: 1400,
        showConfirmButton: false,
        background: "#1e293b",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Rx Action Failed",
        text: err.response?.data?.message || "Could not verify prescription.",
        background: "#1e293b",
        color: "#fff",
      });
    }
  };

  const handleSealOrder = async (orderId) => {
    const res = await Swal.fire({
      title: `Seal Package (${orderId})`,
      input: "text",
      inputPlaceholder: "Scan/Type Seal Tag or leave blank to auto-generate",
      showCancelButton: true,
      confirmButtonText: "Apply Security Seal",
      confirmButtonColor: "#7c3aed",
      background: "#1e293b",
      color: "#fff",
    });
    if (!res.isConfirmed) return;
    try {
      const { data } = await API.put(`/orders/${orderId}/seal`, {
        sealNumber: res.value || "",
      });
      if (data?.order) {
        setOrders((prev) => prev.map((o) => (o.orderId === orderId ? data.order : o)));
      }
      Swal.fire({
        icon: "success",
        title: data?.message || "Security Seal Applied",
        timer: 1400,
        showConfirmButton: false,
        background: "#1e293b",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Seal Failed",
        text: err.response?.data?.message || "Could not seal package.",
        background: "#1e293b",
        color: "#fff",
      });
    }
  };

  const handleApproveRequest = async (orderId) => {
    try {
      setIsLoading(orderId);
      const { data } = await API.put(`/orders/${orderId}/approve`);
      if (data?.order) {
        setOrders((prev) => prev.map((o) => (o.orderId === orderId ? data.order : o)));
      }
      Swal.fire({
        icon: "success",
        title: "Request Approved",
        timer: 1400,
        showConfirmButton: false,
        background: "#1e293b",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Approval Failed",
        text: err.response?.data?.message || "Could not approve order.",
        background: "#1e293b",
        color: "#fff",
      });
    } finally {
      setIsLoading(null);
    }
  };

  const handleRescheduleOrder = async (orderId) => {
    const res = await Swal.fire({
      title: `Reschedule ${orderId}`,
      input: "select",
      inputOptions: {
        "Today Evening (4PM-8PM)": "Today Evening (4PM-8PM)",
        "Tomorrow Morning (9AM-12PM)": "Tomorrow Morning (9AM-12PM)",
        "Tomorrow Evening (4PM-8PM)": "Tomorrow Evening (4PM-8PM)",
      },
      showCancelButton: true,
      confirmButtonColor: "#4f46e5",
      background: "#0f172a",
      color: "#fff",
    });
    if (!res.isConfirmed || !res.value) return;

    try {
      setIsLoading(orderId);
      const { data } = await API.put(`/orders/${orderId}/reschedule`, { slot: res.value });
      if (data?.order) {
        setOrders((prev) => prev.map((o) => (o.orderId === orderId ? data.order : o)));
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Reschedule Failed",
        text: err.response?.data?.message || "Could not reschedule order.",
        background: "#1e293b",
        color: "#fff",
      });
    } finally {
      setIsLoading(null);
    }
  };

  const handleBulkAssign = async () => {
    if (selectedIds.length === 0 || !bulkRiderId) return;
    try {
      const { data } = await API.put("/orders/bulk-assign", {
        orderIds: selectedIds,
        deliveryBoyId: bulkRiderId,
      });
      if (Array.isArray(data?.orders)) {
        const map = new Map(data.orders.map((o) => [o.orderId, o]));
        setOrders((prev) => prev.map((o) => map.get(o.orderId) || o));
      }
      setSelectedIds([]);
      Swal.fire({
        icon: "success",
        title: "Bulk Assigned",
        text: data?.message || "Selected orders assigned.",
        background: "#1e293b",
        color: "#fff",
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Bulk Assign Failed",
        text: err.response?.data?.message || "Failed to assign selected orders.",
        background: "#1e293b",
        color: "#fff",
      });
    }
  };

  const toggleSelectOrder = (orderId) => {
    setSelectedIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const selectedOrdersList = orders.filter((o) => selectedIds.includes(o.orderId));

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editOrder) return;
    try {
      setSavingEdit(true);
      const { data } = await API.put(`/orders/${editOrder.orderId}`, {
        customerName: editOrder.customerName,
        contact: editOrder.contact,
        address: editOrder.address,
        city: editOrder.city,
        zipCode: editOrder.zipCode,
        totalAmount: Number(editOrder.totalAmount) || 0,
        paymentMethod: editOrder.paymentMethod,
        priority: editOrder.priority || "Normal",
        clinicalUrgency: editOrder.clinicalUrgency || "Normal",
        urgencyNotes: editOrder.urgencyNotes || "",
        requiresColdChain: Boolean(editOrder.requiresColdChain),
        requiresPrescription: Boolean(editOrder.requiresPrescription),
      });
      const updated = data?.order;
      if (updated) {
        setOrders((prev) =>
          prev.map((o) =>
            o.orderId === editOrder.orderId ? { ...o, ...updated } : o
          )
        );
      }
      setEditOrder(null);
      Swal.fire({
        icon: "success",
        title: "Order Updated",
        timer: 1800,
        showConfirmButton: false,
        background: "#1e293b",
        color: "#fff",
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: error.response?.data?.message || "Could not update order.",
        background: "#1e293b",
        color: "#fff",
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCancelOrder = async (order) => {
    const result = await Swal.fire({
      title: `Cancel ${order.orderId}?`,
      input: "text",
      inputLabel: "Cancellation Reason",
      inputPlaceholder: "e.g. Customer requested cancellation",
      showCancelButton: true,
      confirmButtonText: "Confirm Cancel",
      confirmButtonColor: "#e11d48",
      background: "#0f172a",
      color: "#fff",
    });
    if (!result.isConfirmed) return;

    try {
      setIsLoading(order.orderId);
      const { data } = await API.put(`/orders/${order.orderId}/cancel`, {
        reason: result.value || "Cancelled by admin",
      });
      const updated = data?.order;
      setOrders((prev) =>
        prev.map((o) =>
          o.orderId === order.orderId ? { ...o, ...(updated || {}), orderStatus: "Cancelled" } : o
        )
      );
      Swal.fire({
        icon: "success",
        title: "Order Cancelled",
        timer: 1800,
        showConfirmButton: false,
        background: "#1e293b",
        color: "#fff",
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Cancel Failed",
        text: error.response?.data?.message || "Unable to cancel order.",
        background: "#1e293b",
        color: "#fff",
      });
    } finally {
      setIsLoading(null);
    }
  };

  const getDeliveryBoyName = (boyData) => {
    if (boyData && typeof boyData === "object" && boyData.name) {
      return boyData.name;
    }
    if (boyData && typeof boyData === "string" && Array.isArray(deliveryBoys)) {
      const boy = deliveryBoys.find((b) => b._id === boyData);
      return boy ? boy.name : "Agent Not Found";
    }
    return "Unassigned";
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "---";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "Invalid Date";

    return date.toLocaleString("en-US", {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const filteredOrders = orders.filter((order) => {
    const query = searchTerm.toLowerCase();
    const matchesSearch =
      !query ||
      order.orderId?.toLowerCase().includes(query) ||
      order.customerName?.toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "All" || order.orderStatus === statusFilter;

    const matchesSlot =
      slotFilter === "All" || (order.deliverySlot || "Anytime") === slotFilter;

    const matchesBranch =
      branchFilter === "All" || (order.branchCode || "MAIN") === branchFilter;

    const matchesBoy =
      boyFilter === "All" || order.assignedDeliveryBoy?.name === boyFilter;

    let matchesDate = true;
    if (dateFilter) {
      matchesDate =
        toLocalDateKey(order.assignedAt || order.createdAt) === dateFilter;
    }

    return matchesSearch && matchesStatus && matchesSlot && matchesBranch && matchesDate && matchesBoy;
  });

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const safePage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const indexOfLastItem = safePage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentOrders = filteredOrders.slice(indexOfFirstItem, indexOfLastItem);

  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("All");
    setSlotFilter("All");
    setBranchFilter("All");
    setBoyFilter("All");
    setDateFilter("");
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200">
      <Navbar />

      <div className="p-4 sm:p-6 md:p-10 max-w-[1500px] mx-auto">
        {/* Header Section */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between mb-8 gap-6 pb-6 border-b border-slate-800/60">
          <div>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white flex items-center gap-4">
              <FiPackage className="text-indigo-500 scale-110 shrink-0" />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400">
                Order Registry
              </span>
            </h2>
            <p className="text-slate-400 mt-2.5 font-medium max-w-lg">
              Advanced logistics command center for HubCenter dispatch operations
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={autoDispatching}
              onClick={handleAutoDispatch}
              className="flex items-center gap-2 bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-violet-200 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
            >
              <FiZap size={15} />
              {autoDispatching ? "Dispatching..." : "Auto-Dispatch"}
            </button>

            <button
              type="button"
              onClick={() => exportOrdersToCsv(filteredOrders, `hubcenter-orders-${filteredOrders.length}.csv`)}
              className="flex items-center gap-2 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
            >
              <FiDownload size={15} />
              Export CSV
            </button>

            <div className="grid grid-cols-2 sm:flex bg-slate-900/60 backdrop-blur-xl px-4 md:px-7 py-4 rounded-2xl border border-slate-800/80 shadow-xl gap-4 md:gap-6">
              <div className="flex flex-col items-start md:items-end">
                <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold">
                  Active Fleet
                </span>
                <span className="text-indigo-400 font-mono text-xl md:text-2xl font-semibold">
                  {deliveryBoys.length} Agents
                </span>
              </div>
              <div className="hidden sm:block h-10 w-[1px] bg-slate-800"></div>
              <div className="flex flex-col items-start">
                <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold">
                  Matching Results
                </span>
                <span className="text-emerald-400 font-mono text-xl md:text-2xl font-semibold">
                  {filteredOrders.length} Orders
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 mb-6">
          <div className="lg:col-span-4 relative group">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
            <input
              type="text"
              placeholder="Search ID or Customer..."
              className="w-full bg-slate-900/50 border border-slate-800 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all text-slate-200"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="lg:col-span-2 relative group">
            <FiFilter
              className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-300 ${
                statusFilter !== "All" ? "text-indigo-400" : "text-slate-500"
              }`}
            />
            <select
              className="w-full bg-slate-900/50 border border-slate-800 rounded-xl py-3 pl-12 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none text-slate-200 cursor-pointer transition-all hover:border-slate-700"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All" className="bg-slate-900 text-slate-300">
                All Status
              </option>
              <option value="Requested" className="bg-slate-900">
                Requested (Approval)
              </option>
              <option value="Pending" className="bg-slate-900">
                Pending
              </option>
              <option value="Assigned" className="bg-slate-900">
                Assigned
              </option>
              <option value="Out for Delivery" className="bg-slate-900">
                Out for Delivery
              </option>
              <option value="Delivered" className="bg-slate-900">
                Delivered
              </option>
              <option value="Failed Attempt" className="bg-slate-900">
                Failed Attempt
              </option>
              <option value="Cancelled" className="bg-slate-900">
                Cancelled
              </option>
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          <div className="lg:col-span-2 flex gap-2">
            <select
              className="w-2/3 bg-slate-900/50 border border-slate-800 rounded-xl py-3 px-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-xs text-slate-200 cursor-pointer"
              value={slotFilter}
              onChange={(e) => {
                setSlotFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All" className="bg-slate-900">All Slots</option>
              <option value="Anytime" className="bg-slate-900">Anytime</option>
              <option value="Morning (8AM-12PM)" className="bg-slate-900">Morning (8AM-12PM)</option>
              <option value="Afternoon (12PM-4PM)" className="bg-slate-900">Afternoon (12PM-4PM)</option>
              <option value="Evening (4PM-8PM)" className="bg-slate-900">Evening (4PM-8PM)</option>
              <option value="Night Emergency (8PM-11PM)" className="bg-slate-900">Night (8PM-11PM)</option>
            </select>
            <select
              className="w-1/3 bg-slate-900/50 border border-slate-800 rounded-xl py-3 px-2 focus:outline-none text-xs text-slate-200 cursor-pointer"
              value={branchFilter}
              onChange={(e) => {
                setBranchFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All" className="bg-slate-900">All Hubs</option>
              <option value="MAIN" className="bg-slate-900">MAIN</option>
              {branches.map((b) => (
                <option key={b._id} value={b.code} className="bg-slate-900">
                  {b.code}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-1 relative group">
            <FiUser
              className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors duration-300 ${
                boyFilter !== "All" ? "text-indigo-400" : "text-slate-500"
              }`}
            />
            <select
              className="w-full bg-slate-900/50 border border-slate-800 rounded-xl py-3 pl-9 pr-4 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none text-xs text-slate-200 cursor-pointer transition-all hover:border-slate-700"
              value={boyFilter}
              onChange={(e) => {
                setBoyFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All" className="bg-slate-900 text-slate-300">
                All Delivery Boys
              </option>
              {deliveryBoys.map((boy) => (
                <option key={boy._id} value={boy.name} className="bg-slate-900 text-white">
                  {boy.name}
                </option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          <div className="lg:col-span-2 relative">
            <FiCalendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="date"
              className="w-full bg-slate-900/50 border border-slate-800 rounded-xl py-3 pl-12 pr-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-200 cursor-pointer [color-scheme:dark]"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="lg:col-span-1">
            <button
              type="button"
              onClick={resetFilters}
              title="Reset Filters"
              className="w-full h-full min-h-[46px] flex items-center justify-center gap-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 rounded-xl px-3 py-3 text-xs font-bold transition-all cursor-pointer"
            >
              <FiRotateCcw size={15} />
              <span className="lg:hidden">Reset</span>
            </button>
          </div>
        </div>

        {/* Same-Destination Bundle Suggestions */}
        {bundleSuggestions.length > 0 && (
          <div className="mb-4 p-4 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black uppercase tracking-wider text-cyan-300">
                Smart Consolidation ({bundleSuggestions.length} Same-Destination Bundle
                {bundleSuggestions.length > 1 ? "s" : ""})
              </p>
              <span className="text-[11px] text-slate-400">
                Pending/Assigned orders to identical customer &amp; ZIP
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {bundleSuggestions.map((b) => (
                <div
                  key={b.key}
                  className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-slate-950/80 border border-cyan-500/20 text-xs"
                >
                  <div>
                    <span className="font-bold text-white">{b.customerName}</span>{" "}
                    <span className="text-slate-400">({b.zipCode})</span>
                    <p className="text-[10px] font-mono text-cyan-300">
                      {b.orderIds.join(", ")} • ₹{(b.totalAmount || 0).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(b.orderIds)}
                    className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-black uppercase cursor-pointer"
                  >
                    Select {b.orderIds.length}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bulk Actions Bar */}
        {selectedIds.length > 0 && (
          <div className="mb-4 p-4 rounded-2xl bg-indigo-950/60 border border-indigo-500/40 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-black uppercase tracking-wider text-indigo-200">
              {selectedIds.length} Order(s) Selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkRiderId}
                onChange={(e) => setBulkRiderId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs text-white"
              >
                <option value="">Assign selected to...</option>
                {deliveryBoys.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!bulkRiderId}
                onClick={handleBulkAssign}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                Bulk Assign
              </button>
              <button
                type="button"
                onClick={() => setManifestOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
              >
                Print Batch Manifest
              </button>
              <button
                type="button"
                onClick={() =>
                  exportOrdersToCsv(selectedOrdersList, `hubcenter-selected-${selectedIds.length}.csv`)
                }
                className="px-3.5 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold cursor-pointer"
              >
                Export Selected
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Mobile Card Stack (App-Style) */}
        <div className="md:hidden space-y-3 mb-6">
          {loading ? (
            <PageSkeleton cards={0} rows={5} />
          ) : currentOrders.length === 0 ? (
            <EmptyState
              icon={FiPackage}
              title="No Dispatch Orders"
              description="No orders match your current filters."
            />
          ) : (
            currentOrders.map((o) => {
              const isDelivered = o.orderStatus?.toLowerCase() === "delivered";
              const isCancelled = o.orderStatus === "Cancelled";
              const isLocked = isDelivered || isCancelled;
              const currentAssignedId = o.assignedDeliveryBoy?._id || "";

              return (
                <div
                  key={o._id}
                  className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(o.orderId)}
                        onChange={() => toggleSelectOrder(o.orderId)}
                      />
                      <div>
                        <span className="font-mono font-black text-indigo-300 text-sm">
                          #{o.orderId}
                        </span>
                        <p className="font-bold text-white text-sm">{o.customerName}</p>
                        <p className="text-[11px] text-slate-400">
                          {o.city} • {o.paymentMethod} • ₹{(o.totalAmount || 0).toLocaleString()}
                        </p>
                      </div>
                    </label>
                    <span className="px-2.5 py-1 rounded-full bg-white/10 text-[10px] font-black uppercase text-slate-200">
                      {o.orderStatus}
                    </span>
                  </div>

                  {!isLocked && (
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedBoy[o.orderId] ?? currentAssignedId}
                        onChange={(e) =>
                          setSelectedBoy({ ...selectedBoy, [o.orderId]: e.target.value })
                        }
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-xl py-2 px-3 text-xs text-white"
                      >
                        <option value="">Select Rider...</option>
                        {deliveryBoys.map((d) => (
                          <option key={d._id} value={d._id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                      {o.orderStatus === "Requested" ? (
                        <button
                          type="button"
                          onClick={() => handleApproveRequest(o.orderId)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black uppercase cursor-pointer"
                        >
                          Approve
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => assignHandler(o.orderId, currentAssignedId)}
                          className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase cursor-pointer"
                        >
                          Assign
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-white/10">
                    {o.rxImageUrl && o.rxApproved !== true && (
                      <button
                        type="button"
                        onClick={() => handleVerifyRx(o.orderId, true)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-bold cursor-pointer"
                      >
                        Verify Rx
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSealOrder(o.orderId)}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 ${
                        o.sealNumber
                          ? "bg-violet-500/20 text-violet-300 border border-violet-500/40"
                          : "bg-slate-800 text-slate-300"
                      }`}
                      title="Apply Tamper-Evident Security Seal"
                    >
                      <FiShield size={12} /> {o.sealNumber || "Seal"}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/admin/create", { state: { cloneOrder: o } })}
                      className="p-2 rounded-lg bg-slate-800 text-emerald-300 cursor-pointer"
                      title="Clone Order"
                    >
                      <FiCopy size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(o)}
                      className="p-2 rounded-lg bg-slate-800 text-indigo-300 cursor-pointer"
                      title="Print Slip"
                    >
                      <FiPrinter size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openWhatsAppOrderMessage(o)}
                      className="p-2 rounded-lg bg-emerald-500/15 text-emerald-300 cursor-pointer"
                      title="WhatsApp"
                    >
                      <FaWhatsapp size={14} />
                    </button>
                    {!isLocked && (
                      <button
                        type="button"
                        onClick={() => handleCancelOrder(o)}
                        className="p-2 rounded-lg bg-rose-500/15 text-rose-400 cursor-pointer"
                        title="Cancel"
                      >
                        <FiXCircle size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Table Container */}
        <div className="hidden md:block overflow-x-auto rounded-[1.5rem] md:rounded-[2rem] border border-slate-800/60 bg-slate-900/40 backdrop-blur-xl shadow-2xl relative">
          <table className="w-full text-left border-collapse min-w-[1150px]">
            <thead>
              <tr className="bg-slate-800/40 text-slate-400 uppercase text-[10px] md:text-[11px] tracking-[0.25em] font-black">
                <th className="px-4 py-6 text-center w-12">
                  <input
                    type="checkbox"
                    checked={
                      currentOrders.length > 0 &&
                      currentOrders.every((o) => selectedIds.includes(o.orderId))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds((prev) => [
                          ...new Set([...prev, ...currentOrders.map((o) => o.orderId)]),
                        ]);
                      } else {
                        const pageSet = new Set(currentOrders.map((o) => o.orderId));
                        setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
                      }
                    }}
                  />
                </th>
                <th className="px-4 py-6 text-center w-14">Sr.No</th>
                <th className="px-6 py-6">Reference</th>
                <th className="px-6 py-6">Customer Profile</th>
                <th className="px-6 py-6">Payment</th>
                <th className="px-6 py-6">Lifecycle Status</th>
                <th className="px-6 py-6">Assigned Operative</th>
                <th className="px-6 py-6">Dispatch Time</th>
                <th className="px-6 py-6">Select Partner</th>
                <th className="px-6 md:px-10 py-6 text-center">Operation</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/50">
              {currentOrders.map((o, index) => {
                const isDelivered = o.orderStatus?.toLowerCase() === "delivered";
                const isCancelled = o.orderStatus === "Cancelled";
                const isFailed = o.orderStatus === "Failed Attempt";
                const isLocked = isDelivered || isCancelled;
                const srNo = indexOfFirstItem + index + 1;
                const currentAssignedId = o.assignedDeliveryBoy?._id || "";

                return (
                  <tr
                    key={o._id}
                    className="group hover:bg-slate-400/[0.04] transition-all"
                  >
                    <td className="px-4 py-6 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(o.orderId)}
                        onChange={() => toggleSelectOrder(o.orderId)}
                      />
                    </td>
                    <td className="px-4 py-6 text-center font-mono text-slate-500">
                      {srNo}
                    </td>
                    <td className="px-6 py-6">
                      <div className="font-bold text-lg text-indigo-300 group-hover:text-indigo-200 transition-colors">
                        {o.orderId}
                      </div>
                      {(() => {
                        const sla = getSlaStatus(o);
                        return (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {o.priority === "Urgent" && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[9px] font-black uppercase">
                                Urgent
                              </span>
                            )}
                            {o.clinicalUrgency && o.clinicalUrgency !== "Routine" && (
                              <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-500/35 text-[9px] font-black uppercase">
                                {o.clinicalUrgency}
                              </span>
                            )}
                            {o.requiresColdChain && (
                              <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[9px] font-black uppercase">
                                Cold-Chain
                              </span>
                            )}
                            {o.requiresPrescription && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase">
                                {o.rxImageUrl
                                  ? o.rxApproved === true
                                    ? "Rx OK"
                                    : o.rxApproved === false
                                      ? "Rx Rejected"
                                      : "Rx Pending"
                                  : "Rx"}
                              </span>
                            )}
                            {o.deliverySlot && o.deliverySlot !== "Anytime" && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[9px] font-bold">
                                {o.deliverySlot}
                              </span>
                            )}
                            {o.branchCode && o.branchCode !== "MAIN" && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[9px] font-black">
                                HUB:{o.branchCode}
                              </span>
                            )}
                            {o.scheduledFor && (
                              <span className="px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30 text-[9px] font-bold">
                                Sched {new Date(o.scheduledFor).toLocaleDateString()}
                              </span>
                            )}
                            {sla.label && (
                              <span className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase ${sla.badgeClass}`}>
                                {sla.label}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center text-sm font-black text-white shadow-xl">
                          {o.customerName?.charAt(0) || "C"}
                        </div>
                        <span className="text-slate-100 font-semibold">
                          {o.customerName}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <span
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border ${
                          o.paymentMethod === "COD"
                            ? "bg-orange-500/10 text-orange-400 border-orange-500/20"
                            : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                        }`}
                      >
                        {o.paymentMethod || "N/A"}
                      </span>
                    </td>
                    <td className="px-6 py-6">
                      <span
                        className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-[0.15em] border ${
                          isDelivered
                            ? "bg-emerald-500/5 text-emerald-300 border-emerald-500/20"
                            : isCancelled || isFailed
                              ? "bg-rose-500/10 text-rose-300 border-rose-500/30"
                              : "bg-amber-500/5 text-amber-300 border-amber-500/20"
                        }`}
                      >
                        {isDelivered ? (
                          <FiCheckCircle />
                        ) : isCancelled ? (
                          <FiXCircle />
                        ) : (
                          <FiTruck className="animate-pulse" />
                        )}
                        {o.orderStatus}
                      </span>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-3">
                        <FiShield
                          className={
                            o.assignedDeliveryBoy
                              ? "text-indigo-400 drop-shadow-[0_0_8px_rgba(129,140,248,0.5)]"
                              : "text-slate-600"
                          }
                        />
                        <span
                          className={
                            o.assignedDeliveryBoy
                              ? "text-slate-200 font-black tracking-wide text-xs"
                              : "text-slate-500 italic font-light text-xs"
                          }
                        >
                          {getDeliveryBoyName(o.assignedDeliveryBoy)}
                        </span>
                        {o.assignedDeliveryBoy?.currentLocation?.lat != null && (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${o.assignedDeliveryBoy.currentLocation.lat},${o.assignedDeliveryBoy.currentLocation.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="View Live Rider GPS Pin"
                            className="p-1.5 rounded-lg bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/30 transition-colors"
                          >
                            <FiMapPin size={12} />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex flex-col gap-1 border-l border-slate-800 pl-3 ml-1">
                        <div className="flex items-center gap-2 text-slate-400">
                          <FiClock size={12} className="opacity-60" />
                          <span className="text-[11px] font-bold tracking-tight">
                            {formatDateTime(o.assignedAt || o.createdAt)}
                          </span>
                        </div>
                        <div className="text-[9px] text-slate-500 font-medium uppercase ml-5 tracking-tighter">
                          System Logged
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="relative min-w-[180px]">
                        <select
                          disabled={isLocked}
                          value={selectedBoy[o.orderId] ?? currentAssignedId}
                          className={`w-full bg-slate-950/70 border ${
                            isLocked
                              ? "border-slate-800 opacity-40 cursor-not-allowed"
                              : "border-slate-700 hover:border-indigo-500/80 cursor-pointer"
                          } text-slate-200 py-2.5 px-4 pr-10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm appearance-none`}
                          onChange={(e) =>
                            setSelectedBoy({
                              ...selectedBoy,
                              [o.orderId]: e.target.value,
                            })
                          }
                        >
                          <option value="" className="bg-slate-900">
                            Select Agent...
                          </option>
                          {deliveryBoys.map((d) => (
                            <option
                              key={d._id}
                              value={d._id}
                              className="bg-slate-900 text-white"
                            >
                              {d.name} {d.isAvailable === false ? "(Offline)" : "(Online)"}
                            </option>
                          ))}
                        </select>
                        <FiUser
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                          size={14}
                        />
                      </div>
                    </td>
                    <td className="px-6 md:px-10 py-6 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {o.orderStatus === "Requested" ? (
                          <button
                            type="button"
                            disabled={isLoading === o.orderId}
                            onClick={() => handleApproveRequest(o.orderId)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                          >
                            <FiCheckCircle /> Approve
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isLocked || isLoading === o.orderId}
                            onClick={() => assignHandler(o.orderId, currentAssignedId)}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all active:scale-95 ${
                              isLocked
                                ? "bg-slate-800 text-slate-500 border border-slate-700"
                                : "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg hover:-translate-y-0.5 cursor-pointer"
                            } ${isLoading === o.orderId ? "opacity-80 cursor-not-allowed" : ""}`}
                          >
                            {isLoading === o.orderId ? (
                              <>
                                <AiOutlineLoading3Quarters className="animate-spin text-sm" />
                                Wait...
                              </>
                            ) : isDelivered ? (
                              <>
                                <FiSend />
                                Archived
                              </>
                            ) : isCancelled ? (
                              <>
                                <FiXCircle />
                                Cancelled
                              </>
                            ) : (
                              <>
                                <FiSend />
                                Dispatch
                              </>
                            )}
                          </button>
                        )}

                        {o.rxImageUrl && o.rxApproved !== true && (
                          <button
                            type="button"
                            onClick={() => handleVerifyRx(o.orderId, true)}
                            className="px-2.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-black uppercase cursor-pointer"
                            title="Approve uploaded prescription for dispatch"
                          >
                            Verify Rx
                          </button>
                        )}

                        {isFailed && (
                          <button
                            type="button"
                            title={`Reschedule Failed Attempt (${o.attemptCount || 1}/${o.maxAttempts || 3})`}
                            onClick={() => handleRescheduleOrder(o.orderId)}
                            className="px-2.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold uppercase cursor-pointer"
                          >
                            Retry
                          </button>
                        )}

                        <button
                          type="button"
                          title={o.sealNumber ? `Sealed: ${o.sealNumber}` : "Apply Security Seal"}
                          onClick={() => handleSealOrder(o.orderId)}
                          className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                            o.sealNumber
                              ? "bg-violet-500/20 border-violet-500/40 text-violet-300"
                              : "bg-slate-800 hover:bg-violet-600/20 border-slate-700 text-slate-300"
                          }`}
                        >
                          <FiShield size={14} />
                        </button>

                        <button
                          type="button"
                          title="Clone Order"
                          onClick={() => navigate("/admin/create", { state: { cloneOrder: o } })}
                          className="p-2.5 rounded-xl bg-slate-800 hover:bg-emerald-600/20 border border-slate-700 text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer"
                        >
                          <FiCopy size={14} />
                        </button>

                        <button
                          type="button"
                          title="Print Delivery Slip / QR"
                          onClick={() => setInvoiceOrder(o)}
                          className="p-2.5 rounded-xl bg-slate-800 hover:bg-indigo-600/20 border border-slate-700 text-slate-300 hover:text-indigo-300 transition-colors cursor-pointer"
                        >
                          <FiPrinter size={14} />
                        </button>

                        <button
                          type="button"
                          title="Send WhatsApp Update"
                          onClick={() => openWhatsAppOrderMessage(o)}
                          className="p-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 transition-colors cursor-pointer"
                        >
                          <FaWhatsapp size={14} />
                        </button>

                        {!isLocked && (
                          <>
                            <button
                              type="button"
                              title="Edit Order"
                              onClick={() => setEditOrder({ ...o })}
                              className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-500/20 border border-slate-700 text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
                            >
                              <FiEdit2 size={14} />
                            </button>
                            <button
                              type="button"
                              title="Regenerate & Send OTP"
                              onClick={() => handleResendOtp(o)}
                              className="p-2.5 rounded-xl bg-slate-800 hover:bg-violet-500/20 border border-slate-700 text-slate-300 hover:text-violet-300 transition-colors cursor-pointer"
                            >
                              <FiKey size={14} />
                            </button>
                            <button
                              type="button"
                              title="Cancel Order"
                              onClick={() => handleCancelOrder(o)}
                              className="p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                            >
                              <FiXCircle size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Loading State */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 sm:py-28 px-4">
              <div className="relative mb-6">
                <div className="h-16 w-16 rounded-full border-[3px] border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
              </div>
              <div className="space-y-2 text-center">
                <h3 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                  Fetching Your Orders
                </h3>
                <p className="text-sm font-medium text-slate-400">
                  Syncing with database...
                </p>
              </div>
            </div>
          ) : (
            filteredOrders.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 sm:py-28 px-4 text-center">
                <div className="flex items-center justify-center h-20 w-20 rounded-full bg-slate-800/70 border border-slate-700 mb-6">
                  <FiPackage size={40} className="text-slate-400" />
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-white">
                  No Orders Found
                </h3>
                <p className="mt-3 text-sm sm:text-base text-slate-400 max-w-md leading-relaxed">
                  We couldn&apos;t find any orders matching your current search
                  or filter settings.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-6 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl px-5 py-2.5 text-sm text-slate-200 font-semibold transition-colors cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            )
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={safePage === 1}
              className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 disabled:opacity-20 hover:text-white transition-all"
            >
              <FiChevronLeft size={20} />
            </button>
            <div className="flex flex-wrap justify-center gap-2 py-2">
              {[...Array(totalPages)].map((_, i) => (
                <button
                  type="button"
                  key={i + 1}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`min-w-[40px] h-10 px-2 rounded-xl font-mono text-sm transition-all ${
                    safePage === i + 1
                      ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/30"
                      : "bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-600"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setCurrentPage((prev) => Math.min(prev + 1, totalPages))
              }
              disabled={safePage === totalPages}
              className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 disabled:opacity-20 hover:text-white transition-all"
            >
              <FiChevronRight size={20} />
            </button>
          </div>
        )}

        <div className="mt-12 text-center text-slate-500 text-[10px] font-mono uppercase tracking-[0.3em]">
          HubCenter Logistics Protocol // Secured Operations
        </div>
      </div>

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      <BatchManifestModal
        orders={selectedOrdersList}
        isOpen={manifestOpen}
        onClose={() => setManifestOpen(false)}
      />

      {editOrder && (
        <div
          className="fixed inset-0 z-[220] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditOrder(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#0f172a] border border-white/15 rounded-3xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold">
                  Edit Order
                </p>
                <h3 className="text-lg font-black text-white">{editOrder.orderId}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditOrder(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Customer</label>
                <input
                  type="text"
                  required
                  value={editOrder.customerName || ""}
                  onChange={(e) => setEditOrder({ ...editOrder, customerName: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Contact</label>
                <input
                  type="text"
                  required
                  value={editOrder.contact || ""}
                  onChange={(e) => setEditOrder({ ...editOrder, contact: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-400">Address</label>
                <input
                  type="text"
                  required
                  value={editOrder.address || ""}
                  onChange={(e) => setEditOrder({ ...editOrder, address: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">City</label>
                <input
                  type="text"
                  required
                  value={editOrder.city || ""}
                  onChange={(e) => setEditOrder({ ...editOrder, city: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">ZIP Code</label>
                <input
                  type="text"
                  required
                  value={editOrder.zipCode || ""}
                  onChange={(e) => setEditOrder({ ...editOrder, zipCode: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Amount (₹)</label>
                <input
                  type="number"
                  required
                  value={editOrder.totalAmount ?? 0}
                  onChange={(e) => setEditOrder({ ...editOrder, totalAmount: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Priority</label>
                <select
                  value={editOrder.priority || "Normal"}
                  onChange={(e) => setEditOrder({ ...editOrder, priority: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
                >
                  <option value="Normal">Normal</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">Clinical Urgency</label>
                <select
                  value={editOrder.clinicalUrgency || "Normal"}
                  onChange={(e) => setEditOrder({ ...editOrder, clinicalUrgency: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
                >
                  <option value="Normal">Normal</option>
                  <option value="STAT">STAT</option>
                  <option value="Emergency">Emergency</option>
                  <option value="ICU-Critical">ICU-Critical</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-400">Urgency / Clinical Dispatch Notes</label>
                <input
                  value={editOrder.urgencyNotes || ""}
                  onChange={(e) => setEditOrder({ ...editOrder, urgencyNotes: e.target.value })}
                  placeholder="Optional doctor/ICU escalation note"
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editOrder.requiresColdChain)}
                  onChange={(e) => setEditOrder({ ...editOrder, requiresColdChain: e.target.checked })}
                />
                Cold-Chain Storage
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editOrder.requiresPrescription)}
                  onChange={(e) => setEditOrder({ ...editOrder, requiresPrescription: e.target.checked })}
                />
                Rx Required
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setEditOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Orders;
