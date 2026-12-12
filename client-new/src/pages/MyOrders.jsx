import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import { isOnlinePayment, toLocalDateKey } from "../utils/date";
import { openWhatsAppOrderMessage } from "../utils/whatsapp";
import { buildMultiStopMapsUrl, optimizeDeliveryRoute } from "../utils/routeOptimizer";
import { getSlaStatus } from "../utils/sla";
import { enqueueOfflineAction } from "../utils/offlineQueue";
import { useLiveEvents } from "../hooks/useLiveEvents";
import PodCaptureModal from "../components/PodCaptureModal";
import QrScannerModal from "../components/QrScannerModal";
import InvoiceModal from "../components/InvoiceModal";
import Swal from "sweetalert2";
import {
  FaCheckCircle,
  FaTruck,
  FaMoneyBill,
  FaMapMarkerAlt,
  FaUser,
  FaPhoneAlt,
  FaCalendarAlt,
  FaShieldAlt,
  FaCreditCard,
  FaMapPin,
  FaWallet,
  FaSpinner,
  FaExternalLinkAlt,
  FaSearch,
  FaBoxOpen,
  FaSearchMinus,
  FaQrcode,
  FaWhatsapp,
  FaExclamationTriangle,
  FaTimesCircle,
  FaRoute,
} from "react-icons/fa";

