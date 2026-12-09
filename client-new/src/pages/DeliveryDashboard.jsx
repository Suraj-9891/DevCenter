import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import API from "../services/api";
import Navbar from "../components/Navbar";
import PageSkeleton from "../components/ui/PageSkeleton";
import EmptyState from "../components/ui/EmptyState";
import { setCredentials } from "../redux/authSlice";
import {
  flushOfflineQueue,
  getOfflineQueue,
  removeOfflineAction,
  subscribeOfflineQueue,
} from "../utils/offlineQueue";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import {
  FaTruck,
  FaCheckCircle,
  FaClock,
  FaRupeeSign,
  FaBoxOpen,
  FaPowerOff,
  FaCreditCard,
  FaChevronLeft,
  FaChevronRight,
  FaMapMarkerAlt,
} from "react-icons/fa";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { CheckCircle2, Clock } from "lucide-react";

function DeliveryDashboard() {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [online, setOnline] = useState(userInfo?.isAvailable !== false);
  const [dutyStatus, setDutyStatus] = useState(
    userInfo?.dutyStatus || (userInfo?.isAvailable === false ? "Off Duty" : "On Duty")
  );
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [briefing, setBriefing] = useState(null);
  const [gpsActive, setGpsActive] = useState(false);
  const [myRank, setMyRank] = useState(null);
  const [checklist, setChecklist] = useState({
    thermalBoxReady: true,
    icePacksCount: 2,
    batteryOk: true,
    helmetWorn: true,
    odometerStartKm: "",
  });
  const [checklistSaved, setChecklistSaved] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [sosForm, setSosForm] = useState({
    type: "SOS Emergency",
    orderId: "",
    description: "",
  });
  const [myIncidents, setMyIncidents] = useState([]);
  const [earningsSummary, setEarningsSummary] = useState(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leaveType: "Casual",
    fromDate: "",
    toDate: "",
    reason: "",
  });
  const [myLeaves, setMyLeaves] = useState([]);
  const [activeShift, setActiveShift] = useState(null);
  const [shiftBusy, setShiftBusy] = useState(false);
  const [fuelOpen, setFuelOpen] = useState(false);
  const [fuelForm, setFuelForm] = useState({
    vehiclePlate: userInfo?.vehicleNumber || "",
    logType: "Fuel Fill",
    odometerKm: "",
    amountPaid: "",
    stationName: "",
  });
  const [bagTempOpen, setBagTempOpen] = useState(false);
  const [bagTempLogs, setBagTempLogs] = useState([]);
  const [bagTempForm, setBagTempForm] = useState({ tempC: "", orderId: "", note: "" });
  const [queueOpen, setQueueOpen] = useState(false);
  const [offlineItems, setOfflineItems] = useState(() => getOfflineQueue());
  const [supportOpen, setSupportOpen] = useState(false);
  const [hubSupport, setHubSupport] = useState({ hubName: "HubCenter Logistics", supportPhone: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const knownCountRef = useRef(null);

  useEffect(() => {
    let active = true;

    const fetchMyOrders = async (isPoll = false) => {
      try {
        const { data } = await API.get("/orders/my");
        if (!active) return;
        const list = Array.isArray(data) ? data : [];

        if (
          isPoll &&
          knownCountRef.current !== null &&
          list.length > knownCountRef.current
        ) {
          const diff = list.length - knownCountRef.current;
          Swal.fire({
            toast: true,
            position: "top-end",
            icon: "info",
            title: `${diff} new order${diff > 1 ? "s" : ""} assigned!`,
            timer: 3500,
            showConfirmButton: false,
            background: "#0f172a",
            color: "#fff",
          });
          if (
            typeof Notification !== "undefined" &&
            Notification.permission === "granted" &&
            navigator.serviceWorker?.controller
          ) {
            navigator.serviceWorker.ready
              .then((reg) =>
                reg.showNotification("HubCenter — New Delivery Assigned", {
                  body: `You have ${diff} new order${diff > 1 ? "s" : ""} in My Orders.`,
                  icon: "/pwa-192x192.png",
                })
              )
              .catch(() => {});
          }
        }

        knownCountRef.current = list.length;
        setOrders(list);
      } catch (error) {
        console.error("Error fetching orders:", error);
      } finally {
        if (!isPoll && active) setLoadingOrders(false);
      }
    };

    fetchMyOrders(false);
    API.get("/delivery/leaderboard")
      .then(({ data }) => {
        if (!active || !Array.isArray(data)) return;
        const idx = data.findIndex((r) => r.riderId === userInfo?._id);
        if (idx !== -1) setMyRank({ rank: idx + 1, ...data[idx] });
      })
      .catch(() => {});
    API.get("/incidents/my")
      .then(({ data }) => {
        if (active) setMyIncidents(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    API.get("/delivery/earnings-summary")
      .then(({ data }) => {
        if (active) setEarningsSummary(data || null);
      })
      .catch(() => {});
    API.get("/leaves/my")
      .then(({ data }) => {
        if (active) setMyLeaves(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    API.get("/users/shifts")
      .then(({ data }) => {
        if (!active || !Array.isArray(data)) return;
        const open = data.find((s) => !s.endedAt);
        setActiveShift(open || null);
      })
      .catch(() => {});
    API.get("/delivery/bag-temp")
      .then(({ data }) => {
        if (active) setBagTempLogs(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    API.get("/settings/public-schedule")
      .then(({ data }) => {
        if (active && data) setHubSupport(data);
      })
      .catch(() => {});
    API.get("/delivery/briefing")
      .then(({ data }) => {
        if (active && data) setBriefing(data);
      })
      .catch(() => {});
    const unsubQueue = subscribeOfflineQueue((q) => {
      if (active) setOfflineItems(q);
    });
    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchMyOrders(true);
      }
    }, 30000);

    return () => {
      active = false;
      unsubQueue();
      clearInterval(intervalId);
    };
  }, [userInfo?._id]);

  const handleToggleOnline = async () => {
    const nextState = !online;
    setOnline(nextState);
    setTogglingOnline(true);

    if (
      nextState &&
      typeof Notification !== "undefined" &&
      Notification.permission === "default"
    ) {
      Notification.requestPermission().catch(() => {});
    }

    try {
      await API.put("/users/availability", { isAvailable: nextState });
      const nextDuty = nextState ? "On Duty" : "Off Duty";
      setDutyStatus(nextDuty);
      if (userInfo) {
        dispatch(setCredentials({ ...userInfo, isAvailable: nextState, dutyStatus: nextDuty }));
      }
    } catch (err) {
      console.error("Failed to update availability:", err);
      setOnline(!nextState);
    } finally {
      setTogglingOnline(false);
    }
  };

  const handleSetDutyStatus = async (nextDuty) => {
    try {
      setTogglingOnline(true);
      const { data } = await API.put("/users/duty-status", { dutyStatus: nextDuty });
      setDutyStatus(data.dutyStatus);
      setOnline(Boolean(data.isAvailable));
      if (userInfo) {
        dispatch(
          setCredentials({
            ...userInfo,
            dutyStatus: data.dutyStatus,
            isAvailable: Boolean(data.isAvailable),
          })
        );
      }
    } catch (err) {
      console.error("Duty update failed:", err);
    } finally {
      setTogglingOnline(false);
    }
  };

  useEffect(() => {
    if (!gpsActive) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) return;

    const pushGps = () => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          API.put("/users/location", {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          }).catch(() => {});
        },
        () => {},
        { enableHighAccuracy: true, timeout: 10000 }
      );
    };

    pushGps();
    const gpsTimer = setInterval(pushGps, 45000);
    return () => clearInterval(gpsTimer);
  }, [gpsActive]);

  const today = new Date().toDateString();

  const delivered = orders.filter((o) => o.orderStatus === "Delivered");
  const pending = orders.filter((o) => o.orderStatus !== "Delivered");
  const todayOrders = orders.filter(
    (o) => new Date(o.createdAt).toDateString() === today
  );
  const todayDelivered = delivered.filter(
    (o) => new Date(o.updatedAt).toDateString() === today
  );
  const totalEarnings = delivered.reduce((a, b) => a + (b.totalAmount || 0), 0);
  const todayEarnings = todayDelivered.reduce(
    (a, b) => a + (b.totalAmount || 0),
    0
  );

  const chartData = orders.slice(-7).map((o) => ({
    date: new Date(o.createdAt).toLocaleDateString([], {
      day: "2-digit",
      month: "short",
    }),
    amount: o.totalAmount || 0,
  }));

  let filteredOrders = orders;
  if (filter === "DELIVERED") filteredOrders = delivered;
  if (filter === "PENDING") filteredOrders = pending;
  if (filter === "TODAY") filteredOrders = todayOrders;

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const safePage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const indexOfLastItem = safePage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredOrders.slice(indexOfFirstItem, indexOfLastItem);

  const statusToggleButton = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setGpsActive((prev) => !prev)}
        title="Share Live GPS Coordinates"
        className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
          gpsActive
            ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/40"
            : "bg-slate-900/70 text-slate-400 border-white/10 hover:text-white"
        }`}
      >
        <FaMapMarkerAlt className={gpsActive ? "animate-bounce" : ""} />
        <span className="hidden md:inline">
          {gpsActive ? "GPS Live" : "Share GPS"}
        </span>
      </button>

      <button
        type="button"
        disabled={togglingOnline}
        onClick={handleToggleOnline}
        className={`group relative px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-2xl text-xs font-bold transition-all duration-300 flex items-center gap-2 border cursor-pointer ${
          online
            ? "bg-green-500/10 text-green-400 border-green-500/40 shadow-[0_0_15px_rgba(34,197,94,0.2)]"
            : "bg-red-500/10 text-red-400 border-red-500/40"
        }`}
      >
        <FaPowerOff className={`${online ? "animate-pulse" : ""}`} />
        <span className="hidden sm:inline">
          {online ? "Status: Online" : "Status: Offline"}
        </span>
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#020617] text-white font-sans">
      <Navbar rightSlot={statusToggleButton} />

      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Header & Native Field Actions Dock */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-3 text-white">
                <FaTruck className="text-amber-400 shrink-0" /> Delivery Hub
              </h2>
              <p className="text-slate-400 mt-1 uppercase tracking-widest text-[11px] font-bold">
                HubCenter Partner Portal • Field Operations
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap gap-2">
            <Link
              to="/delivery/route"
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-200 text-xs font-bold flex items-center justify-center text-center transition"
            >
              Route Runsheet
            </Link>
            <Link
              to="/delivery/gear"
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-200 text-xs font-bold flex items-center justify-center text-center transition"
            >
              My Gear &amp; Lab
            </Link>
            <Link
              to="/delivery/sop"
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold flex items-center justify-center text-center transition"
            >
              SOP Handbook
            </Link>
            <button
              type="button"
              onClick={() => setBagTempOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-bold flex items-center justify-center cursor-pointer transition"
            >
              Box Temp (°C)
            </button>
            <button
              type="button"
              onClick={() => setQueueOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-bold flex items-center justify-center cursor-pointer transition"
            >
              Sync Queue ({offlineItems.length})
            </button>
            <button
              type="button"
              onClick={() => setSupportOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-500/30 text-fuchsia-300 text-xs font-bold flex items-center justify-center cursor-pointer transition"
            >
              Hub Hotline
            </button>
            <Link
              to="/delivery/performance"
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-200 text-xs font-bold flex items-center justify-center text-center transition"
            >
              My Insights
            </Link>
            <Link
              to="/delivery/scanner"
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-xs font-bold flex items-center justify-center text-center transition"
            >
              Product Scanner
            </Link>
            {/* 3-State Duty / Break Toggle */}
            <div className="col-span-2 sm:col-span-3 inline-flex rounded-2xl bg-slate-900/90 border border-white/10 p-1 gap-1">
              {["On Duty", "On Break", "Off Duty"].map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={togglingOnline}
                  onClick={() => handleSetDutyStatus(st)}
                  className={`flex-1 px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider cursor-pointer transition ${
                    dutyStatus === st
                      ? st === "On Duty"
                        ? "bg-emerald-500 text-slate-950"
                        : st === "On Break"
                        ? "bg-amber-400 text-slate-950"
                        : "bg-rose-500 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={shiftBusy}
              onClick={async () => {
                setShiftBusy(true);
                try {
                  const getGeo = () =>
                    new Promise((res) => {
                      if (typeof navigator !== "undefined" && navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          (pos) => res({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                          () => res({}),
                          { timeout: 1500 }
                        );
                      } else res({});
                    });
                  const geo = await getGeo();
                  if (activeShift) {
                    const { data } = await API.post("/users/shifts/clock-out", geo);
                    setActiveShift(null);
                    Swal.fire({
                      icon: "success",
                      title: `Shift Ended (${data.durationMinutes}m)`,
                      timer: 1400,
                      showConfirmButton: false,
                      background: "#0f172a",
                      color: "#fff",
                    });
                  } else {
                    const { data } = await API.post("/users/shifts/clock-in", geo);
                    setActiveShift(data);
                    Swal.fire({
                      icon: "success",
                      title: "Shift Clocked In",
                      timer: 1300,
                      showConfirmButton: false,
                      background: "#0f172a",
                      color: "#fff",
                    });
                  }
                } catch (err) {
                  console.error(err);
                } finally {
                  setShiftBusy(false);
                }
              }}
              className={`min-h-[42px] px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center justify-center cursor-pointer transition ${
                activeShift
                  ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                  : "bg-violet-500/15 border-violet-500/30 text-violet-300"
              }`}
            >
              {activeShift ? "Clock Out Shift" : "Clock In Shift"}
            </button>
            <button
              type="button"
              onClick={() => setLeaveOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-center cursor-pointer transition"
            >
              Request Leave {myLeaves.filter((l) => l.status === "Pending").length > 0 ? `(${myLeaves.filter((l) => l.status === "Pending").length})` : ""}
            </button>
            <button
              type="button"
              onClick={() => setFuelOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center cursor-pointer transition"
            >
              Fuel / EV Swap
            </button>
            <button
              type="button"
              onClick={() => setSosOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center justify-center cursor-pointer transition col-span-2 sm:col-span-1"
            >
              SOS / Incident {myIncidents.filter((i) => i.status !== "Resolved").length > 0 ? `(${myIncidents.filter((i) => i.status !== "Resolved").length})` : ""}
            </button>
          </div>
        </div>

        {loadingOrders ? (
          <PageSkeleton count={5} />
        ) : (
          <>

        {(userInfo?.licenseExpiry || userInfo?.insuranceExpiry) &&
          (() => {
            const now = Date.now();
            const dlDays = userInfo.licenseExpiry
              ? Math.ceil((new Date(userInfo.licenseExpiry).getTime() - now) / 86400000)
              : 999;
            const insDays = userInfo.insuranceExpiry
              ? Math.ceil((new Date(userInfo.insuranceExpiry).getTime() - now) / 86400000)
              : 999;
            if (dlDays > 30 && insDays > 30) return null;
            return (
              <div className="mb-4 p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200">
                <strong>Compliance Expiry Notice:</strong>{" "}
                {dlDays <= 30 &&
                  `Driving License ${dlDays < 0 ? "expired" : `expires in ${dlDays}d`}. `}
                {insDays <= 30 &&
                  `Vehicle Insurance ${insDays < 0 ? "expired" : `expires in ${insDays}d`}. `}
                Please update documents with Hub Admin.
              </div>
            );
          })()}

        {earningsSummary?.overCodLimit && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-rose-300">
                COD Cash-Hold Limit Exceeded
              </p>
              <p className="text-xs text-slate-200 mt-0.5">
                Unsettled COD cash in hand (₹{Number(earningsSummary.codPending || 0).toLocaleString()}) exceeds hub limit (₹
                {Number(earningsSummary.maxCodHoldLimit || 25000).toLocaleString()}). Please deposit cash at the hub counter.
              </p>
            </div>
            <Link
              to="/delivery/earnings"
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
            >
              View Settlements
            </Link>
          </div>
        )}

        {/* Daily Target & Bonus Incentive Progress Bar */}
        {(() => {
          const todayKey = new Date().toISOString().slice(0, 10);
          const dropsToday = orders.filter(
            (o) =>
              o.orderStatus === "Delivered" &&
              o.deliveredAt &&
              new Date(o.deliveredAt).toISOString().slice(0, 10) === todayKey
          ).length;
          const targetDrops = 10;
          const pct = Math.min(100, Math.round((dropsToday / targetDrops) * 100));
          return (
            <div className="mb-6 p-5 rounded-3xl bg-gradient-to-r from-violet-950/60 via-slate-900/70 to-emerald-950/40 border border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-violet-300">
                    Daily Delivery Target &amp; Bonus Progress
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {dropsToday} / {targetDrops} Drops Today ({pct}%)
                    {myRank ? ` • Leaderboard Rank #${myRank.rank} (${myRank.slaOnTimePct ?? 100}% SLA)` : ""}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black">
                  Est. Net Payout: ₹{Number(earningsSummary?.netPayable || 0).toLocaleString()}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-950/80 overflow-hidden border border-white/5">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })()}

        {/* Live Shift Briefing Strip & Counter Handover Card */}
        {briefing && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-white/10">
              <p className="text-[10px] font-bold uppercase text-slate-400">Active Stops</p>
              <p className="text-xl font-black text-white mt-0.5">{briefing.activeStopCount}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-cyan-950/30 border border-cyan-500/25">
              <p className="text-[10px] font-bold uppercase text-cyan-300">Cold-Chain Active</p>
              <p className="text-xl font-black text-cyan-200 mt-0.5">{briefing.coldChainCount}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/25">
              <p className="text-[10px] font-bold uppercase text-rose-300">ICU / Urgent Stops</p>
              <p className="text-xl font-black text-rose-200 mt-0.5">{briefing.urgentClinicalCount}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-violet-950/30 border border-violet-500/25">
              <p className="text-[10px] font-bold uppercase text-violet-300">Sealed Bags</p>
              <p className="text-xl font-black text-violet-200 mt-0.5">{briefing.sealedCount}</p>
            </div>
          </div>
        )}

        {earningsSummary?.shiftHandover && (
          <div className="mb-6 p-4 sm:p-5 rounded-3xl bg-slate-900/70 border border-amber-500/25 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-amber-300 font-black">
                Shift-End Counter Cash Reconciliation
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Delivered Today: <strong>{earningsSummary.shiftHandover.todayDeliveredCount}</strong> &bull;
                Today COD: <strong>₹{Number(earningsSummary.shiftHandover.todayCodCollected || 0).toLocaleString()}</strong> &bull;
                Deposits Verified: <strong>₹{Number(earningsSummary.shiftHandover.todayVerifiedDeposits || 0).toLocaleString()}</strong>
              </p>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-xs font-black text-amber-200">
              Net Handover Due: ₹{Number(earningsSummary.shiftHandover.netHandoverDue || 0).toLocaleString()}
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6 mb-8">
          <StatCard
            title="Total Volume"
            value={orders.length}
            icon={<FaBoxOpen />}
            color="from-blue-600 to-cyan-500"
            onClick={() => {
              setFilter("ALL");
              setCurrentPage(1);
            }}
          />
          <StatCard
            title="Delivered"
            value={delivered.length}
            icon={<FaCheckCircle />}
            color="from-green-600 to-emerald-500"
            onClick={() => {
              setFilter("DELIVERED");
              setCurrentPage(1);
            }}
          />
          <StatCard
            title="Pending"
            value={pending.length}
            icon={<FaClock />}
            color="from-orange-600 to-amber-500"
            onClick={() => {
              setFilter("PENDING");
              setCurrentPage(1);
            }}
          />
          <StatCard
            title="Today's Load"
            value={todayOrders.length}
            icon={<FaTruck />}
            color="from-purple-600 to-violet-500"
            onClick={() => {
              setFilter("TODAY");
              setCurrentPage(1);
            }}
          />
          <StatCard
            title="Total Revenue"
            value={`₹${totalEarnings.toLocaleString()}`}
            icon={<FaRupeeSign />}
            color="from-pink-600 to-rose-500"
          />
        </div>

        {myRank && (
          <div className="mb-8 p-5 rounded-3xl bg-gradient-to-r from-violet-950/60 via-slate-900/80 to-emerald-950/50 border border-violet-500/30 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-violet-300 font-black">
                Hub Leaderboard Rank #{myRank.rank}
              </p>
              <h3 className="text-lg font-black text-white mt-0.5">
                {myRank.badgeTier} • SLA On-Time {myRank.slaOnTimePct}%
              </h3>
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              <span className="px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/10">
                Cold-Chain Clean: <strong className="text-cyan-300">{myRank.coldChainCleanPct}%</strong>
              </span>
              <span className="px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/10">
                Avg Customer Rating: <strong className="text-amber-300">{myRank.avgRating}/5</strong>
              </span>
            </div>
          </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await API.post("/users/shift-checklist", checklist);
              setChecklistSaved(true);
            } catch (err) {
              console.error("Checklist save error:", err);
            }
          }}
          className="mb-8 p-4 rounded-3xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <span className="font-black uppercase tracking-wider text-cyan-300">
            Pre-Shift Kit Readiness:
          </span>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={checklist.thermalBoxReady}
              onChange={(e) => setChecklist({ ...checklist, thermalBoxReady: e.target.checked })}
            />
            Thermal Box
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={checklist.batteryOk}
              onChange={(e) => setChecklist({ ...checklist, batteryOk: e.target.checked })}
            />
            Phone ≥80%
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={checklist.helmetWorn}
              onChange={(e) => setChecklist({ ...checklist, helmetWorn: e.target.checked })}
            />
            Safety Helmet
          </label>
          <input
            type="number"
            min="0"
            placeholder="Ice Packs"
            value={checklist.icePacksCount}
            onChange={(e) => setChecklist({ ...checklist, icePacksCount: e.target.value })}
            className="w-24 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <input
            type="number"
            min="0"
            placeholder="Start Odo km"
            value={checklist.odometerStartKm}
            onChange={(e) => setChecklist({ ...checklist, odometerStartKm: e.target.value })}
            className="w-28 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-white/10 text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase cursor-pointer"
          >
            {checklistSaved ? "Kit Verified ✓" : "Submit Kit Check"}
          </button>
        </form>

        <div className="grid lg:grid-cols-3 gap-6 sm:gap-8 mb-8">
          {/* Analytics Chart */}
          <div className="lg:col-span-2 bg-white/5 backdrop-blur-xl border border-white/10 p-5 sm:p-6 rounded-3xl shadow-2xl">
            <h3 className="text-lg sm:text-xl font-bold mb-6 flex items-center gap-2">
              <span className="w-2 h-8 bg-violet-500 rounded-full inline-block"></span>
              Performance Analytics
            </h3>
            <div className="h-[260px] sm:h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#ffffff10"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1e1e24",
                      border: "none",
                      borderRadius: "12px",
                      color: "#fff",
                    }}
                    itemStyle={{ color: "#a78bfa" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="amount"
                    stroke="#8b5cf6"
                    strokeWidth={4}
                    dot={{
                      r: 6,
                      fill: "#8b5cf6",
                      strokeWidth: 2,
                      stroke: "#fff",
                    }}
                    activeDot={{ r: 8 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Today Earnings */}
          <div className="bg-gradient-to-br from-violet-900/40 to-fuchsia-900/40 backdrop-blur-xl border border-white/10 p-6 sm:p-8 rounded-3xl flex flex-col justify-center items-center text-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white/10 rounded-full flex items-center justify-center mb-4 border border-white/20">
              <FaRupeeSign className="text-3xl sm:text-4xl text-violet-400" />
            </div>
            <p className="text-gray-400 font-medium">Today&apos;s Earnings</p>
            <h3 className="text-4xl sm:text-5xl font-black mt-2">
              ₹{todayEarnings.toLocaleString()}
            </h3>
            <Link
              to="/delivery/orders"
              className="mt-6 sm:mt-8 w-full py-4 bg-white text-black font-bold rounded-2xl hover:bg-violet-400 transition-colors shadow-lg shadow-white/5 uppercase tracking-wider text-sm"
            >
              View All Deliveries
            </Link>
            <Link
              to="/delivery/earnings"
              className="mt-3 w-full py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-2xl border border-white/15 transition-colors uppercase tracking-wider text-xs"
            >
              COD &amp; Earnings Ledger
            </Link>
          </div>
        </div>

        {/* Data Table (Desktop) + Native Card Stack (Mobile) */}
        <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
          <div className="p-5 sm:p-6 border-b border-white/10 flex flex-wrap justify-between items-center gap-3">
            <h3 className="text-lg sm:text-xl font-bold text-white">
              Recent Logistics History
            </h3>
            <span className="bg-violet-500/20 text-violet-300 px-4 py-1 rounded-full text-xs font-bold border border-violet-500/30 uppercase tracking-widest">
              {filter} View
            </span>
          </div>

          {/* Mobile Card List (< md) */}
          <div className="md:hidden divide-y divide-white/5">
            {currentItems.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={FaBoxOpen}
                  title="No orders match this view"
                  description="Switch filters above or pull newly assigned tasks in My Tasks."
                />
              </div>
            ) : (
              currentItems.map((o) => (
                <div key={o._id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-violet-300">
                        {o.orderId}
                      </span>
                      <p className="font-bold text-white text-sm mt-0.5">{o.customerName}</p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(o.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-base font-black text-white">
                        ₹{(o.totalAmount || 0).toLocaleString()}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                          o.orderStatus === "Delivered"
                            ? "bg-green-500/10 text-green-400 border-green-500/20"
                            : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        }`}
                      >
                        {o.orderStatus}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <FaCreditCard className="text-violet-400" />
                      {o.paymentMethod || "ONLINE"}
                    </span>
                    <span className="text-slate-500">{o.city || "Local Hub"}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/5 text-gray-400 uppercase text-[10px] tracking-[0.2em] font-bold">
                  <th className="px-6 py-4">Sr. No</th>
                  <th className="px-6 py-4">Order ID</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Payment</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {currentItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-gray-400 text-sm"
                    >
                      No orders found for this filter.
                    </td>
                  </tr>
                ) : (
                  currentItems.map((o, index) => (
                    <tr
                      key={o._id}
                      className="hover:bg-white/[0.02] transition-colors group"
                    >
                      <td className="px-6 py-5 text-gray-500 font-mono text-sm">
                        {(safePage - 1) * itemsPerPage + index + 1}
                      </td>
                      <td className="px-6 py-5 font-bold text-violet-300">
                        {o.orderId}
                      </td>
                      <td className="px-6 py-5">
                        <p className="font-semibold text-gray-200">
                          {o.customerName}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          {new Date(o.createdAt).toLocaleString()}
                        </p>
                      </td>
                      <td className="px-6 py-5">
                        <span className="flex items-center gap-2 text-xs text-gray-300">
                          <FaCreditCard className="text-violet-500" />
                          {o.paymentMethod || "ONLINE"}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter border ${
                            o.orderStatus === "Delivered"
                              ? "bg-green-500/10 text-green-400 border-green-500/20"
                              : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          }`}
                        >
                          {o.orderStatus === "Delivered" ? (
                            <CheckCircle2 size={12} strokeWidth={3} />
                          ) : (
                            <Clock size={12} strokeWidth={3} />
                          )}
                          {o.orderStatus}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-right font-bold text-lg text-white">
                        ₹{(o.totalAmount || 0).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-5 sm:p-6 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-gray-500 font-medium">
              {filteredOrders.length === 0 ? (
                "Showing 0 entries"
              ) : (
                <>
                  Showing{" "}
                  <span className="text-white">{indexOfFirstItem + 1}</span> to{" "}
                  <span className="text-white">
                    {Math.min(indexOfLastItem, filteredOrders.length)}
                  </span>{" "}
                  of <span className="text-white">{filteredOrders.length}</span>{" "}
                  entries
                </>
              )}
            </p>
            {totalPages > 1 && (
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  className="p-3 rounded-xl border border-white/10 hover:bg-white/5 disabled:opacity-30 transition-all"
                >
                  <FaChevronLeft size={14} />
                </button>
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    type="button"
                    key={i + 1}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-10 h-10 rounded-xl font-bold transition-all ${
                      safePage === i + 1
                        ? "bg-violet-600 text-white shadow-lg shadow-violet-600/30"
                        : "hover:bg-white/5 border border-white/10 text-gray-400"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                  }
                  className="p-3 rounded-xl border border-white/10 hover:bg-white/5 disabled:opacity-30 transition-all"
                >
                  <FaChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
          </>
        )}
      </div>

      {sosOpen && (
        <div
          className="fixed inset-0 z-[260] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSosOpen(false)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              let geo = null;
              if (typeof navigator !== "undefined" && navigator.geolocation) {
                geo = await new Promise((resolve) =>
                  navigator.geolocation.getCurrentPosition(
                    (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
                    () => resolve(null),
                    { timeout: 1500 }
                  )
                );
              }
              try {
                const { data } = await API.post("/incidents", { ...sosForm, geo });
                setMyIncidents((prev) => [data, ...prev]);
                setSosForm({ type: "SOS Emergency", orderId: "", description: "" });
                setSosOpen(false);
                Swal.fire({
                  icon: "success",
                  title: `Alert ${data.incidentCode} Sent`,
                  text: "Dispatch hub has been notified with your field alert.",
                  background: "#0f172a",
                  color: "#fff",
                });
              } catch (err) {
                Swal.fire({
                  icon: "error",
                  title: "Alert Failed",
                  text: err.response?.data?.message || "Could not send SOS alert.",
                  background: "#0f172a",
                  color: "#fff",
                });
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0b1120] border border-rose-500/30 rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-black text-rose-300">Field Emergency / SOS Incident</h3>
            <select
              value={sosForm.type}
              onChange={(e) => setSosForm({ ...sosForm, type: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            >
              {[
                "SOS Emergency",
                "Vehicle Breakdown",
                "Thermal Pack Failure",
                "Road Closure / Weather",
                "Customer Safety",
              ].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Affected Order ID (optional)"
              value={sosForm.orderId}
              onChange={(e) => setSosForm({ ...sosForm, orderId: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <textarea
              rows={3}
              required
              placeholder="Describe issue (location, vehicle fault, cooler box failure)..."
              value={sosForm.description}
              onChange={(e) => setSosForm({ ...sosForm, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSosOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-black uppercase text-white cursor-pointer"
              >
                Send SOS Alert
              </button>
            </div>
          </form>
        </div>
      )}

      {leaveOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setLeaveOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await API.post("/leaves", leaveForm);
                setLeaveOpen(false);
                setLeaveForm({ leaveType: "Casual", fromDate: "", toDate: "", reason: "" });
                const { data } = await API.get("/leaves/my");
                setMyLeaves(Array.isArray(data) ? data : []);
                Swal.fire({
                  icon: "success",
                  title: "Leave Request Submitted",
                  timer: 1400,
                  showConfirmButton: false,
                  background: "#0f172a",
                  color: "#fff",
                });
              } catch (err) {
                Swal.fire({
                  icon: "error",
                  title: "Failed",
                  text: err.response?.data?.message || "Could not submit leave request",
                  background: "#0f172a",
                  color: "#fff",
                });
              }
            }}
            className="w-full max-w-md bg-[#0b1120] border border-amber-500/30 rounded-t-3xl sm:rounded-3xl p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
          >
            <h3 className="text-lg font-black text-amber-300">Request Planned Leave / Week-Off</h3>
            <select
              value={leaveForm.leaveType}
              onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            >
              <option value="Casual">Casual Leave</option>
              <option value="Sick">Sick Leave</option>
              <option value="Emergency">Emergency Leave</option>
              <option value="Week-Off">Scheduled Week-Off</option>
            </select>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">From Date</label>
                <input
                  type="date"
                  required
                  value={leaveForm.fromDate}
                  onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white [color-scheme:dark]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400">To Date</label>
                <input
                  type="date"
                  required
                  value={leaveForm.toDate}
                  onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-xs text-white [color-scheme:dark]"
                />
              </div>
            </div>
            <textarea
              rows={2}
              placeholder="Reason (optional)"
              value={leaveForm.reason}
              onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            {myLeaves.length > 0 && (
              <div className="space-y-1 max-h-28 overflow-y-auto border-t border-white/10 pt-2">
                <p className="text-[10px] uppercase font-bold text-slate-400">Recent Requests</p>
                {myLeaves.slice(0, 3).map((lv) => (
                  <p key={lv._id} className="text-[11px] text-slate-300 flex justify-between">
                    <span>
                      {lv.leaveType} ({new Date(lv.fromDate).toLocaleDateString()})
                    </span>
                    <span className="font-bold text-amber-300">{lv.status}</span>
                  </p>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLeaveOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-black uppercase text-white cursor-pointer"
              >
                Submit Leave
              </button>
            </div>
          </form>
        </div>
      )}

      {fuelOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setFuelOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await API.post("/vehicles/fuel-logs", {
                  ...fuelForm,
                  odometerKm: Number(fuelForm.odometerKm) || 0,
                  amountPaid: Number(fuelForm.amountPaid) || 0,
                });
                setFuelOpen(false);
                setFuelForm({
                  vehiclePlate: userInfo?.vehicleNumber || "",
                  logType: "Fuel Fill",
                  odometerKm: "",
                  amountPaid: "",
                  stationName: "",
                });
                Swal.fire({
                  icon: "success",
                  title: "Fuel / EV Swap Logged",
                  timer: 1300,
                  showConfirmButton: false,
                  background: "#0f172a",
                  color: "#fff",
                });
              } catch (err) {
                Swal.fire({
                  icon: "error",
                  title: "Failed",
                  text: err.response?.data?.message || "Could not log entry",
                  background: "#0f172a",
                  color: "#fff",
                });
              }
            }}
            className="w-full max-w-md bg-[#0b1120] border border-emerald-500/30 rounded-t-3xl sm:rounded-3xl p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
          >
            <h3 className="text-lg font-black text-emerald-300">Log Fuel / EV Battery Swap</h3>
            <input
              type="text"
              required
              placeholder="Vehicle Plate Number (e.g. KA01AB1234)"
              value={fuelForm.vehiclePlate}
              onChange={(e) => setFuelForm({ ...fuelForm, vehiclePlate: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white uppercase"
            />
            <select
              value={fuelForm.logType}
              onChange={(e) => setFuelForm({ ...fuelForm, logType: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            >
              <option value="Fuel Fill">Fuel Fill</option>
              <option value="EV Battery Swap">EV Battery Swap</option>
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="0"
                placeholder="Odometer (km)"
                value={fuelForm.odometerKm}
                onChange={(e) => setFuelForm({ ...fuelForm, odometerKm: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
              />
              <input
                type="number"
                min="0"
                placeholder="Cost (₹)"
                value={fuelForm.amountPaid}
                onChange={(e) => setFuelForm({ ...fuelForm, amountPaid: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
              />
            </div>
            <input
              type="text"
              placeholder="Station / Swap Hub Name (optional)"
              value={fuelForm.stationName}
              onChange={(e) => setFuelForm({ ...fuelForm, stationName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFuelOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-black uppercase text-white cursor-pointer"
              >
                Save Log
              </button>
            </div>
          </form>
        </div>
      )}

      {bagTempOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setBagTempOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const { data } = await API.post("/delivery/bag-temp", bagTempForm);
                setBagTempForm({ tempC: "", orderId: "", note: "" });
                const listRes = await API.get("/delivery/bag-temp");
                setBagTempLogs(Array.isArray(listRes.data) ? listRes.data : []);
                Swal.fire({
                  icon: data.excursion ? "warning" : "success",
                  title: data.excursion ? "Thermal Excursion Alert!" : "Box Temp Logged (Safe)",
                  timer: 1400,
                  showConfirmButton: false,
                  background: "#0f172a",
                  color: "#fff",
                });
              } catch (err) {
                Swal.fire({
                  icon: "error",
                  title: "Failed",
                  text: err.response?.data?.message || "Could not log box temp",
                  background: "#0f172a",
                  color: "#fff",
                });
              }
            }}
            className="w-full max-w-md bg-[#0b1120] border border-sky-500/30 rounded-t-3xl sm:rounded-3xl p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
          >
            <h3 className="text-lg font-black text-sky-300">Carrier Box Cold-Chain Check (2–8°C)</h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="0.1"
                required
                placeholder="Box Temp (°C)"
                value={bagTempForm.tempC}
                onChange={(e) => setBagTempForm({ ...bagTempForm, tempC: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Order ID (optional)"
                value={bagTempForm.orderId}
                onChange={(e) => setBagTempForm({ ...bagTempForm, orderId: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
              />
            </div>
            <input
              type="text"
              placeholder="Ice pack note (optional)"
              value={bagTempForm.note}
              onChange={(e) => setBagTempForm({ ...bagTempForm, note: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
            />
            {bagTempLogs.length > 0 && (
              <div className="space-y-1 max-h-32 overflow-y-auto border-t border-white/10 pt-2">
                <p className="text-[10px] uppercase font-bold text-slate-400">Recent Box Checks</p>
                {bagTempLogs.slice(0, 4).map((t) => (
                  <p key={t._id} className="text-[11px] flex justify-between">
                    <span className="text-slate-300">{new Date(t.createdAt).toLocaleTimeString()}</span>
                    <span className={t.excursion ? "text-rose-400 font-bold" : "text-emerald-300 font-bold"}>
                      {t.tempC}°C {t.excursion ? "(EXCURSION)" : "(SAFE)"}
                    </span>
                  </p>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setBagTempOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-black uppercase text-white cursor-pointer"
              >
                Log Temp
              </button>
            </div>
          </form>
        </div>
      )}

      {queueOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setQueueOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0b1120] border border-white/15 rounded-t-3xl sm:rounded-3xl p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
          >
            <h3 className="text-lg font-black text-white">Offline Sync Queue ({offlineItems.length})</h3>
            {offlineItems.length === 0 ? (
              <p className="text-xs text-slate-400">
                All actions are synced with the HubCenter server.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {offlineItems.map((it) => (
                  <div
                    key={it.id}
                    className="p-3 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-cyan-300">{it.orderId}</p>
                      <p className="text-[11px] text-slate-400">{it.type}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeOfflineAction(it.id)}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-[10px] font-bold"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setQueueOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await flushOfflineQueue(API);
                  Swal.fire({
                    icon: "info",
                    title: `Synced ${res.synced} queued actions`,
                    text: res.remaining > 0 ? `${res.remaining} pending offline.` : "Queue clear!",
                    background: "#0f172a",
                    color: "#fff",
                  });
                }}
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-black uppercase text-white cursor-pointer"
              >
                Sync Now
              </button>
            </div>
          </div>
        </div>
      )}

      {supportOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSupportOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0b1120] border border-fuchsia-500/30 rounded-t-3xl sm:rounded-3xl p-6 space-y-4"
          >
            <h3 className="text-lg font-black text-fuchsia-300">
              {hubSupport.hubName || "HubCenter"} — Rider Emergency Hotline
            </h3>
            <p className="text-xs text-slate-300">
              Quick dispatch desk contacts, cold-chain protocols, and route shortcuts.
            </p>
            <div className="space-y-2">
              {hubSupport.supportPhone ? (
                <a
                  href={`tel:${hubSupport.supportPhone}`}
                  className="block w-full text-center py-3 rounded-xl bg-emerald-600 text-white text-xs font-black uppercase"
                >
                  Call Hub Dispatch ({hubSupport.supportPhone})
                </a>
              ) : (
                <p className="text-xs text-slate-400 bg-slate-950 p-3 rounded-xl">
                  Hub support phone not configured — use SOS Report Alert for urgent help.
                </p>
              )}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <Link
                  to="/delivery/route"
                  onClick={() => setSupportOpen(false)}
                  className="py-2.5 rounded-xl bg-white/5 border border-white/10 text-center font-bold text-indigo-300"
                >
                  Route Runsheet
                </Link>
                <Link
                  to="/delivery/gear"
                  onClick={() => setSupportOpen(false)}
                  className="py-2.5 rounded-xl bg-white/5 border border-white/10 text-center font-bold text-teal-300"
                >
                  My Gear &amp; Lab
                </Link>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSupportOpen(false)}
              className="w-full py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color, onClick }) {
  return (
    <div
      onClick={onClick}
      className="relative group cursor-pointer overflow-hidden p-5 sm:p-6 rounded-3xl border border-white/10 bg-white/5 transition-all duration-500 hover:-translate-y-1.5 hover:border-white/20"
    >
      <div
        className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${color} opacity-10 blur-2xl group-hover:opacity-30 transition-opacity`}
      ></div>
      <div className="relative z-10 flex flex-col gap-3">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br ${color} text-white shadow-lg`}
        >
          {icon}
        </div>
        <div>
          <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">
            {title}
          </p>
          <h3 className="text-2xl sm:text-3xl font-black mt-1 tracking-tight">
            {value}
          </h3>
        </div>
      </div>
    </div>
  );
}

export default DeliveryDashboard;
