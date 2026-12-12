import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import API from "../services/api";
import Navbar from "../components/Navbar";
import InvoiceModal from "../components/InvoiceModal";
import AuditLogsModal from "../components/AuditLogsModal";
import EmptyState from "../components/ui/EmptyState";
import PageSkeleton from "../components/ui/PageSkeleton";
import { exportOrdersToCsv } from "../utils/csv";
import { getSlaStatus } from "../utils/sla";
import { useLiveEvents } from "../hooks/useLiveEvents";
import { isOnlinePayment, toLocalDateKey } from "../utils/date";
import {
  FiPlusCircle,
  FiList,
  FiTrendingUp,
  FiChevronLeft,
  FiChevronRight,
  FiFilter,
  FiSearch,
  FiArrowUpRight,
  FiX,
  FiDownload,
  FiPrinter,
} from "react-icons/fi";
import {
  FaBox,
  FaCheckCircle,
  FaClock,
  FaRupeeSign,
  FaPowerOff,
  FaWallet,
  FaCreditCard,
  FaTruck,
  FaChartLine,
} from "react-icons/fa";
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";

function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState("ALL");
  const [online, setOnline] = useState(true);
  const [chartView, setChartView] = useState("live");
  const [selectedOrderModal, setSelectedOrderModal] = useState(null);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [briefing, setBriefing] = useState(null);
  const [escalations, setEscalations] = useState(null);
  const [adminInsights, setAdminInsights] = useState(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [deliveryBoys, setDeliveryBoys] = useState([]);
  const [selectedDeliveryBoy, setSelectedDeliveryBoy] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const refreshDashboard = useCallback(() => {
    Promise.all([
      API.get("/orders"),
      API.get("/users/delivery-boys"),
      API.get("/dashboard/briefing"),
      API.get("/dashboard/escalations").catch(() => ({ data: null })),
      API.get("/dashboard/admin-insights").catch(() => ({ data: null })),
    ])
      .then(([ordersRes, boysRes, briefRes, escRes, insightsRes]) => {
        setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
        setDeliveryBoys(Array.isArray(boysRes.data) ? boysRes.data : []);
        setBriefing(briefRes.data || null);
        if (escRes?.data) setEscalations(escRes.data);
        if (insightsRes?.data) setAdminInsights(insightsRes.data);
      })
      .catch((error) => {
        console.error("Error loading admin dashboard:", error);
      })
      .finally(() => {
        setLoadingDashboard(false);
      });
  }, []);

  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  useLiveEvents((ev) => {
    if (ev?.type?.startsWith("order:") || ev?.type?.startsWith("return:") || ev?.type?.startsWith("expense:")) {
      refreshDashboard();
    }
  }, true);

  const today = new Date().toDateString();

  const delivered = orders.filter((o) => o.orderStatus === "Delivered");
  const pending = orders.filter((o) => o.orderStatus !== "Delivered");
  const todayOrders = orders.filter(
    (o) => new Date(o.createdAt).toDateString() === today
  );
  const todayDelivered = delivered.filter(
    (o) => new Date(o.updatedAt).toDateString() === today
  );
  const todayPending = pending.filter(
    (o) => new Date(o.createdAt).toDateString() === today
  );
  const totalRevenue = delivered.reduce(
    (a, b) => a + (b.totalAmount || 0),
    0
  );
  const todayRevenue = todayDelivered.reduce(
    (a, b) => a + (b.totalAmount || 0),
    0
  );

  const chartSource = chartView === "live" ? orders.slice(-15) : orders;
  const chartData = chartSource.map((o) => ({
    date: new Date(o.createdAt).toLocaleDateString(),
    revenue: o.totalAmount || 0,
  }));

  // Step 1: Date Range Filter (using local YYYY-MM-DD)
  let filteredOrders = orders;

  if (startDate && endDate) {
    filteredOrders = orders.filter((o) => {
      const orderDate = toLocalDateKey(o.createdAt);
      return orderDate >= startDate && orderDate <= endDate;
    });
  } else if (startDate) {
    filteredOrders = orders.filter(
      (o) => toLocalDateKey(o.createdAt) === startDate
    );
  }

  // Step 2: Status Filters
  if (selectedFilter === "DELIVERED") {
    filteredOrders = filteredOrders.filter(
      (o) => o.orderStatus === "Delivered"
    );
  } else if (selectedFilter === "PENDING") {
    filteredOrders = filteredOrders.filter(
      (o) => o.orderStatus !== "Delivered"
    );
  } else if (selectedFilter === "TODAY") {
    filteredOrders = filteredOrders.filter(
      (o) => new Date(o.createdAt).toDateString() === today
    );
  } else if (selectedFilter === "TODAY_DELIVERED") {
    filteredOrders = filteredOrders.filter(
      (o) =>
        o.orderStatus === "Delivered" &&
        new Date(o.updatedAt).toDateString() === today
    );
  } else if (selectedFilter === "TODAY_PENDING") {
    filteredOrders = filteredOrders.filter(
      (o) =>
        o.orderStatus !== "Delivered" &&
        new Date(o.createdAt).toDateString() === today
    );
  }

  // Step 3: Search Term Filter
  if (searchTerm.trim()) {
    const query = searchTerm.trim().toLowerCase();
    filteredOrders = filteredOrders.filter(
      (o) =>
        o.orderId?.toLowerCase().includes(query) ||
        o.customerName?.toLowerCase().includes(query) ||
        o.contact?.toLowerCase().includes(query) ||
        o.assignedDeliveryBoy?.name?.toLowerCase().includes(query)
    );
  }

  // Step 4: Delivery Boy Filter
  if (selectedDeliveryBoy) {
    filteredOrders = filteredOrders.filter(
      (o) => o.assignedDeliveryBoy?.name === selectedDeliveryBoy
    );
  }

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const safePage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const indexOfLastItem = safePage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentOrders = filteredOrders.slice(indexOfFirstItem, indexOfLastItem);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    document
      .getElementById("orders-table")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const systemStatusButton = (
    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end">
      <button
        type="button"
        onClick={() => setAuditOpen(true)}
        className="px-3.5 py-2 rounded-xl sm:rounded-2xl text-xs font-bold bg-slate-900 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
      >
        Audit Feed
      </button>

      <button
        type="button"
        onClick={() => setOnline(!online)}
        className={`flex items-center gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-black transition-all duration-500 border cursor-pointer ${
          online
            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.1)]"
            : "bg-rose-500/10 border-rose-500/30 text-rose-400"
        }`}
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              online ? "bg-emerald-400" : "bg-rose-400"
            }`}
          ></span>
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${
              online ? "bg-emerald-500" : "bg-rose-500"
            }`}
          ></span>
        </span>
        <span className="uppercase tracking-wider">
          {online ? "System Active" : "Maintenance"}
        </span>
        <FaPowerOff
          className={`transition-transform duration-700 ${
            online ? "rotate-0" : "rotate-180"
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-violet-500/30">
      <Navbar rightSlot={systemStatusButton} />

      <div className="max-w-[1600px] mx-auto p-4 sm:p-6 md:p-10 space-y-8 md:space-y-12">
        {loadingDashboard && orders.length === 0 && (
          <PageSkeleton cards={4} rows={4} />
        )}

        {briefing && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <Link to="/admin/orders" className="p-3.5 rounded-2xl bg-slate-900/70 border border-white/10 hover:border-violet-500/40 transition-colors">
              <p className="text-[10px] font-bold uppercase text-slate-400">Approval Queue</p>
              <p className="text-xl font-black text-violet-300 mt-0.5">{briefing.requestedOrders}</p>
            </Link>
            <Link to="/admin/orders" className="p-3.5 rounded-2xl bg-slate-900/70 border border-white/10 hover:border-rose-500/40 transition-colors">
              <p className="text-[10px] font-bold uppercase text-slate-400">Overdue SLAs</p>
              <p className="text-xl font-black text-rose-400 mt-0.5">{briefing.overdueSlas}</p>
            </Link>
            <Link to="/admin/inventory" className="p-3.5 rounded-2xl bg-slate-900/70 border border-white/10 hover:border-amber-500/40 transition-colors">
              <p className="text-[10px] font-bold uppercase text-slate-400">Low Stock SKUs</p>
              <p className="text-xl font-black text-amber-400 mt-0.5">{briefing.lowStockItems}</p>
            </Link>
            <Link to="/admin/returns" className="p-3.5 rounded-2xl bg-slate-900/70 border border-white/10 hover:border-cyan-500/40 transition-colors">
              <p className="text-[10px] font-bold uppercase text-slate-400">Open Returns</p>
              <p className="text-xl font-black text-cyan-300 mt-0.5">{briefing.openReturns}</p>
            </Link>
            <Link to="/admin/settlements" className="p-3.5 rounded-2xl bg-slate-900/70 border border-white/10 hover:border-emerald-500/40 transition-colors">
              <p className="text-[10px] font-bold uppercase text-slate-400">Pending Claims</p>
              <p className="text-xl font-black text-emerald-300 mt-0.5">{briefing.pendingExpenses}</p>
            </Link>
            <Link to="/admin/users" className="p-3.5 rounded-2xl bg-slate-900/70 border border-white/10 hover:border-indigo-500/40 transition-colors">
              <p className="text-[10px] font-bold uppercase text-slate-400">KYC / License Alerts</p>
              <p className="text-xl font-black text-indigo-300 mt-0.5">{briefing.expiringLicenses}</p>
            </Link>
          </div>
        )}

        {adminInsights && (
          <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/60 border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-400">
                  Executive Hub Risk & Operations Pulse
                </p>
                <p className="text-xs text-slate-400">
                  Cross-module SLA, treasury payables, controlled vault & shift readiness signals
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/admin/zone-sla"
                  className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-slate-200"
                >
                  Zone SLA Matrix
                </Link>
                <Link
                  to="/admin/shift-audit"
                  className="px-3 py-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/30 text-[11px] font-bold text-violet-200"
                >
                  Shift Audit
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <Link
                to="/admin/backorders"
                className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 hover:border-amber-500/40 transition-colors"
              >
                <p className="text-[10px] font-bold uppercase text-slate-400">Open Backorders</p>
                <p className="text-lg font-black text-amber-300 mt-0.5">{adminInsights.backorderOpenCount ?? 0}</p>
              </Link>
              <Link
                to="/admin/vendor-bills"
                className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 hover:border-rose-500/40 transition-colors"
              >
                <p className="text-[10px] font-bold uppercase text-slate-400">Vendor Bills Due</p>
                <p className="text-lg font-black text-rose-300 mt-0.5">
                  ₹{Number(adminInsights.unpaidVendorBillsTotal || 0).toLocaleString()}
                </p>
                <p className="text-[10px] text-slate-500">{adminInsights.unpaidVendorBillsCount ?? 0} unpaid</p>
              </Link>
              <Link
                to="/admin/power-log"
                className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 hover:border-emerald-500/40 transition-colors"
              >
                <p className="text-[10px] font-bold uppercase text-slate-400">Power Outages</p>
                <p className="text-lg font-black text-emerald-300 mt-0.5">{adminInsights.openOutagesCount ?? 0}</p>
              </Link>
              <Link
                to="/admin/rentals"
                className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 hover:border-cyan-500/40 transition-colors"
              >
                <p className="text-[10px] font-bold uppercase text-slate-400">Active Rentals</p>
                <p className="text-lg font-black text-cyan-300 mt-0.5">{adminInsights.activeRentalsCount ?? 0}</p>
              </Link>
              <Link
                to="/admin/capa"
                className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 hover:border-indigo-500/40 transition-colors"
              >
                <p className="text-[10px] font-bold uppercase text-slate-400">Open CAPA</p>
                <p className="text-lg font-black text-indigo-300 mt-0.5">{adminInsights.openCapaCount ?? 0}</p>
              </Link>
              <Link
                to="/admin/adr"
                className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 hover:border-rose-500/40 transition-colors"
              >
                <p className="text-[10px] font-bold uppercase text-slate-400">Open ADR Desk</p>
                <p className="text-lg font-black text-rose-400 mt-0.5">{adminInsights.openAdrCount ?? 0}</p>
              </Link>
            </div>
          </div>
        )}

        {escalations &&
          ((escalations.unassignedOver15m?.length || 0) > 0 ||
            (escalations.pickupStalledOver30m?.length || 0) > 0 ||
            (escalations.slaAtRisk?.length || 0) > 0 ||
            (escalations.activeTempExcursions?.length || 0) > 0) && (
            <div className="p-4 rounded-3xl bg-rose-950/30 border border-rose-500/30 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-black uppercase tracking-wider text-rose-300">
                  Automated SLA &amp; Aging Escalation Monitor
                </p>
                <div className="flex flex-wrap gap-3 text-[11px] font-bold">
                  <span className="text-amber-300">
                    Unassigned &gt;15m: {escalations.unassignedOver15m?.length || 0}
                  </span>
                  <span className="text-orange-300">
                    Pickup Stalled &gt;30m: {escalations.pickupStalledOver30m?.length || 0}
                  </span>
                  <span className="text-rose-300">
                    SLA At-Risk: {escalations.slaAtRisk?.length || 0}
                  </span>
                  <span className="text-cyan-300">
                    Temp Excursions: {escalations.activeTempExcursions?.length || 0}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  ...(escalations.activeTempExcursions || []),
                  ...(escalations.unassignedOver15m || []),
                  ...(escalations.slaAtRisk || []),
                ]
                  .slice(0, 6)
                  .map((eo) => (
                    <button
                      key={eo.orderId}
                      type="button"
                      onClick={() => setSelectedOrderModal(eo)}
                      className="px-3 py-1.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-rose-500/25 text-xs font-mono text-white cursor-pointer"
                    >
                      #{eo.orderId} ({eo.orderStatus})
                    </button>
                  ))}
              </div>
            </div>
          )}

        {/* Master Stats Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            <div className="group relative overflow-hidden bg-slate-900/40 border border-white/10 p-6 sm:p-8 md:p-10 rounded-[2rem] md:rounded-[3rem] transition-all hover:bg-slate-900/60 shadow-2xl">
              <div className="absolute -right-10 -top-10 w-40 h-40 bg-violet-600/10 rounded-full blur-3xl group-hover:bg-violet-600/20 transition-all"></div>
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-6">
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-violet-500/10 text-violet-500 border border-violet-500/20 shadow-inner">
                    <FaRupeeSign size={24} />
                  </div>
                  <div className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-[10px] font-black border border-emerald-500/20 flex items-center gap-1">
                    <FiTrendingUp /> LIVE
                  </div>
                </div>
                <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[11px] mb-2">
                  Net Portfolio Value
                </p>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tighter">
                  <span className="text-slate-500 font-light mr-1">₹</span>
                  {totalRevenue.toLocaleString()}
                </h2>
              </div>
            </div>

            <div className="group relative overflow-hidden bg-slate-900/40 border border-white/10 p-6 sm:p-8 md:p-10 rounded-[2rem] md:rounded-[3rem] transition-all hover:bg-slate-900/60 shadow-2xl">
              <div className="absolute -right-10 -top-10 w-40 h-40 bg-emerald-600/10 rounded-full blur-3xl"></div>
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-6">
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    <FaChartLine size={24} />
                  </div>
                </div>
                <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[11px] mb-2">
                  Today&apos;s Performance
                </p>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-emerald-400 tracking-tighter">
                  <span className="text-emerald-500/30 font-light mr-1">₹</span>
                  {todayRevenue.toLocaleString()}
                </h2>
                <p className="mt-4 text-slate-400 text-xs flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Calculating in real-time
                </p>
              </div>
            </div>
          </div>

          {/* Action Hub */}
          <div className="lg:col-span-4 flex flex-col gap-5 sm:gap-6">
            <Link
              to="/admin/create"
              className="group relative flex-1 flex items-center justify-between p-6 sm:p-8 bg-gradient-to-r from-violet-600 to-indigo-600 rounded-[2rem] md:rounded-[2.5rem] transition-all hover:scale-[1.02] hover:shadow-[0_20px_40px_rgba(99,102,241,0.3)] overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative z-10">
                <h3 className="text-white font-black text-xl tracking-tight">
                  New Order
                </h3>
                <p className="text-violet-100/80 text-sm">
                  Deploy manual transaction
                </p>
              </div>
              <div className="relative z-10 bg-white/20 p-4 rounded-2xl group-hover:rotate-90 transition-transform duration-500">
                <FiPlusCircle size={28} className="text-white" />
              </div>
            </Link>

            <Link
              to="/admin/orders"
              className="flex-1 flex items-center justify-between p-6 sm:p-8 bg-slate-900/60 border border-white/10 rounded-[2rem] md:rounded-[2.5rem] transition-all hover:bg-slate-800 hover:border-violet-500/40 group"
            >
              <div>
                <h3 className="text-white font-black text-xl tracking-tight">
                  System Logs
                </h3>
                <p className="text-slate-400 text-sm">
                  Comprehensive data audit
                </p>
              </div>
              <div className="text-slate-400 group-hover:text-white transition-colors">
                <FiList size={28} />
              </div>
            </Link>
          </div>
        </div>

        {/* Dynamic Infrastructure (Filters) */}
        <section className="space-y-6 md:space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/5 pb-6">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tighter">
                Execution Grid
              </h2>
              <p className="text-slate-400 text-sm">
                Monitor and filter live order life-cycles.
              </p>
            </div>
            <div className="bg-slate-900/80 p-1.5 rounded-2xl border border-white/10 flex items-center gap-2 w-full md:w-auto">
              <FiSearch className="ml-3 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search ID, customer, agent..."
                className="bg-transparent border-none outline-none text-sm p-2 w-full md:w-64 text-white placeholder:text-slate-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 sm:gap-5">
            <StatCard
              title="Global Stack"
              value={orders.length}
              icon={<FaBox />}
              active={selectedFilter === "ALL"}
              onClick={() => {
                setSelectedFilter("ALL");
                setCurrentPage(1);
              }}
              color="blue"
            />
            <StatCard
              title="Fulfilled"
              value={delivered.length}
              icon={<FaCheckCircle />}
              active={selectedFilter === "DELIVERED"}
              onClick={() => {
                setSelectedFilter("DELIVERED");
                setCurrentPage(1);
              }}
              color="emerald"
            />
            <StatCard
              title="Pending"
              value={pending.length}
              icon={<FaClock />}
              active={selectedFilter === "PENDING"}
              onClick={() => {
                setSelectedFilter("PENDING");
                setCurrentPage(1);
              }}
              color="amber"
            />
            <StatCard
              title="Today's Input"
              value={todayOrders.length}
              icon={<FaTruck />}
              active={selectedFilter === "TODAY"}
              onClick={() => {
                setSelectedFilter("TODAY");
                setCurrentPage(1);
              }}
              color="indigo"
            />
            <StatCard
              title="T. Success"
              value={todayDelivered.length}
              icon={<FaCheckCircle />}
              active={selectedFilter === "TODAY_DELIVERED"}
              onClick={() => {
                setSelectedFilter("TODAY_DELIVERED");
                setCurrentPage(1);
              }}
              color="violet"
            />
            <StatCard
              title="T. Processing"
              value={todayPending.length}
              icon={<FaClock />}
              active={selectedFilter === "TODAY_PENDING"}
              onClick={() => {
                setSelectedFilter("TODAY_PENDING");
                setCurrentPage(1);
              }}
              color="rose"
            />
          </div>
        </section>

        {/* Analytics Visualization */}
        <div className="group relative bg-slate-900/40 border border-white/10 rounded-[2rem] md:rounded-[3rem] p-5 sm:p-8 md:p-12 transition-all hover:bg-slate-900/60 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8 md:mb-12">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tighter">
                Volume Analytics
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Algorithmic revenue forecasting and trends
              </p>
            </div>
            <div className="flex p-1.5 bg-black/40 rounded-2xl border border-white/5 shadow-inner">
              <button
                type="button"
                onClick={() => setChartView("live")}
                className={`px-4 sm:px-6 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer ${
                  chartView === "live"
                    ? "text-white bg-slate-800 shadow-lg"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Live View
              </button>
              <button
                type="button"
                onClick={() => setChartView("history")}
                className={`px-4 sm:px-6 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer ${
                  chartView === "history"
                    ? "text-white bg-slate-800 shadow-lg"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                History
              </button>
            </div>
          </div>
          <div className="h-[280px] sm:h-[350px] md:h-[420px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#1e293b"
                  opacity={0.3}
                />
                <XAxis
                  dataKey="date"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={14}
                  fontWeight={600}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `₹${val}`}
                  fontWeight={600}
                />
                <Tooltip
                  cursor={{
                    stroke: "#8b5cf6",
                    strokeWidth: 2,
                    strokeDasharray: "4 4",
                  }}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "20px",
                    padding: "12px 16px",
                    color: "#fff",
                    fontSize: "12px",
                    boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#8b5cf6"
                  strokeWidth={4}
                  fillOpacity={1}
                  fill="url(#colorRev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Master Registry Table */}
        <div
          id="orders-table"
          className="bg-slate-900/40 border border-white/10 rounded-[2rem] md:rounded-[3rem] overflow-hidden shadow-2xl"
        >
          <div className="p-5 sm:p-8 md:p-10 border-b border-white/10 flex flex-wrap justify-between items-center gap-6 bg-gradient-to-b from-white/5 to-transparent">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-white flex flex-wrap items-center gap-3 tracking-tighter">
                Order Registry
                <span className="text-[10px] font-black bg-indigo-500/10 text-indigo-400 px-4 py-1.5 rounded-full border border-indigo-500/20 uppercase tracking-[0.2em]">
                  {selectedFilter}
                </span>
              </h2>
              <p className="text-slate-400 text-sm mt-2">
                Displaying {filteredOrders.length} authenticated records from ledger
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex -space-x-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="w-10 h-10 rounded-full border-4 border-[#0f172a] bg-slate-800"
                  ></div>
                ))}
                <div className="w-10 h-10 rounded-full border-4 border-[#0f172a] bg-violet-600 flex items-center justify-center text-[10px] font-bold">
                  +{deliveryBoys.length}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportOrdersToCsv(
                    filteredOrders,
                    `hubcenter-registry-${filteredOrders.length}.csv`
                  )
                }
                className="flex items-center gap-2 px-4 py-3.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 rounded-2xl text-emerald-300 text-xs font-bold uppercase tracking-wider transition-all shadow-xl cursor-pointer"
              >
                <FiDownload size={16} />
                <span className="hidden sm:inline">Export CSV</span>
              </button>
              <button
                type="button"
                aria-label="Scroll to filters"
                onClick={() =>
                  document
                    .getElementById("admin-filter-bar")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="p-3.5 sm:p-4 bg-slate-800 rounded-2xl border border-white/10 text-slate-300 hover:text-white transition-all shadow-xl cursor-pointer"
              >
                <FiFilter size={20} />
              </button>
            </div>
          </div>

          {/* Integrated Filter Bar */}
          <div
            id="admin-filter-bar"
            className="w-full p-4 sm:p-6 bg-slate-900/40 backdrop-blur-xl border-b border-white/10"
          >
            <div className="flex flex-col lg:flex-row lg:items-end gap-4 sm:gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-grow lg:flex-grow-0">
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider ml-1">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-950/50 text-white text-sm border border-white/10 rounded-xl px-4 py-3 focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 outline-none transition-all hover:bg-slate-900 cursor-pointer [color-scheme:dark]"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider ml-1">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-950/50 text-white text-sm border border-white/10 rounded-xl px-4 py-3 focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 outline-none transition-all hover:bg-slate-900 cursor-pointer [color-scheme:dark]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2 min-w-[200px]">
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider ml-1">
                  Delivery Boy
                </label>
                <div className="relative">
                  <select
                    value={selectedDeliveryBoy}
                    onChange={(e) => {
                      setSelectedDeliveryBoy(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-950/50 text-white text-sm border border-white/10 rounded-xl px-4 py-3 focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 outline-none transition-all hover:bg-slate-900 cursor-pointer appearance-none"
                  >
                    <option value="" className="bg-slate-900 text-white">
                      All Delivery Boys
                    </option>
                    {deliveryBoys.map((boy) => (
                      <option
                        key={boy._id}
                        value={boy.name}
                        className="bg-slate-900 text-white"
                      >
                        {boy.name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-slate-400">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 flex-1">
                <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider ml-1">
                  Quick Filters
                </label>
                <div className="flex flex-wrap sm:flex-nowrap gap-1.5 p-1.5 bg-slate-950/50 rounded-xl border border-white/5">
                  {["ALL", "DELIVERED", "PENDING", "TODAY"].map((filter) => (
                    <button
                      type="button"
                      key={filter}
                      onClick={() => {
                        setSelectedFilter(filter);
                        setCurrentPage(1);
                      }}
                      className={`flex-1 min-w-[75px] px-3 py-2 text-[11px] font-bold rounded-lg transition-all duration-200 uppercase tracking-tight cursor-pointer ${
                        selectedFilter === filter
                          ? "bg-violet-600 text-white shadow-lg shadow-violet-600/20"
                          : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                    setSearchTerm("");
                    setSelectedFilter("ALL");
                    setSelectedDeliveryBoy("");
                    setCurrentPage(1);
                  }}
                  className="w-full lg:w-auto px-6 py-3 text-sm font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl border border-rose-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Card Stack (App-Style) */}
          <div className="md:hidden px-4 space-y-3 mb-4">
            {currentOrders.length === 0 ? (
              <EmptyState
                title="No Orders Found"
                description="No orders match your current search or date filters."
              />
            ) : (
              currentOrders.map((o) => (
                <div
                  key={o._id}
                  onClick={() => setSelectedOrderModal(o)}
                  className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 active:scale-[0.99] transition-transform space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-black text-violet-300">
                        #{o.orderId}
                      </span>
                      <p className="font-bold text-white text-sm mt-0.5">{o.customerName}</p>
                      <p className="text-[11px] text-slate-400">
                        {o.city || "Hub"} • {o.assignedDeliveryBoy?.name || "Unassigned"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-emerald-400 text-base">
                        ₹{(o.totalAmount || 0).toLocaleString()}
                      </p>
                      <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-black uppercase text-slate-200">
                        {o.orderStatus}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block overflow-x-auto custom-scrollbar">
            <table className="w-full text-left min-w-[1050px] border-separate border-spacing-y-3 px-4 sm:px-8">
              <thead>
                <tr className="text-slate-400 text-[10px] uppercase tracking-[0.3em] font-black">
                  <th className="px-6 py-5">Rank</th>
                  <th className="px-6 py-5">ID Token</th>
                  <th className="px-6 py-5">Customer Profile</th>
                  <th className="px-6 py-5">Settlement</th>
                  <th className="px-6 py-5">Ops Lead</th>
                  <th className="px-6 py-5">Progress</th>
                  <th className="px-6 py-5 text-right">Yield</th>
                  <th className="px-6 py-5 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {currentOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-6 py-12 text-center text-slate-400 text-sm"
                    >
                      No orders found matching the selected filters.
                    </td>
                  </tr>
                ) : (
                  currentOrders.map((o, index) => (
                    <tr
                      key={o._id}
                      className="group hover:bg-white/[0.03] transition-all duration-300"
                    >
                      <td className="px-6 py-5 text-slate-500 text-xs font-black first:rounded-l-3xl bg-slate-900/40">
                        {(indexOfFirstItem + index + 1)
                          .toString()
                          .padStart(2, "0")}
                      </td>
                      <td className="px-6 py-5 font-mono text-violet-400 text-sm font-bold bg-slate-900/40 group-hover:text-violet-300">
                        <div>#{o.orderId?.slice(-6).toUpperCase() || "X-000"}</div>
                        {(o.priority === "Urgent" || o.requiresColdChain || o.requiresPrescription) && (
                          <div className="flex flex-wrap gap-1 mt-1 font-sans">
                            {o.priority === "Urgent" && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[9px] font-black uppercase">
                                Urgent
                              </span>
                            )}
                            {o.requiresColdChain && (
                              <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[9px] font-black uppercase">
                                Cold
                              </span>
                            )}
                            {o.requiresPrescription && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase">
                                Rx
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-5 bg-slate-900/40">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-xs font-black border border-white/10 group-hover:border-violet-500/50 transition-all shadow-lg">
                            {o.customerName?.charAt(0) || "U"}
                          </div>
                          <div>
                            <div className="text-sm font-black text-white group-hover:text-violet-200 transition-colors">
                              {o.customerName}
                            </div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                              {o.contact || "Verified Identity"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 bg-slate-900/40">
                        <div
                          className={`flex items-center gap-2 text-[10px] font-black px-4 py-2 rounded-xl w-fit border shadow-sm ${
                            isOnlinePayment(o.paymentMethod)
                              ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                              : "bg-amber-500/10 border-amber-500/20 text-amber-400"
                          }`}
                        >
                          {isOnlinePayment(o.paymentMethod) ? (
                            <FaCreditCard />
                          ) : (
                            <FaWallet />
                          )}
                          {o.paymentMethod?.toUpperCase() || "COD"}
                        </div>
                      </td>
                      <td className="px-6 py-5 bg-slate-900/40">
                        <div className="flex flex-col gap-1.5">
                          <div className="text-xs text-slate-300 font-bold flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-violet-500"></div>
                            {o.assignedDeliveryBoy?.name || "UNASSIGNED"}
                          </div>
                          <div className="flex flex-col ml-3.5">
                            <span className="text-[10px] text-slate-400 font-bold tracking-tight">
                              {new Date(o.createdAt).toLocaleDateString(
                                "en-GB",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                }
                              )}
                            </span>
                            <span className="text-[9px] text-slate-500 font-medium uppercase italic">
                              {new Date(o.createdAt).toLocaleTimeString(
                                "en-US",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  hour12: true,
                                }
                              )}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 bg-slate-900/40">
                        <div className="flex flex-col gap-1.5">
                          <span
                            className={`flex items-center gap-2 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.1em] w-fit border ${
                              o.orderStatus === "Delivered"
                                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-500 border-amber-500/20 animate-pulse"
                            }`}
                          >
                            {o.orderStatus === "Delivered" ? (
                              <FaCheckCircle />
                            ) : (
                              <FaClock />
                            )}
                            {o.orderStatus}
                          </span>
                          {(() => {
                            const sla = getSlaStatus(o);
                            return sla.label ? (
                              <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase border w-fit ${sla.badgeClass}`}>
                                {sla.label}
                              </span>
                            ) : null;
                          })()}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right bg-slate-900/40">
                        <span className="text-sm font-black text-white tracking-tighter italic">
                          ₹{(o.totalAmount || 0).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-center last:rounded-r-3xl bg-slate-900/40">
                        <button
                          type="button"
                          aria-label={`View details for ${o.orderId}`}
                          onClick={() => setSelectedOrderModal(o)}
                          className="p-2 hover:bg-violet-500/20 rounded-xl text-slate-400 hover:text-violet-400 transition-all cursor-pointer"
                        >
                          <FiArrowUpRight size={18} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 sm:px-10 py-6 sm:py-8 bg-slate-900/60 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => handlePageChange(safePage - 1)}
                className="group flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-3 rounded-2xl bg-slate-800 border border-white/5 text-slate-400 disabled:opacity-20 hover:text-white transition-all hover:border-white/20"
              >
                <FiChevronLeft className="group-hover:-translate-x-1 transition-transform" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                  Previous
                </span>
              </button>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    type="button"
                    key={i + 1}
                    onClick={() => handlePageChange(i + 1)}
                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-2xl text-xs font-black transition-all duration-500 border ${
                      safePage === i + 1
                        ? "bg-violet-600 border-violet-400 text-white shadow-[0_15px_30px_rgba(139,92,246,0.3)] scale-105"
                        : "bg-slate-800 border-white/5 text-slate-400 hover:border-slate-400"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => handlePageChange(safePage + 1)}
                className="group flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-3 rounded-2xl bg-slate-800 border border-white/5 text-slate-400 disabled:opacity-20 hover:text-white transition-all hover:border-white/20"
              >
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                  Next
                </span>
                <FiChevronRight className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          )}
        </div>

        {/* FINANCIAL OVERVIEW */}
        <div className="w-full mt-8 mb-10">
          <div className="flex items-center gap-3 mb-6 md:mb-8 px-2">
            <div className="h-8 w-1.5 bg-gradient-to-b from-violet-500 to-fuchsia-500 rounded-full shadow-[0_0_15px_rgba(139,92,246,0.5)]"></div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight italic">
              FINANCIAL OVERVIEW
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-6">
            <div className="group relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-emerald-500/20 bg-gradient-to-br from-emerald-950/40 via-slate-900/90 to-slate-900 backdrop-blur-xl p-6 transition-all duration-500 hover:-translate-y-1.5 hover:border-emerald-500/50">
              <div className="relative z-10 flex items-center gap-5">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                  <FaCheckCircle className="text-emerald-400" size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-emerald-500/80 uppercase tracking-[0.2em]">
                    Delivered
                  </p>
                  <p className="text-2xl font-black text-white mt-1 tracking-tight">
                    ₹
                    {filteredOrders
                      .filter((o) => o.orderStatus === "Delivered")
                      .reduce((s, o) => s + (o.totalAmount || 0), 0)
                      .toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-amber-500/20 bg-gradient-to-br from-amber-950/40 via-slate-900/90 to-slate-900 backdrop-blur-xl p-6 transition-all duration-500 hover:-translate-y-1.5 hover:border-amber-500/50">
              <div className="relative z-10 flex items-center gap-5">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                  <FaClock className="text-amber-400" size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-amber-500/80 uppercase tracking-[0.2em]">
                    Pending
                  </p>
                  <p className="text-2xl font-black text-white mt-1 tracking-tight">
                    ₹
                    {filteredOrders
                      .filter((o) => o.orderStatus !== "Delivered")
                      .reduce((s, o) => s + (o.totalAmount || 0), 0)
                      .toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-white/10 bg-slate-900/60 backdrop-blur-xl p-6 transition-all duration-500 hover:bg-emerald-500/5 hover:border-emerald-400/30">
              <div className="flex flex-col justify-center items-center h-full text-center">
                <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-2">
                  <p className="text-[9px] font-black text-emerald-400 uppercase tracking-[0.2em]">
                    Status Total
                  </p>
                </div>
                <p className="text-3xl font-black text-emerald-400">
                  ₹
                  {filteredOrders
                    .reduce((s, o) => s + (o.totalAmount || 0), 0)
                    .toLocaleString()}
                </p>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-blue-500/20 bg-gradient-to-br from-blue-950/40 via-slate-900/90 to-slate-900 backdrop-blur-xl p-6 transition-all duration-500 hover:-translate-y-1.5 hover:border-blue-500/50">
              <div className="relative z-10 flex items-center gap-5">
                <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                  <FaCreditCard className="text-blue-400" size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-blue-500/80 uppercase tracking-[0.2em]">
                    Digital
                  </p>
                  <p className="text-2xl font-black text-white mt-1 tracking-tight">
                    ₹
                    {filteredOrders
                      .filter((o) => isOnlinePayment(o.paymentMethod))
                      .reduce((s, o) => s + (o.totalAmount || 0), 0)
                      .toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-slate-500/20 bg-gradient-to-br from-slate-800/40 via-slate-900/90 to-slate-900 backdrop-blur-xl p-6 transition-all duration-500 hover:-translate-y-1.5 hover:border-slate-400/50">
              <div className="relative z-10 flex items-center gap-5">
                <div className="w-14 h-14 rounded-2xl bg-slate-700/30 flex items-center justify-center border border-white/10">
                  <FaWallet className="text-slate-300" size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                    Cash
                  </p>
                  <p className="text-2xl font-black text-white mt-1 tracking-tight">
                    ₹
                    {filteredOrders
                      .filter((o) => !isOnlinePayment(o.paymentMethod))
                      .reduce((s, o) => s + (o.totalAmount || 0), 0)
                      .toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-white/10 bg-slate-900/60 backdrop-blur-xl p-6 transition-all duration-500 hover:bg-blue-500/5 hover:border-blue-400/30">
              <div className="flex flex-col justify-center items-center h-full text-center">
                <div className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 mb-2">
                  <p className="text-[9px] font-black text-blue-400 uppercase tracking-[0.2em]">
                    Pay Total
                  </p>
                </div>
                <p className="text-3xl font-black text-blue-400">
                  ₹
                  {filteredOrders
                    .reduce((s, o) => s + (o.totalAmount || 0), 0)
                    .toLocaleString()}
                </p>
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-2 xl:col-span-2 group relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-violet-500/40 bg-gradient-to-br from-violet-900/40 via-indigo-950/60 to-slate-900 p-6 sm:p-8 transition-all duration-700 hover:shadow-[0_30px_60px_rgba(139,92,246,0.25)] hover:border-violet-400">
              <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="text-center md:text-left">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md mb-4">
                    <span className="h-2 w-2 rounded-full bg-violet-500"></span>
                    <span className="text-[10px] font-black text-violet-200 uppercase tracking-[0.25em]">
                      {selectedFilter || "OVERALL ANALYSIS"}
                    </span>
                  </div>
                  <p className="text-[12px] font-bold text-slate-400 uppercase tracking-[0.35em]">
                    Grand Total Revenue
                  </p>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-black text-violet-400">
                    ₹
                  </span>
                  <span className="text-4xl sm:text-5xl md:text-6xl font-black text-white tracking-tighter">
                    {filteredOrders
                      .reduce((sum, o) => sum + (o.totalAmount || 0), 0)
                      .toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* TODAY'S ANALYTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-6">
          <div className="relative overflow-hidden group bg-emerald-950/40 backdrop-blur-xl p-5 rounded-3xl border border-emerald-500/20 hover:border-emerald-500/50 transition-all duration-300 shadow-xl">
            <div className="relative z-10 flex flex-col gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                <FaCheckCircle className="text-emerald-400" size={18} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-emerald-300/70 uppercase tracking-widest">
                  Today Delivered
                </p>
                <h3 className="text-2xl font-black text-white mt-1">
                  ₹
                  {todayOrders
                    .filter((o) => o.orderStatus === "Delivered")
                    .reduce((s, o) => s + (o.totalAmount || 0), 0)
                    .toLocaleString()}
                </h3>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden group bg-amber-950/40 backdrop-blur-xl p-5 rounded-3xl border border-amber-500/20 hover:border-amber-500/50 transition-all duration-300 shadow-xl">
            <div className="relative z-10 flex flex-col gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center border border-amber-500/30">
                <FaClock className="text-amber-400" size={18} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-amber-300/70 uppercase tracking-widest">
                  Today Pending
                </p>
                <h3 className="text-2xl font-black text-white mt-1">
                  ₹
                  {todayOrders
                    .filter((o) => o.orderStatus !== "Delivered")
                    .reduce((s, o) => s + (o.totalAmount || 0), 0)
                    .toLocaleString()}
                </h3>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden group bg-gradient-to-br from-emerald-900/40 to-slate-900/60 backdrop-blur-xl p-5 rounded-3xl border border-emerald-500/30 hover:border-emerald-400/50 transition-all duration-300 shadow-xl">
            <div className="relative z-10 flex flex-col gap-3 text-center items-center justify-center py-2">
              <p className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em]">
                Today Total
              </p>
              <h3 className="text-3xl font-black text-white">
                ₹
                {todayOrders
                  .reduce((s, o) => s + (o.totalAmount || 0), 0)
                  .toLocaleString()}
              </h3>
            </div>
          </div>

          <div className="relative overflow-hidden group bg-blue-950/40 backdrop-blur-xl p-5 rounded-3xl border border-blue-500/20 hover:border-blue-500/50 transition-all duration-300 shadow-xl">
            <div className="relative z-10 flex flex-col gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center border border-blue-500/30">
                <FaCreditCard className="text-blue-400" size={18} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-blue-300/70 uppercase tracking-widest">
                  Today Digital
                </p>
                <h3 className="text-2xl font-black text-white mt-1">
                  ₹
                  {todayOrders
                    .filter((o) => isOnlinePayment(o.paymentMethod))
                    .reduce((s, o) => s + (o.totalAmount || 0), 0)
                    .toLocaleString()}
                </h3>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden group bg-slate-800/40 backdrop-blur-xl p-5 rounded-3xl border border-slate-500/20 hover:border-slate-400/50 transition-all duration-300 shadow-xl">
            <div className="relative z-10 flex flex-col gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-700/50 flex items-center justify-center border border-white/10">
                <FaWallet className="text-slate-300" size={18} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Today Cash
                </p>
                <h3 className="text-2xl font-black text-white mt-1">
                  ₹
                  {todayOrders
                    .filter((o) => !isOnlinePayment(o.paymentMethod))
                    .reduce((s, o) => s + (o.totalAmount || 0), 0)
                    .toLocaleString()}
                </h3>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden group bg-gradient-to-br from-blue-900/40 to-slate-900/60 backdrop-blur-xl p-5 rounded-3xl border border-blue-500/30 hover:border-blue-400/50 transition-all duration-300 shadow-xl">
            <div className="relative z-10 flex flex-col gap-3 text-center items-center justify-center py-2">
              <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em]">
                Pay Total
              </p>
              <h3 className="text-3xl font-black text-white">
                ₹
                {todayOrders
                  .reduce((s, o) => s + (o.totalAmount || 0), 0)
                  .toLocaleString()}
              </h3>
            </div>
          </div>

          <div className="relative overflow-hidden group bg-gradient-to-br from-violet-900/60 via-indigo-950/80 to-slate-900 p-6 rounded-[2rem] md:rounded-[2.5rem] border border-violet-500/40 sm:col-span-2 lg:col-span-3 xl:col-span-2 flex flex-wrap items-center justify-between gap-4 shadow-2xl transition-all duration-500 hover:scale-[1.01]">
            <div className="relative z-10">
              <span className="px-3 py-1 rounded-full bg-violet-500/30 border border-violet-400/40 text-[10px] font-black text-violet-200 uppercase tracking-widest">
                Summary Spotlight
              </span>
              <p className="text-xs font-bold text-violet-300/80 uppercase tracking-[0.3em] mt-4">
                Today Grand Total
              </p>
            </div>

            <div className="relative z-10 flex items-baseline gap-1">
              <span className="text-xl font-bold text-violet-400">₹</span>
              <span className="text-4xl md:text-5xl font-black text-white tracking-tighter drop-shadow-lg">
                {todayOrders
                  .reduce((sum, o) => sum + (o.totalAmount || 0), 0)
                  .toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center pb-10">
          <div className="w-16 h-1 bg-gradient-to-r from-transparent via-slate-800 to-transparent mx-auto mb-6"></div>
          <p className="text-slate-500 text-[11px] font-black uppercase tracking-[0.4em]">
            HubCenter Administrative Protocol • Secured
          </p>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrderModal && (
        <div
          className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedOrderModal(null)}
        >
          <div
            className="w-full max-w-lg bg-[#0f172a] border border-white/15 rounded-t-3xl sm:rounded-3xl p-5 sm:p-8 shadow-2xl space-y-5 max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-violet-400 font-bold">
                  Order Details
                </p>
                <h3 className="text-xl font-black text-white">
                  {selectedOrderModal.orderId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderModal(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-400">Customer</p>
                <p className="font-bold text-white">
                  {selectedOrderModal.customerName}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Contact</p>
                <p className="font-bold text-white">
                  {selectedOrderModal.contact || "N/A"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-400">Address</p>
                <p className="font-medium text-slate-200">
                  {selectedOrderModal.address}, {selectedOrderModal.city}{" "}
                  {selectedOrderModal.zipCode}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Verification OTP</p>
                <p className="font-mono font-bold text-amber-400">
                  {selectedOrderModal.verificationCode}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Assigned Partner</p>
                <p className="font-bold text-indigo-300">
                  {selectedOrderModal.assignedDeliveryBoy?.name || "Unassigned"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Payment</p>
                <p className="font-bold text-white">
                  {selectedOrderModal.paymentMethod} (
                  {selectedOrderModal.paymentStatus})
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Amount</p>
                <p className="font-black text-emerald-400 text-lg">
                  ₹{(selectedOrderModal.totalAmount || 0).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status & Priority</p>
                <p className="font-bold text-white">
                  {selectedOrderModal.orderStatus} •{" "}
                  {selectedOrderModal.priority || "Normal"}
                  {selectedOrderModal.requiresColdChain ? " • Cold-Chain" : ""}
                  {selectedOrderModal.requiresPrescription ? " • Rx" : ""}
                </p>
                {(selectedOrderModal.dispatchTempC != null ||
                  selectedOrderModal.deliveryTempC != null ||
                  selectedOrderModal.tempExcursion) && (
                  <p
                    className={`text-xs font-bold mt-1 ${
                      selectedOrderModal.tempExcursion ? "text-rose-400" : "text-cyan-300"
                    }`}
                  >
                    Cold-Chain Temp:{" "}
                    {selectedOrderModal.dispatchTempC != null
                      ? `Dispatch ${selectedOrderModal.dispatchTempC}°C`
                      : "N/A"}{" "}
                    / Delivery{" "}
                    {selectedOrderModal.deliveryTempC != null
                      ? `${selectedOrderModal.deliveryTempC}°C`
                      : "Pending"}
                    {selectedOrderModal.tempExcursion ? " — EXCURSION ALERT!" : ""}
                  </p>
                )}
              </div>
              {(selectedOrderModal.failureReason || selectedOrderModal.cancelledReason) && (
                <div className="sm:col-span-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                  <strong>Reason:</strong>{" "}
                  {selectedOrderModal.failureReason || selectedOrderModal.cancelledReason}
                </div>
              )}
              {selectedOrderModal.items?.length > 0 && (
                <div className="sm:col-span-2 p-3 rounded-xl bg-slate-900 border border-white/10 space-y-1.5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                    Medicine / Package Items
                  </p>
                  {selectedOrderModal.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs text-slate-200">
                      <span>
                        {item.name} × {item.qty || 1}
                      </span>
                      <span className="font-mono text-emerald-300">₹{item.price || 0}</span>
                    </div>
                  ))}
                </div>
              )}
              {(selectedOrderModal.proofImageUrl || selectedOrderModal.signatureData) && (
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {selectedOrderModal.proofImageUrl && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                        Delivery Proof Photo
                      </p>
                      <img
                        src={selectedOrderModal.proofImageUrl}
                        alt="Proof of delivery"
                        className="w-full h-32 object-cover rounded-xl border border-white/10"
                      />
                    </div>
                  )}
                  {selectedOrderModal.signatureData && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                        Recipient Signature
                      </p>
                      <img
                        src={selectedOrderModal.signatureData}
                        alt="Recipient signature"
                        className="w-full h-32 object-contain rounded-xl bg-slate-950 border border-white/10 p-2"
                      />
                    </div>
                  )}
                </div>
              )}
              {selectedOrderModal.complianceChecks?.checkedAt && (
                <div className="sm:col-span-2 p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-200">
                  <strong>Medical Handover Verified:</strong>{" "}
                  {selectedOrderModal.complianceChecks.rxVerified ? "Rx Checked • " : ""}
                  {selectedOrderModal.complianceChecks.coldChainIntact ? "Cold-Chain OK • " : ""}
                  {selectedOrderModal.dropMode ? `Drop: ${selectedOrderModal.dropMode} • ` : ""}
                  {new Date(selectedOrderModal.complianceChecks.checkedAt).toLocaleString()}
                  {selectedOrderModal.deliveryGeo?.lat != null && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${selectedOrderModal.deliveryGeo.lat},${selectedOrderModal.deliveryGeo.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 underline font-bold text-white"
                    >
                      Drop GPS Pin →
                    </a>
                  )}
                </div>
              )}
              {selectedOrderModal.orderStatus !== "Delivered" &&
                selectedOrderModal.orderStatus !== "Cancelled" && (
                  <div className="sm:col-span-2 p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>
                      <strong>Substitution:</strong>{" "}
                      {selectedOrderModal.substitution?.status &&
                      selectedOrderModal.substitution.status !== "None"
                        ? `${selectedOrderModal.substitution.status}: ${selectedOrderModal.substitution.originalItem} → ${selectedOrderModal.substitution.proposedItem}`
                        : "No alternate proposed"}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        const { value } = await Swal.fire({
                          title: `Propose Alternate — #${selectedOrderModal.orderId}`,
                          html:
                            '<input id="sub-orig" class="swal2-input" placeholder="Unavailable Item">' +
                            '<input id="sub-prop" class="swal2-input" placeholder="Proposed Substitute">' +
                            '<input id="sub-note" class="swal2-input" placeholder="Pharmacist Note">',
                          showCancelButton: true,
                          background: "#0f172a",
                          color: "#fff",
                          preConfirm: () => ({
                            originalItem: document.getElementById("sub-orig").value,
                            proposedItem: document.getElementById("sub-prop").value,
                            note: document.getElementById("sub-note").value,
                          }),
                        });
                        if (!value?.originalItem || !value?.proposedItem) return;
                        const { data } = await API.put(
                          `/orders/${selectedOrderModal.orderId}/substitution`,
                          value
                        );
                        setSelectedOrderModal(data);
                        refreshDashboard();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
                    >
                      Propose Substitute
                    </button>
                  </div>
                )}
              {selectedOrderModal.rxImageUrl && (
                <div className="sm:col-span-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-black text-amber-300">
                      Uploaded Prescription (Rx){" "}
                      {selectedOrderModal.rxApproved === true
                        ? "• APPROVED"
                        : selectedOrderModal.rxApproved === false
                          ? "• REJECTED"
                          : "• PENDING PHARMACIST CHECK"}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const { data } = await API.put(
                            `/orders/${selectedOrderModal.orderId}/rx-verify`,
                            { approved: true }
                          );
                          setSelectedOrderModal(data);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase cursor-pointer"
                      >
                        Approve Rx
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const { data } = await API.put(
                            `/orders/${selectedOrderModal.orderId}/rx-verify`,
                            { approved: false }
                          );
                          setSelectedOrderModal(data);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black uppercase cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                  <img
                    src={selectedOrderModal.rxImageUrl}
                    alt="Prescription"
                    className="max-h-40 rounded-lg border border-white/10"
                  />
                </div>
              )}
              {selectedOrderModal.customerRating?.score && (
                <div className="sm:col-span-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200">
                  <strong>Customer Rating:</strong> {selectedOrderModal.customerRating.score}/5
                  {selectedOrderModal.customerRating.feedback
                    ? ` — "${selectedOrderModal.customerRating.feedback}"`
                    : ""}
                </div>
              )}
              {selectedOrderModal.timeline?.length > 0 && (
                <div className="sm:col-span-2 p-3 rounded-xl bg-slate-900 border border-white/10 space-y-1.5 max-h-40 overflow-y-auto">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                    Audit Timeline
                  </p>
                  {selectedOrderModal.timeline.map((ev, idx) => (
                    <div key={idx} className="flex justify-between gap-2 text-[11px] text-slate-300">
                      <span>
                        <strong>{ev.status}</strong>
                        {ev.note ? ` — ${ev.note}` : ""} ({ev.actorName || "System"})
                      </span>
                      <span className="font-mono text-slate-500 shrink-0">
                        {new Date(ev.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {selectedOrderModal.callbackRequested?.requested && (
                <div className="sm:col-span-2 p-3 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-xs text-indigo-200">
                  <strong>Customer Callback Requested:</strong>{" "}
                  {selectedOrderModal.callbackRequested.preferredTime} —{" "}
                  {selectedOrderModal.callbackRequested.note}
                </div>
              )}

              <div className="sm:col-span-2 p-3 rounded-xl bg-slate-900 border border-white/10 space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  Operational Notes ({selectedOrderModal.notes?.length || 0})
                </p>
                {selectedOrderModal.notes?.length > 0 && (
                  <div className="space-y-1 max-h-24 overflow-y-auto">
                    {selectedOrderModal.notes.map((n, i) => (
                      <p key={i} className="text-xs text-slate-300">
                        <strong className="text-violet-300">{n.authorName}:</strong> {n.message}
                      </p>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Add dispatch note for rider..."
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const msg = adminNote.trim();
                      if (!msg) return;
                      try {
                        const { data } = await API.post(
                          `/orders/${selectedOrderModal.orderId}/notes`,
                          { message: msg }
                        );
                        setSelectedOrderModal((prev) =>
                          prev ? { ...prev, notes: data.notes } : null
                        );
                        setOrders((prev) =>
                          prev.map((o) =>
                            o.orderId === selectedOrderModal.orderId
                              ? { ...o, notes: data.notes }
                              : o
                          )
                        );
                        setAdminNote("");
                      } catch {
                        // ignore
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Post
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setInvoiceOrder(selectedOrderModal);
                  setSelectedOrderModal(null);
                }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <FiPrinter size={14} />
                Print Slip / QR
              </button>
            </div>
          </div>
        </div>
      )}

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      <AuditLogsModal isOpen={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}

function StatCard({ title, value, icon, onClick, active, color }) {
  const colors = {
    blue: "text-blue-400 bg-blue-500/10 border-blue-500/20 group-hover:bg-blue-500 group-hover:text-white",
    emerald:
      "text-emerald-400 bg-emerald-500/10 border-emerald-500/20 group-hover:bg-emerald-500 group-hover:text-white",
    amber:
      "text-amber-400 bg-amber-500/10 border-amber-500/20 group-hover:bg-amber-500 group-hover:text-white",
    indigo:
      "text-indigo-400 bg-indigo-500/10 border-indigo-500/20 group-hover:bg-indigo-500 group-hover:text-white",
    violet:
      "text-violet-400 bg-violet-500/10 border-violet-500/20 group-hover:bg-violet-500 group-hover:text-white",
    rose: "text-rose-400 bg-rose-500/10 border-rose-500/20 group-hover:bg-rose-500 group-hover:text-white",
  };

  return (
    <div
      onClick={onClick}
      className={`cursor-pointer group relative p-5 sm:p-7 rounded-[2rem] border transition-all duration-500 overflow-hidden ${
        active
          ? "bg-slate-800 border-violet-500/50 shadow-[0_25px_50px_-15px_rgba(139,92,246,0.2)] scale-[1.03] z-10"
          : "bg-slate-900/40 border-white/5 hover:bg-slate-900/80 hover:border-white/10"
      }`}
    >
      <div
        className={`w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-2xl mb-4 sm:mb-6 transition-all duration-500 ${colors[color]} shadow-2xl`}
      >
        {React.cloneElement(icon, { size: 22 })}
      </div>
      <div>
        <p
          className={`text-[10px] sm:text-[11px] font-black uppercase tracking-[0.2em] mb-1.5 transition-colors ${
            active
              ? "text-violet-400"
              : "text-slate-400 group-hover:text-slate-300"
          }`}
        >
          {title}
        </p>
        <h3 className="text-3xl sm:text-4xl font-black text-white tracking-tighter">
          {value}
        </h3>
      </div>

      {active && (
        <div className="absolute -bottom-8 -right-8 w-24 h-24 bg-violet-500/10 rounded-full blur-2xl"></div>
      )}
    </div>
  );
}

export default AdminDashboard;