function loadRazorpayScript() {
  if (typeof window !== "undefined" && window.Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), {
        once: true,
      });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [codes, setCodes] = useState({});
  const [verifiedOrders, setVerifiedOrders] = useState({});
  const [loadingAction, setLoadingAction] = useState(null);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterSlot, setFilterSlot] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [podTarget, setPodTarget] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [routeOptimized, setRouteOptimized] = useState(false);
  const [noteInputs, setNoteInputs] = useState({});
  const [reversePickups, setReversePickups] = useState([]);
  const [pickupCode, setPickupCode] = useState("");

  const handleNotifyArrival = async (orderId) => {
    try {
      setLoadingAction(`eta-${orderId}`);
      await API.post("/delivery/notify-arrival", { orderId });
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: `Arriving ETA pushed to ${orderId}`,
        timer: 2000,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadOrders();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Failed",
        text: err.response?.data?.message || "Could not notify arrival",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setLoadingAction(null);
    }
  };

  const handleRtoHandover = async (orderId) => {
    try {
      setLoadingAction(`rto-${orderId}`);
      await API.post("/delivery/rto-handover", { orderId, clerkName: "Hub Return Desk" });
      Swal.fire({
        icon: "success",
        title: `Returned ${orderId} to Hub Desk`,
        timer: 1400,
        showConfirmButton: false,
        background: "#0f172a",
        color: "#fff",
      });
      loadOrders();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "RTO Failed",
        text: err.response?.data?.message || "Could not log RTO handover",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setLoadingAction(null);
    }
  };

  const loadOrders = useCallback(async () => {
    try {
      const [ordersRes, returnsRes] = await Promise.all([
        API.get("/orders/my"),
        API.get("/returns/my").catch(() => ({ data: [] })),
      ]);
      setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
      setReversePickups(Array.isArray(returnsRes.data) ? returnsRes.data : []);
    } catch (err) {
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      API.get("/orders/my"),
      API.get("/returns/my").catch(() => ({ data: [] })),
    ])
      .then(([ordersRes, returnsRes]) => {
        if (active) {
          setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
          setReversePickups(Array.isArray(returnsRes.data) ? returnsRes.data : []);
        }
      })
      .catch((err) => {
        console.error("Fetch error:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useLiveEvents((ev) => {
    if (ev?.type?.startsWith("order:") || ev?.type?.startsWith("return:")) {
      loadOrders();
    }
  }, true);

  const completeReversePickup = async (returnId) => {
    try {
      setLoadingAction(`pickup-${returnId}`);
      await API.put(`/returns/${returnId}/pickup`);
      Toast.fire({ icon: "success", title: "Reverse pickup marked Picked Up!" });
      loadOrders();
    } catch (err) {
      Toast.fire({
        icon: "error",
        title: err.response?.data?.message || "Failed to update reverse pickup",
      });
    } finally {
      setLoadingAction(null);
    }
  };

  const filteredOrders = useMemo(() => {
    let result = orders;

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (o) =>
          o.customerName?.toLowerCase().includes(q) ||
          o.orderId?.toLowerCase().includes(q)
      );
    }

    if (filterStatus) {
      result = result.filter((o) => o.orderStatus === filterStatus);
    }

    if (filterSlot) {
      result = result.filter((o) => (o.deliverySlot || "Anytime") === filterSlot);
    }

    if (filterDate) {
      result = result.filter(
        (o) => toLocalDateKey(o.createdAt) === filterDate
      );
    }

    if (filterMonth !== "") {
      result = result.filter(
        (o) => new Date(o.createdAt).getMonth().toString() === filterMonth
      );
    }

    return routeOptimized ? optimizeDeliveryRoute(result) : result;
  }, [searchTerm, filterStatus, filterSlot, filterDate, filterMonth, orders, routeOptimized]);

  const multiStopMapsUrl = useMemo(
    () => buildMultiStopMapsUrl(filteredOrders),
    [filteredOrders]
  );

  const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    background: "#1e293b",
    color: "#fff",
  });

  const verifyHandler = async (orderId) => {
    setLoadingAction(`verify-${orderId}`);
    const payload = { orderId, verificationCode: codes[orderId] };
    try {
      await API.post("/delivery/verify", payload);
      setVerifiedOrders((prev) => ({ ...prev, [orderId]: true }));
      Toast.fire({ icon: "success", title: "OTP Verified Successfully" });
      loadOrders();
    } catch (err) {
      if (!err.response || (typeof navigator !== "undefined" && !navigator.onLine)) {
        enqueueOfflineAction({ type: "VERIFY_OTP", url: "/delivery/verify", payload, orderId });
        setVerifiedOrders((prev) => ({ ...prev, [orderId]: true }));
        Toast.fire({ icon: "info", title: "Offline: OTP queued for sync" });
        return;
      }
      Swal.fire({
        icon: "error",
        title: "Verification Failed",
        text: err.response?.data?.message || "The code you entered is invalid.",
        confirmButtonColor: "#d33",
        background: "#0f172a",
        color: "#fff",
      });
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCOD = async (orderId, pod = {}) => {
    setLoadingAction(`cod-${orderId}`);
    const payload = {
      orderId,
      paymentMethod: "COD",
      proofImageUrl: pod.proofImageUrl || "",
      signatureData: pod.signatureData || "",
      complianceChecks: pod.complianceChecks,
      ...(pod.dropMode ? { dropMode: pod.dropMode } : {}),
      ...(pod.deliveryGeo ? { deliveryGeo: pod.deliveryGeo } : {}),
      ...(pod.deliveryTempC != null ? { deliveryTempC: pod.deliveryTempC } : {}),
      ...(typeof pod.sealVerifiedAtDelivery === "boolean"
        ? { sealVerifiedAtDelivery: pod.sealVerifiedAtDelivery }
        : {}),
      ...(pod.splitPayment ? { splitPayment: pod.splitPayment } : {}),
    };
    try {
      await API.post("/delivery/complete", payload);
      Swal.fire({
        icon: "success",
        title: "Delivered!",
        text: "Payment collected via Cash on Delivery.",
        confirmButtonColor: "#10b981",
        background: "#0f172a",
        color: "#fff",
      });
      loadOrders();
    } catch (err) {
      if (!err.response || (typeof navigator !== "undefined" && !navigator.onLine)) {
        enqueueOfflineAction({ type: "COMPLETE_COD", url: "/delivery/complete", payload, orderId });
        setOrders((prev) =>
          prev.map((item) =>
            item.orderId === orderId ? { ...item, orderStatus: "Delivered", paymentStatus: "Paid" } : item
          )
        );
        Toast.fire({ icon: "info", title: "Offline: Delivery queued for sync" });
        return;
      }
      Toast.fire({
        icon: "error",
        title: err.response?.data?.message || "Action Failed",
      });
    } finally {
      setLoadingAction(null);
    }
  };

  const handlePrepaid = async (orderId, pod = {}, method = "ONLINE") => {
    setLoadingAction(`prepaid-${orderId}`);
    const payload = {
      orderId,
      paymentMethod: method === "B2B_CREDIT" ? "B2B_CREDIT" : "ONLINE",
      proofImageUrl: pod.proofImageUrl || "",
      signatureData: pod.signatureData || "",
      complianceChecks: pod.complianceChecks,
      ...(pod.dropMode ? { dropMode: pod.dropMode } : {}),
      ...(pod.deliveryGeo ? { deliveryGeo: pod.deliveryGeo } : {}),
      ...(pod.deliveryTempC != null ? { deliveryTempC: pod.deliveryTempC } : {}),
      ...(typeof pod.sealVerifiedAtDelivery === "boolean"
        ? { sealVerifiedAtDelivery: pod.sealVerifiedAtDelivery }
        : {}),
      ...(pod.splitPayment ? { splitPayment: pod.splitPayment } : {}),
    };
    try {
      await API.post("/delivery/complete", payload);
      Swal.fire({
        icon: "success",
        title: "Task Completed",
        text: "Order marked as delivered (Prepaid).",
        confirmButtonColor: "#10b981",
        background: "#0f172a",
        color: "#fff",
      });
      loadOrders();
    } catch (err) {
      if (!err.response || (typeof navigator !== "undefined" && !navigator.onLine)) {
        enqueueOfflineAction({ type: "COMPLETE_PREPAID", url: "/delivery/complete", payload, orderId });
        setOrders((prev) =>
          prev.map((item) =>
            item.orderId === orderId ? { ...item, orderStatus: "Delivered", paymentStatus: "Paid" } : item
          )
        );
        Toast.fire({ icon: "info", title: "Offline: Delivery queued for sync" });
        return;
      }
      Toast.fire({
        icon: "error",
        title: err.response?.data?.message || "Update Failed",
      });
    } finally {
      setLoadingAction(null);
    }
  };

  const handleFailAttempt = async (orderId) => {
    const result = await Swal.fire({
      title: `Report Failed Attempt (${orderId})`,
      input: "text",
      inputLabel: "Reason (e.g., Customer unavailable, Wrong address)",
      inputPlaceholder: "Customer unavailable at address",
      showCancelButton: true,
      confirmButtonText: "Submit Report",
      confirmButtonColor: "#e11d48",
      background: "#0f172a",
      color: "#fff",
    });
    if (!result.isConfirmed) return;

    setLoadingAction(`fail-${orderId}`);
    const payload = {
      orderId,
      reason: result.value || "Customer unavailable",
    };
    try {
      await API.post("/delivery/fail", payload);
      Toast.fire({ icon: "warning", title: "Marked as Failed Attempt" });
      loadOrders();
    } catch (err) {
      if (!err.response || (typeof navigator !== "undefined" && !navigator.onLine)) {
        enqueueOfflineAction({ type: "FAIL_ATTEMPT", url: "/delivery/fail", payload, orderId });
        setOrders((prev) =>
          prev.map((item) =>
            item.orderId === orderId ? { ...item, orderStatus: "Failed Attempt", failureReason: payload.reason } : item
          )
        );
        Toast.fire({ icon: "info", title: "Offline: Failed attempt queued" });
        return;
      }
      Toast.fire({
        icon: "error",
        title: err.response?.data?.message || "Report Failed",
      });
    } finally {
      setLoadingAction(null);
    }
  };

  const handleOnlinePayment = async (order) => {
    setLoadingAction(`online-${order.orderId}`);
    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error("Razorpay checkout SDK failed to load");
      }

      const { data } = await API.post("/payment/create-order", {
        amount: order.totalAmount,
      });

      const razorpayKey =
        data.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || "";

      if (!razorpayKey) {
        throw new Error("Razorpay key is not configured");
      }

      const options = {
        key: razorpayKey,
        amount: data.amount,
        currency: "INR",
        name: "HubCenter Delivery",
        description: `Order #${order.orderId}`,
        order_id: data.id,
        handler: async function (response) {
          try {
            await API.post("/delivery/complete", {
              orderId: order.orderId,
              paymentMethod: "ONLINE-RazorPay",
              paymentId: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            });
            Swal.fire({
              icon: "success",
              title: "Payment Received",
              text: "The transaction was completed successfully.",
              confirmButtonColor: "#b45309",
              background: "#0f172a",
              color: "#fff",
            });
            loadOrders();
          } catch (completeErr) {
            Toast.fire({
              icon: "error",
              title:
                completeErr.response?.data?.message ||
                "Failed to update delivery status",
            });
          } finally {
            setLoadingAction(null);
          }
        },
        modal: {
          ondismiss: () => setLoadingAction(null),
        },
        prefill: { name: order.customerName, contact: order.contact },
        theme: { color: "#8b5cf6" },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        setLoadingAction(null);
        Toast.fire({
          icon: "error",
          title: resp.error?.description || "Payment failed",
        });
      });
      rzp.open();
    } catch (err) {
      setLoadingAction(null);
      Toast.fire({
        icon: "error",
        title:
          err.response?.data?.error ||
          err.message ||
          "Payment Initialization Failed",
      });
    }
  };

  const resetFilters = () => {
    setSearchTerm("");
    setFilterStatus("");
    setFilterDate("");
    setFilterMonth("");
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <Navbar />

      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        {/* Header Section */}
        <header className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <FaTruck className="text-amber-500 shrink-0" /> My Delivery Tasks
            </h2>
            <p className="text-slate-400 mt-1 text-xs sm:text-sm font-medium">
              HubCenter Field Fulfillment &amp; Handover Console
            </p>
          </div>

          {!loading && (
            <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setRouteOptimized((prev) => !prev)}
                className={`flex items-center gap-2 px-4 py-3.5 rounded-2xl border font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  routeOptimized
                    ? "bg-emerald-600/20 border-emerald-500/40 text-emerald-300"
                    : "bg-slate-900/70 border-slate-700 text-slate-300 hover:text-white"
                }`}
              >
                <FaRoute size={15} />
                {routeOptimized ? "Route Optimized" : "Optimize Route"}
              </button>

              {multiStopMapsUrl && (
                <a
                  href={multiStopMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 font-bold text-xs uppercase tracking-wider transition-all"
                >
                  <FaMapMarkerAlt size={14} />
                  Multi-Stop Map
                </a>
              )}

              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="flex items-center gap-2.5 px-5 py-3.5 rounded-2xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg"
              >
                <FaQrcode size={16} />
                Scan Parcel QR
              </button>

              <Link
                to="/delivery/scanner"
                className="flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-bold text-xs uppercase tracking-wider transition-all shadow-lg"
              >
                Product Scanner
              </Link>

              <div className="relative group overflow-hidden">
                <div className="absolute -inset-1 bg-gradient-to-r from-amber-600/20 to-yellow-500/10 rounded-3xl blur-xl opacity-50 group-hover:opacity-100 transition duration-1000"></div>
                <div className="relative flex items-center gap-4 sm:gap-5 px-6 sm:px-8 py-3.5 sm:py-4 bg-[#0f172a]/80 backdrop-blur-xl rounded-[24px] border border-slate-700/50 shadow-[0_20px_50px_rgba(0,0,0,0.3)] transition-all duration-300 hover:border-amber-500/40">
                  <div className="relative flex items-center justify-center">
                    <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.3)]">
                      <span className="text-white text-xl sm:text-2xl font-black tracking-tighter">
                        {filteredOrders.length}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="h-1 w-1 bg-amber-500 rounded-full"></span>
                      <span className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] leading-none">
                        Showing Results
                      </span>
                    </div>
                    <h3 className="text-white text-base sm:text-lg font-bold leading-tight mt-1 tracking-tight">
                      Filtered <span className="text-amber-500">Orders</span>
                    </h3>
                  </div>
                </div>
              </div>
            </div>
          )}
        </header>

        {/* Search & Filter Bar */}
        {!loading && orders.length > 0 && (
          <div className="mb-8 md:mb-10 bg-slate-900/40 backdrop-blur-md p-4 sm:p-6 rounded-3xl border border-slate-700/50 shadow-2xl space-y-4">
            {/* Hub Bag Scan Intake */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!pickupCode.trim()) return;
                try {
                  const { data } = await API.post("/delivery/pickup-scan", {
                    code: pickupCode.trim(),
                  });
                  setPickupCode("");
                  Toast.fire({ icon: "success", title: data.message || "Out for Delivery" });
                  loadOrders();
                } catch (err) {
                  Toast.fire({
                    icon: "error",
                    title: err.response?.data?.message || "Scan pickup failed",
                  });
                }
              }}
              className="flex flex-col sm:flex-row gap-2 pb-3 border-b border-white/10"
            >
              <input
                type="text"
                value={pickupCode}
                onChange={(e) => setPickupCode(e.target.value)}
                placeholder="Scan or enter Order ID / Seal No. to pick up at Hub (Assigned → Out for Delivery)..."
                className="flex-1 bg-slate-950/60 border border-slate-700/80 rounded-2xl py-2.5 px-4 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer shrink-0"
              >
                Hub Bag Intake
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
              <div className="relative lg:col-span-2 group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FaSearch className="text-slate-500 group-focus-within:text-amber-500 transition-colors duration-200" />
                </div>
                <input
                  type="text"
                  value={searchTerm}
                  placeholder="Search by Name or ID..."
                  className="w-full bg-slate-950/50 border border-slate-700/80 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all duration-200 hover:bg-slate-950"
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="relative">
                <select
                  value={filterStatus}
                  className="w-full appearance-none bg-slate-950/50 border border-slate-700/80 rounded-2xl py-3.5 px-4 text-sm text-slate-300 focus:ring-2 focus:ring-amber-500/40 focus:outline-none cursor-pointer hover:bg-slate-950 transition-all"
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="" className="bg-slate-900">
                    All Status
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
                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-500">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                  </svg>
                </div>
              </div>

              <div className="relative">
                <input
                  type="date"
                  value={filterDate}
                  className="w-full bg-slate-950/50 border border-slate-700/80 rounded-2xl py-3.5 px-4 text-sm text-slate-300 focus:ring-2 focus:ring-amber-500/40 focus:outline-none cursor-pointer hover:bg-slate-950 transition-all [color-scheme:dark]"
                  onChange={(e) => setFilterDate(e.target.value)}
                />
              </div>

              <div className="relative">
                <select
                  value={filterSlot}
                  onChange={(e) => setFilterSlot(e.target.value)}
                  className="w-full appearance-none bg-slate-950/50 border border-slate-700/80 rounded-2xl py-3.5 px-4 text-xs text-slate-300 focus:ring-2 focus:ring-amber-500/40 focus:outline-none cursor-pointer hover:bg-slate-950 transition-all"
                >
                  <option value="" className="bg-slate-900">All Slots</option>
                  <option value="Morning (8AM-12PM)" className="bg-slate-900">Morning (8AM-12PM)</option>
                  <option value="Afternoon (12PM-4PM)" className="bg-slate-900">Afternoon (12PM-4PM)</option>
                  <option value="Evening (4PM-8PM)" className="bg-slate-900">Evening (4PM-8PM)</option>
                  <option value="Night Emergency (8PM-11PM)" className="bg-slate-900">Night (8PM-11PM)</option>
                </select>
              </div>

              <div className="relative">
                <select
                  value={filterMonth}
                  className="w-full appearance-none bg-slate-950/50 border border-slate-700/80 rounded-2xl py-3.5 px-4 text-sm text-slate-300 focus:ring-2 focus:ring-amber-500/40 focus:outline-none cursor-pointer hover:bg-slate-950 transition-all"
                  onChange={(e) => setFilterMonth(e.target.value)}
                >
                  <option value="" className="bg-slate-900">
                    All Months
                  </option>
                  {[
                    "Jan",
                    "Feb",
                    "Mar",
                    "Apr",
                    "May",
                    "Jun",
                    "Jul",
                    "Aug",
                    "Sep",
                    "Oct",
                    "Nov",
                    "Dec",
                  ].map((m, i) => (
                    <option key={m} value={i} className="bg-slate-900">
                      {m}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-500">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Reverse Pickups Queue */}
        {reversePickups.length > 0 && (
          <div className="mb-8 p-5 rounded-3xl bg-rose-950/30 border border-rose-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black uppercase tracking-wider text-rose-300">
                Reverse Pickups Assigned ({reversePickups.length})
              </h3>
              <span className="text-[11px] text-slate-400">
                Collect customer return parcels
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {reversePickups.map((ret) => (
                <div
                  key={ret._id}
                  className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-white text-sm">
                      #{ret.orderId}{" "}
                      <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-slate-300 uppercase">
                        {ret.status}
                      </span>
                    </p>
                    <p className="text-xs text-slate-300 truncate">
                      {ret.customerName} — {ret.reason}
                    </p>
                  </div>
                  {ret.status !== "Picked Up" && ret.status !== "Refunded" && (
                    <button
                      type="button"
                      disabled={loadingAction === `pickup-${ret._id}`}
                      onClick={() => completeReversePickup(ret._id)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase shrink-0 cursor-pointer"
                    >
                      {loadingAction === `pickup-${ret._id}` ? "..." : "Mark Picked Up"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Content */}
        {loading ? (
          <PageSkeleton count={5} />
        ) : filteredOrders.length === 0 ? (
          <div className="relative overflow-hidden text-center py-16 px-6 bg-gradient-to-b from-slate-800/40 to-slate-900/60 backdrop-blur-md rounded-3xl border border-slate-700/50 shadow-2xl">
            <div className="relative flex flex-col items-center">
              <div className="mb-6 p-6 bg-slate-800/50 rounded-2xl border border-slate-700 shadow-inner relative">
                <FaBoxOpen className="text-5xl text-slate-400 opacity-80" />
                <FaSearchMinus className="text-xl text-blue-400 absolute -bottom-2 -right-2" />
              </div>
              <h3 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                No Orders Found
              </h3>
              <p className="max-w-xs mx-auto text-slate-400 mt-3 text-base sm:text-lg leading-relaxed">
                We couldn&apos;t find any matching orders. Try adjusting your{" "}
                <span className="text-blue-400">filters</span> or search terms.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-8 px-8 py-2.5 bg-slate-100 hover:bg-white text-slate-900 font-semibold rounded-xl transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-lg cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-6 sm:gap-8">
            {filteredOrders.map((o) => {
              const isVerified =
                verifiedOrders[o.orderId] || o.orderStatus === "Out for Delivery";
              const isPrepaidOnline =
                isOnlinePayment(o.paymentMethod) || o.paymentMethod === "B2B_CREDIT";

              return (
                <div
                  key={o._id}
                  className="group bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-3xl sm:rounded-[2.5rem] overflow-hidden hover:border-amber-500/40 transition-all duration-500 shadow-2xl"
                >
                  <div className="bg-slate-950/50 px-5 sm:px-8 py-4 sm:py-5 flex flex-wrap justify-between items-center gap-3 border-b border-slate-800">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-amber-500 font-black uppercase tracking-[0.2em]">
                        Tracking ID
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-white font-mono text-base sm:text-lg font-bold uppercase">
                          {o.orderId ? o.orderId.slice(-8) : "N/A"}
                        </span>
                        {o.priority === "Urgent" && (
                          <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[9px] font-black uppercase">
                            Urgent
                          </span>
                        )}
                        {o.clinicalUrgency && o.clinicalUrgency !== "Routine" && (
                          <span className="px-2 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-500/35 text-[9px] font-black uppercase">
                            {o.clinicalUrgency}
                          </span>
                        )}
                        {o.deliverySlot && o.deliverySlot !== "Anytime" && (
                          <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[9px] font-bold">
                            {o.deliverySlot}
                          </span>
                        )}
                        {o.requiresColdChain && (
                          <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[9px] font-black uppercase">
                            Cold-Chain
                          </span>
                        )}
                        {o.requiresPrescription && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase">
                            Rx
                          </span>
                        )}
                        {(() => {
                          const sla = getSlaStatus(o);
                          return sla.label ? (
                            <span className={`px-2 py-0.5 rounded border text-[9px] font-black uppercase ${sla.badgeClass}`}>
                              {sla.label}
                            </span>
                          ) : null;
                        })()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        title="Send WhatsApp Status Update"
                        onClick={() => openWhatsAppOrderMessage(o)}
                        className="p-2 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 transition-colors cursor-pointer"
                      >
                        <FaWhatsapp size={14} />
                      </button>
                      <span
                        className={`text-[10px] uppercase tracking-widest px-4 py-1.5 rounded-full font-black shadow-inner ${
                          o.orderStatus === "Delivered"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : o.orderStatus === "Failed Attempt" || o.orderStatus === "Cancelled"
                              ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                              : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        }`}
                      >
                        {o.orderStatus}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 sm:p-8 space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-slate-800 rounded-2xl shrink-0">
                          <FaUser className="text-amber-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase text-slate-400 font-black tracking-widest">
                            Customer
                          </p>
                          <p className="text-white font-semibold truncate">
                            {o.customerName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-slate-800 rounded-2xl shrink-0">
                          <FaPhoneAlt className="text-emerald-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase text-slate-400 font-black tracking-widest">
                            Contact
                          </p>
                          <a
                            href={`tel:${o.contact}`}
                            className="text-white font-semibold hover:text-emerald-400 transition-colors break-all"
                          >
                            {o.contact}
                          </a>
                        </div>
                      </div>

                      <div className="sm:col-span-2 flex items-start gap-4 bg-slate-950/30 p-4 rounded-3xl border border-slate-800">
                        <div className="p-3 bg-slate-800 rounded-2xl mt-1 shrink-0">
                          <FaMapMarkerAlt className="text-rose-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] uppercase text-slate-400 font-black tracking-widest">
                            Destination
                          </p>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              `${o.address || ""}, ${o.city || ""}, ${o.zipCode || ""}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-white font-medium hover:text-amber-400 transition-all inline-flex items-center gap-2 break-words"
                          >
                            <span>
                              {o.address}, {o.city}, {o.zipCode}
                            </span>
                            <FaExternalLinkAlt size={10} className="shrink-0" />
                          </a>
                        </div>
                      </div>

                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-slate-800 rounded-2xl shrink-0">
                          <FaMapPin className="text-blue-500" />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase text-slate-400 font-black tracking-widest">
                            Zip Code
                          </p>
                          <p className="text-white font-bold tracking-widest">
                            {o.zipCode}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-slate-800 rounded-2xl shrink-0">
                          {o.paymentMethod === "COD" ? (
                            <FaMoneyBill className="text-orange-500" />
                          ) : (
                            <FaCreditCard className="text-indigo-500" />
                          )}
                        </div>
                        <div>
                          <p className="text-[10px] uppercase text-slate-400 font-black tracking-widest">
                            Payment Type
                          </p>
                          <p
                            className={`font-bold ${
                              o.paymentMethod === "COD"
                                ? "text-orange-500"
                                : "text-indigo-400"
                            }`}
                          >
                            {o.paymentMethod === "COD" ? "Paid via COD" : "Online"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-800 flex flex-wrap justify-between items-center gap-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold">
                          <FaCalendarAlt className="text-blue-400/80" />
                          <span>
                            {new Date(o.createdAt).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "long",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                        <p className="text-[10px] uppercase text-slate-500 font-black tracking-widest">
                          Total Revenue
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl sm:text-3xl font-black text-white">
                          ₹{(o.totalAmount || 0).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {o.items?.length > 0 && (
                      <div className="p-3.5 rounded-2xl bg-slate-950/50 border border-slate-800 space-y-1.5">
                        <p className="text-[10px] uppercase text-slate-400 font-black tracking-widest">
                          Package Contents
                        </p>
                        {o.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-xs text-slate-200">
                            <span>
                              {item.name} × {item.qty || 1}
                            </span>
                            <span className="font-mono text-emerald-400">₹{item.price || 0}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {(o.failureReason || o.cancelledReason) && (
                      <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 space-y-2">
                        <p>
                          <strong>Note (Attempt {o.attemptCount || 1}/{o.maxAttempts || 3}):</strong>{" "}
                          {o.failureReason || o.cancelledReason}
                        </p>
                        {o.orderStatus === "Failed Attempt" && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await API.put(`/orders/${o.orderId}/reschedule`, {
                                  slot: "Tomorrow Morning (9AM-12PM)",
                                });
                                Toast.fire({ icon: "success", title: "Order rescheduled for retry" });
                                loadOrders();
                              } catch (err) {
                                Toast.fire({
                                  icon: "error",
                                  title: err.response?.data?.message || "Reschedule failed",
                                });
                              }
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-200 text-[11px] font-bold cursor-pointer"
                          >
                            Reschedule for Retry
                          </button>
                        )}
                      </div>
                    )}

                    {/* Rider Operational Notes Thread */}
                    <div className="p-3.5 rounded-2xl bg-slate-950/40 border border-slate-800 space-y-2">
                      <p className="text-[10px] uppercase text-slate-400 font-black tracking-widest">
                        Dispatch &amp; Rider Notes ({o.notes?.length || 0})
                      </p>
                      {o.notes?.length > 0 && (
                        <div className="space-y-1 max-h-24 overflow-y-auto">
                          {o.notes.map((n, idx) => (
                            <p key={idx} className="text-xs text-slate-300">
                              <strong className="text-amber-400">{n.authorName}:</strong> {n.message}
                            </p>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={noteInputs[o.orderId] || ""}
                          onChange={(e) =>
                            setNoteInputs((prev) => ({ ...prev, [o.orderId]: e.target.value }))
                          }
                          placeholder="Add gate code / call note..."
                          className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const msg = (noteInputs[o.orderId] || "").trim();
                            if (!msg) return;
                            try {
                              await API.post(`/orders/${o.orderId}/notes`, { message: msg });
                              setNoteInputs((prev) => ({ ...prev, [o.orderId]: "" }));
                              loadOrders();
                            } catch {
                              Toast.fire({ icon: "error", title: "Could not save note" });
                            }
                          }}
                          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-4 space-y-3">
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(o)}
                        className="w-full py-2.5 rounded-2xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-200 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        View Medicines &amp; GST Receipt
                      </button>

                      {o.orderStatus === "Delivered" ? (
                        <div className="bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 font-black py-4 px-4 rounded-3xl flex items-center justify-center gap-3 uppercase tracking-tighter">
                          <FaCheckCircle className="text-xl" /> Order Fulfilled
                        </div>
                      ) : o.orderStatus === "Cancelled" ? (
                        <div className="bg-rose-500/5 border border-rose-500/20 text-rose-400 font-black py-4 px-4 rounded-3xl flex items-center justify-center gap-3 uppercase tracking-tighter">
                          <FaTimesCircle className="text-xl" /> Order Cancelled
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {!isVerified && (
                            <div className="flex flex-col gap-3">
                              <div className="relative">
                                <FaShieldAlt className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500" />
                                <input
                                  type="text"
                                  value={codes[o.orderId] || ""}
                                  placeholder="Enter Verification OTP"
                                  className="w-full bg-slate-950 border border-slate-700 rounded-2xl py-4 pl-14 pr-4 text-white font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                                  onChange={(e) =>
                                    setCodes({
                                      ...codes,
                                      [o.orderId]: e.target.value,
                                    })
                                  }
                                />
                              </div>
                              <button
                                type="button"
                                disabled={loadingAction === `verify-${o.orderId}`}
                                className="w-full bg-amber-600 hover:bg-amber-500 text-white font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-3 uppercase cursor-pointer"
                                onClick={() => verifyHandler(o.orderId)}
                              >
                                {loadingAction === `verify-${o.orderId}` ? (
                                  <FaSpinner className="animate-spin" />
                                ) : (
                                  <FaCheckCircle />
                                )}
                                Confirm Identity
                              </button>
                            </div>
                          )}

                          {isVerified && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {isPrepaidOnline ? (
                                <button
                                  type="button"
                                  disabled={
                                    loadingAction === `prepaid-${o.orderId}`
                                  }
                                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-black py-4 px-4 rounded-2xl sm:col-span-2 flex items-center justify-center gap-3 transition-colors cursor-pointer"
                                  onClick={() =>
                                    setPodTarget({ ...o, mode: "ONLINE" })
                                  }
                                >
                                  {loadingAction === `prepaid-${o.orderId}` ? (
                                    <FaSpinner className="animate-spin" />
                                  ) : (
                                    <FaWallet />
                                  )}
                                  Complete Delivery
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={
                                      loadingAction === `cod-${o.orderId}`
                                    }
                                    className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 transition-colors cursor-pointer"
                                    onClick={() =>
                                      setPodTarget({ ...o, mode: "COD" })
                                    }
                                  >
                                    {loadingAction === `cod-${o.orderId}` ? (
                                      <FaSpinner className="animate-spin" />
                                    ) : (
                                      <FaMoneyBill />
                                    )}
                                    Cash
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      loadingAction === `online-${o.orderId}`
                                    }
                                    className="bg-white hover:bg-slate-200 text-slate-950 font-black py-4 rounded-2xl flex items-center justify-center gap-3 transition-colors cursor-pointer"
                                    onClick={() => handleOnlinePayment(o)}
                                  >
                                    {loadingAction === `online-${o.orderId}` ? (
                                      <FaSpinner className="animate-spin" />
                                    ) : (
                                      <FaCreditCard />
                                    )}
                                    Digital
                                  </button>
                                </>
                              )}
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={loadingAction === `eta-${o.orderId}`}
                            onClick={() => handleNotifyArrival(o.orderId)}
                            className="w-full py-2.5 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-200 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                          >
                            Notify Arriving (~5m)
                          </button>

                          {/* 1-Tap Traffic / Delay ETA Push */}
                          <div className="p-3 rounded-2xl bg-slate-950/40 border border-white/10 space-y-2">
                            <p className="text-[10px] font-bold uppercase text-amber-300">
                              Broadcast Delay ETA Update
                            </p>
                            <div className="grid grid-cols-3 gap-1.5">
                              {[
                                { mins: 15, reason: "Heavy Traffic Delay" },
                                { mins: 20, reason: "Counter / Dispatch Wait" },
                                { mins: 30, reason: "Weather / Route Detour" },
                              ].map((opt) => (
                                <button
                                  key={opt.mins}
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      const { data } = await API.post("/delivery/report-delay", {
                                        orderId: o.orderId,
                                        delayMinutes: opt.mins,
                                        reason: opt.reason,
                                      });
                                      Toast.fire({
                                        icon: "info",
                                        title: data?.message || `+${opt.mins}m Delay Logged`,
                                      });
                                      loadOrders();
                                    } catch (err) {
                                      Toast.fire({
                                        icon: "error",
                                        title: err.response?.data?.message || "Delay update failed",
                                      });
                                    }
                                  }}
                                  className="py-1.5 px-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-[10px] font-bold text-amber-200 cursor-pointer"
                                >
                                  +{opt.mins}m
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* 1-Tap Customer Contact Outcome Log */}
                          <div className="p-3 rounded-2xl bg-slate-950/40 border border-white/10 space-y-2">
                            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
                              <span>Pre-Delivery Call Outcome</span>
                              {o.contactOutcome?.status && (
                                <span className="text-emerald-300">{o.contactOutcome.status}</span>
                              )}
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              {["Answered", "No Reply", "Gate Drop Requested"].map((outcome) => (
                                <button
                                  key={outcome}
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await API.post("/delivery/contact-attempt", {
                                        orderId: o.orderId,
                                        outcome,
                                      });
                                      Toast.fire({ icon: "success", title: `Logged: ${outcome}` });
                                      loadOrders();
                                    } catch (err) {
                                      Toast.fire({
                                        icon: "error",
                                        title: err.response?.data?.message || "Failed",
                                      });
                                    }
                                  }}
                                  className="py-1.5 px-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-slate-200 cursor-pointer"
                                >
                                  {outcome === "Gate Drop Requested" ? "Gate Drop" : outcome}
                                </button>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={loadingAction === `fail-${o.orderId}`}
                            onClick={() => handleFailAttempt(o.orderId)}
                            className="w-full py-2.5 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                          >
                            <FaExclamationTriangle size={12} />
                            Report Failed Attempt
                          </button>

                          {o.orderStatus === "Failed Attempt" && !o.rtoReturnedAt && (
                            <button
                              type="button"
                              disabled={loadingAction === `rto-${o.orderId}`}
                              onClick={() => handleRtoHandover(o.orderId)}
                              className="w-full py-2.5 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-xs font-bold uppercase tracking-wider cursor-pointer"
                            >
                              Return Parcel to Hub (RTO)
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <QrScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(scannedId) => {
          setSearchTerm(scannedId);
          setScannerOpen(false);
          Toast.fire({ icon: "info", title: `Filtered for ${scannedId}` });
        }}
      />

      <PodCaptureModal
        isOpen={Boolean(podTarget)}
        orderId={podTarget?.orderId}
        mode={podTarget?.mode || "COD"}
        totalAmount={podTarget?.totalAmount || 0}
        requiresPrescription={Boolean(podTarget?.requiresPrescription)}
        requiresColdChain={Boolean(podTarget?.requiresColdChain)}
        prescriptionRef={podTarget?.prescriptionRef || ""}
        sealNumber={podTarget?.sealNumber || ""}
        onClose={() => setPodTarget(null)}
        onConfirm={(pod) => {
          const target = podTarget;
          setPodTarget(null);
          if (!target) return;
          if (target.mode === "COD") {
            handleCOD(target.orderId, pod);
          } else {
            handlePrepaid(target.orderId, pod, target.paymentMethod);
          }
        }}
      />

      <InvoiceModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}

export default MyOrders;
