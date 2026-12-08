import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  FileCheck2,
  FlaskConical,
  HelpCircle,
  Home,
  LayoutDashboard,
  Lock,
  LogIn,
  MapPin,
  Menu,
  Package,
  Pill,
  Plus,
  Route,
  Search,
  ShieldCheck,
  Smartphone,
  Snowflake,
  Sparkles,
  ThermometerSnowflake,
  Truck,
  Users,
  X,
} from "lucide-react";
import API from "../services/api";
import BrandLogo from "../assets/hubcenter-logo.svg";
import InstallAppButton from "../components/InstallAppButton";

const NAV_LINKS = [
  { label: "About", href: "#about" },
  { label: "Features", href: "#features" },
  { label: "Workflow", href: "#workflow" },
  { label: "Preview", href: "#preview" },
  { label: "FAQ", href: "#faq" },
];

const FEATURE_ITEMS = [
  {
    title: "2–8°C Cold-Chain Telemetry",
    badge: "Fridge & Reefer",
    description:
      "Track refrigerator temperature logs, excursion alerts, calibration certificates, and cold-pack dispatch bags in real time.",
    icon: ThermometerSnowflake,
    accent: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  },
  {
    title: "Pharmacist Rx Vault & Schedule-X",
    badge: "Regulatory",
    description:
      "Verify uploaded prescriptions, record clinical drug interactions, and maintain tamper-evident controlled narcotic registers.",
    icon: FileCheck2,
    accent: "text-violet-400 bg-violet-500/10 border-violet-500/20",
  },
  {
    title: "Smart Dispatch & 7-Day Planner",
    badge: "Operations",
    description:
      "Manage zone-wise surge rules, courier leave schedules, inter-hub stock transfers, and automated threshold alerts.",
    icon: Route,
    accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  },
  {
    title: "Mobile Rider Runsheet & Offline Sync",
    badge: "PWA Field App",
    description:
      "Dedicated mobile-first Delivery Panel with offline queue sync, GPS proximity check-ins, cold-bag bag verification, and shift handover.",
    icon: Smartphone,
    accent: "text-fuchsia-400 bg-fuchsia-500/10 border-fuchsia-500/20",
  },
  {
    title: "OTP Gate, POD & Payment Reconciliation",
    badge: "Finance",
    description:
      "Enforce 6-digit delivery OTPs, Razorpay HMAC-verified payment collection, rider cash caps, and shift-end settlement audits.",
    icon: CreditCard,
    accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  },
  {
    title: "B2B Clinic Formulary & Lab Specimens",
    badge: "Healthcare Network",
    description:
      "Process hospital credit ledgers, diagnostic biological sample pickups, doctor partner approvals, and automated recall quarantines.",
    icon: FlaskConical,
    accent: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Catalog Selection & Order Intake",
    detail:
      "Patients, clinics, or hub coordinators browse live public inventory or submit doorstep delivery requests with cold-chain flags.",
    icon: Package,
  },
  {
    step: "02",
    title: "Pharmacist Rx & Bag Verification",
    detail:
      "Hub pharmacists validate prescriptions inside Rx Vault, check controlled stock ledgers, and assign calibrated gel-pack kits.",
    icon: ShieldCheck,
  },
  {
    step: "03",
    title: "Rider Dispatch & Geo-Checked Route",
    detail:
      "Assigned riders follow optimized runsheets on Android/iOS PWA, capture temperature handoffs, and trigger 6-digit recipient OTPs.",
    icon: Truck,
  },
  {
    step: "04",
    title: "Live Tracking, POD & TPA Settlement",
    detail:
      "Recipients monitor milestone status at /track, while admins reconcile Razorpay/COD ledgers and export GST invoices cleanly.",
    icon: CheckCircle2,
  },
];

const ROLE_BENEFITS = {
  admin: {
    label: "Hub Admins",
    headline: "Complete Visibility Across Inventory, Fleet, Compliance & Finance",
    summary:
      "Operate multi-zone healthcare logistics from one command center with granular audit trails and real-time operational guardrails.",
    bullets: [
      "Unified 7-day dispatch capacity planner, zone surge toggles, and inter-branch stock transfers",
      "Real-time cold-storage temperature excursion alerts, recall batch quarantine, and biomedical disposal logs",
      "Razorpay HMAC settlement tracking, B2B credit ledgers, and GST/TPA tax receipt exports",
      "Staff leave calendar, fleet radar telemetry, SOP acknowledgment tracking, and key-custody registers",
    ],
    ctaLabel: "Open Admin Portal",
    ctaPath: "/login",
  },
  delivery: {
    label: "Delivery Partners",
    headline: "Built Like a Native Mobile App for Zero-Friction Field Execution",
    summary:
      "Designed for thumb-friendly single-hand operation in transit, even inside hospital basements with intermittent mobile coverage.",
    bullets: [
      "Collapsible mobile navigation with instant bottom bar access to Dashboard, Runsheet, Orders, Gear & Settlement",
      "Offline-resilient action queue syncing Proof of Delivery, POD photos, and cold-chain temp checks automatically",
      "Guided 6-digit OTP verification, built-in QR scanner, and cash-cap utilization meter",
      "Pre-shift thermal bag inspection checklists, vehicle calibration reminders, and instant SOS incident reporting",
    ],
    ctaLabel: "Rider Sign In",
    ctaPath: "/login",
  },
  patients: {
    label: "Patients & Clinics",
    headline: "Transparent Medicine Ordering & End-to-End Cold-Chain Trust",
    summary:
      "Give patients and partner clinics confidence with verified real-time availability, transparent cutoff hours, and live shipment visibility.",
    bullets: [
      "Browse real-time hub stock availability, cold-chain flags, and Rx requirements at /catalog",
      "Request prescription medicine or wellness deliveries online in seconds without account friction",
      "Track live rider transit checkpoints, cold-seal compliance, and delivery timelines by Order ID",
      "Self-serve Help Center covering Rx policies, cold-chain integrity, payment safety, and SLA guarantees",
    ],
    ctaLabel: "Browse Medicine Catalog",
    ctaPath: "/catalog",
  },
};

const PREVIEW_TABS = [
  {
    id: "admin",
    title: "Admin Command Center",
    badge: "Desktop & Tablet",
    description:
      "Monitor live order queues, cold-chain compliance, rider settlements, and dispatch bottlenecks from a unified sidebar workspace.",
    highlights: [
      "Live Orders & Auto-Routing",
      "Fridge Excursion Alerts",
      "Razorpay + COD Reconciliation",
    ],
  },
  {
    id: "delivery",
    title: "Delivery Partner Mobile App",
    badge: "Android / iOS PWA",
    description:
      "App-like bottom dock navigation, offline POD sync banner, cash-cap gauge, and swipe-friendly order cards for field couriers.",
    highlights: [
      "Offline Queue Auto-Sync",
      "6-Digit OTP + Geo-POD",
      "One-Tap Navigation & SOS",
    ],
  },
  {
    id: "tracking",
    title: "Public Catalog & Live Tracking",
    badge: "No Login Needed",
    description:
      "Patients and partner clinics inspect real-time SKU stock, submit new delivery requests, and track active courier milestones.",
    highlights: [
      "Live SKU Stock Search",
      "Self-Serve Delivery Intake",
      "Step-by-Step Shipment Status",
    ],
  },
];

const FAQ_ITEMS = [
  {
    question: "How does HubCenter verify temperature-sensitive medicines stay between 2°C and 8°C?",
    answer:
      "Cold-chain SKUs are flagged in inventory and routed through monitored Cold Storage logs. Riders inspect gel-pack thermal bags before departure, log custody temperatures on pickup, and confirm integrity during Proof of Delivery.",
  },
  {
    question: "Do patients or clinics need a staff account to browse stock or track orders?",
    answer:
      "No. Public routes (/catalog, /request-order, /track, and /help) work without staff credentials. Patients can inspect live in-stock items, submit delivery requests, and track active shipments using their Order ID.",
  },
  {
    question: "How does delivery authentication and Cash-on-Delivery safety work?",
    answer:
      "Every handover is gated by a 6-digit recipient OTP or Razorpay payment link verified via server-side HMAC signatures. Rider accounts also enforce active COD cash limits and shift-end settlement reconciliation.",
  },
  {
    question: "Does the Delivery Panel continue working in low-connectivity hospital basements?",
    answer:
      "Yes. HubCenter runs as an installable Progressive Web App (PWA) with an offline sync queue. Status updates captured without network coverage are queued locally and synced once connectivity returns.",
  },
  {
    question: "How are prescription (Rx) and controlled Schedule-X medicines managed?",
    answer:
      "Orders requiring a prescription route through the Pharmacist Rx Vault for approval before rider dispatch, while controlled substances maintain batch-level custody audit entries.",
  },
];

function LandingPage() {
  const navigate = useNavigate();
  const { userInfo } = useSelector((state) => state.auth);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [trackInput, setTrackInput] = useState("");
  const [activeRoleTab, setActiveRoleTab] = useState("admin");
  const [activePreviewTab, setActivePreviewTab] = useState("admin");
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const [hubStats, setHubStats] = useState({
    hubName: "HubCenter Logistics",
    supportPhone: "",
    dailyCutoffHour: null,
    skuCount: null,
    coldChainSkuCount: null,
    loaded: false,
  });

  useEffect(() => {
    let cancelled = false;

    const loadPublicMetrics = async () => {
      try {
        const [invRes, schedRes] = await Promise.allSettled([
          API.get("/inventory/public"),
          API.get("/settings/public-schedule"),
        ]);

        if (cancelled) return;

        const inventory =
          invRes.status === "fulfilled" && Array.isArray(invRes.value?.data)
            ? invRes.value.data
            : [];
        const schedule =
          schedRes.status === "fulfilled" && schedRes.value?.data
            ? schedRes.value.data
            : {};

        setHubStats({
          hubName: schedule.hubName || "HubCenter Logistics",
          supportPhone: schedule.supportPhone || "",
          dailyCutoffHour:
            typeof schedule.dailyCutoffHour === "number"
              ? schedule.dailyCutoffHour
              : null,
          skuCount: inventory.length > 0 ? inventory.length : null,
          coldChainSkuCount:
            inventory.length > 0
              ? inventory.filter((item) => item.requiresColdChain).length
              : null,
          loaded: true,
        });
      } catch {
        if (!cancelled) {
          setHubStats((prev) => ({ ...prev, loaded: true }));
        }
      }
    };

    loadPublicMetrics();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const trimmed = trackInput.trim();
    if (!trimmed) {
      navigate("/track");
      return;
    }
    navigate(`/track/${encodeURIComponent(trimmed)}`);
  };

  const dashboardRoute = userInfo?.role === "admin" ? "/admin" : "/delivery";
  const isAuthenticated = Boolean(userInfo?.token);
  const roleData = ROLE_BENEFITS[activeRoleTab];
  const currentPreview =
    PREVIEW_TABS.find((tab) => tab.id === activePreviewTab) || PREVIEW_TABS[0];

  const formatCutoff = (hour) => {
    if (typeof hour !== "number") return "Scheduled Daily";
    const suffix = hour >= 12 ? "PM" : "AM";
    const hr12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${hr12}:00 ${suffix} Same-Day`;
  };

  return (
    <div
      id="top"
      className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-violet-500/30 selection:text-white overflow-x-clip pb-24 md:pb-0"
    >
      {/* 1. Sticky Responsive App Header */}
      <header className="sticky top-0 z-50 backdrop-blur-2xl bg-[#020617]/85 border-b border-white/[0.08] safe-top">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3 sm:gap-4">
          <Link
            to="/"
            className="flex items-center gap-2.5 sm:gap-3 shrink-0 group focus:outline-none min-h-[44px]"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-[#8b5cf6] via-[#d946ef] to-[#3b82f6] p-[1.5px] shadow-lg shadow-violet-500/20 group-hover:scale-105 transition-transform">
              <div className="w-full h-full rounded-[10px] bg-[#070b18] flex items-center justify-center p-1">
                <img
                  src={BrandLogo}
                  alt="HubCenter Logo"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
            <div className="leading-none">
              <span className="text-lg sm:text-xl font-black tracking-tight text-white italic block">
                HubCenter<span className="text-violet-400">.</span>
              </span>
              <span className="text-[9px] uppercase tracking-[0.22em] text-slate-400 font-bold flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse md:hidden" />
                <span>Medical Cold-Chain Hub</span>
              </span>
            </div>
          </Link>

          {/* Desktop Section Anchors */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-7 text-xs font-bold uppercase tracking-[0.14em] text-slate-300"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-white transition-colors py-1"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/catalog"
              className="text-cyan-300 hover:text-cyan-200 transition-colors"
            >
              Catalog
            </Link>
            <Link
              to="/track"
              className="text-violet-300 hover:text-violet-200 transition-colors"
            >
              Track
            </Link>
          </nav>

          {/* Desktop Action CTAs */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <InstallAppButton variant="navbar" />
            <Link
              to="/request-order"
              className="px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs font-bold text-slate-200 hover:text-white transition-all"
            >
              Request Delivery
            </Link>
            <Link
              to={isAuthenticated ? dashboardRoute : "/login"}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-blue-600 hover:brightness-110 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg shadow-violet-600/25 transition-all"
            >
              <span>{isAuthenticated ? "Open Dashboard" : "Portal Sign In"}</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Mobile App Header Controls */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <a
              href="#hero-tracker"
              aria-label="Jump to Shipment Tracker"
              className="md:hidden inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-[11px] font-bold text-cyan-300 active:scale-95 transition-transform"
            >
              <Search size={14} />
              <span>Track</span>
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/[0.06] border border-white/10 text-slate-200 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile App Slide-Down Navigation Sheet + Backdrop */}
        {mobileMenuOpen && (
          <>
            <button
              type="button"
              aria-label="Dismiss navigation menu"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden fixed inset-0 top-16 bg-black/65 backdrop-blur-sm z-40 cursor-default"
            />
            <div className="lg:hidden relative z-50 border-t border-white/10 bg-[#050a18]/98 backdrop-blur-2xl px-4 py-5 space-y-4 animate-app-in shadow-2xl">
              <div className="grid grid-cols-2 gap-2.5">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center px-3.5 min-h-[44px] rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs font-bold uppercase tracking-wider text-slate-200 hover:text-white active:scale-[0.98] transition-all"
                  >
                    {item.label}
                  </a>
                ))}
                <Link
                  to="/catalog"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center px-3.5 min-h-[44px] rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-xs font-bold uppercase tracking-wider text-cyan-300 active:scale-[0.98] transition-all"
                >
                  Catalog
                </Link>
                <Link
                  to="/track"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center px-3.5 min-h-[44px] rounded-xl bg-violet-500/10 border border-violet-500/25 text-xs font-bold uppercase tracking-wider text-violet-300 active:scale-[0.98] transition-all"
                >
                  Track Order
                </Link>
                <Link
                  to="/help"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center px-3.5 min-h-[44px] rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs font-bold uppercase tracking-wider text-amber-300 active:scale-[0.98] transition-all"
                >
                  Help Center
                </Link>
              </div>
              <div className="flex flex-col gap-2.5 pt-3 border-t border-white/10">
                <InstallAppButton
                  variant="mobile-menu"
                  onAfterClick={() => setMobileMenuOpen(false)}
                />
                <Link
                  to="/request-order"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full min-h-[46px] flex items-center justify-center rounded-xl bg-white/[0.05] border border-white/10 text-xs font-bold uppercase tracking-wider text-white active:scale-[0.98] transition-all"
                >
                  Request Medicine Delivery
                </Link>
                <Link
                  to={isAuthenticated ? dashboardRoute : "/login"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full min-h-[48px] flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-blue-600 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg shadow-violet-600/25 active:scale-[0.98] transition-all"
                >
                  {isAuthenticated ? "Go to Dashboard" : "Portal Sign In"}
                </Link>
              </div>
            </div>
          </>
        )}
      </header>

      <main>
        {/* 2. Hero Section — Premium Aurora Glow + Product Mockup + Quick Track */}
        <section className="relative pt-10 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28 overflow-hidden">
          {/* Ambient Layered Glows & Architectural Grid */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-24 -left-24 w-[380px] sm:w-[580px] h-[380px] sm:h-[580px] rounded-full bg-violet-600/20 blur-[130px]" />
            <div className="absolute top-12 -right-24 w-[320px] sm:w-[520px] h-[320px] sm:h-[520px] rounded-full bg-cyan-500/15 blur-[130px]" />
            <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:28px_28px] opacity-25" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Left Column */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-7">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/25 text-violet-300 text-[11px] font-bold uppercase tracking-[0.18em]">
                <Sparkles size={13} className="text-violet-400 shrink-0" />
                <span>Healthcare Cold-Chain &amp; Dispatch Platform</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.08]">
                Precision Medical Logistics,{" "}
                <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
                  Verified Every Kilometer.
                </span>
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl leading-relaxed">
                HubCenter unifies{" "}
                <strong className="text-white font-semibold">
                  2–8°C pharmacy cold-chain monitoring
                </strong>
                , pharmacist Rx verification, automated courier runsheets, OTP-secured Proof
                of Delivery, and instant Razorpay/COD settlement inside one reliable platform.
              </p>

              {/* Inline Order Quick-Tracker */}
              <form
                id="hero-tracker"
                onSubmit={handleTrackSubmit}
                className="scroll-mt-24 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-[#091124]/90 border border-white/10 shadow-xl max-w-xl backdrop-blur-xl"
              >
                <div className="relative flex-1">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={trackInput}
                    onChange={(e) => setTrackInput(e.target.value)}
                    placeholder="Enter Order ID to track live shipment..."
                    aria-label="Enter Order ID to track live shipment"
                    className="w-full pl-10 pr-3 min-h-[44px] bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 min-h-[44px] rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-[0.98] text-slate-950 font-extrabold text-xs uppercase tracking-wider transition-all cursor-pointer shrink-0"
                >
                  Track Shipment
                </button>
              </form>

              {/* Primary CTA Buttons (App-like thumb layout on mobile) */}
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                <Link
                  to="/catalog"
                  className="inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-blue-600 hover:brightness-110 active:scale-[0.98] text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white shadow-xl shadow-violet-600/25 transition-all"
                >
                  <Pill size={16} />
                  <span>Browse Medicine Catalog</span>
                </Link>
                <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
                  <Link
                    to="/request-order"
                    className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 min-h-[48px] rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 active:scale-[0.98] text-xs sm:text-sm font-bold text-white transition-all"
                  >
                    <span>Request Delivery</span>
                    <ArrowRight size={15} className="hidden sm:inline" />
                  </Link>
                  <Link
                    to={isAuthenticated ? dashboardRoute : "/login"}
                    className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 min-h-[48px] rounded-2xl bg-white/[0.03] sm:bg-transparent border border-white/10 sm:border-transparent text-xs sm:text-sm font-bold text-slate-300 hover:text-white active:scale-[0.98] transition-all"
                  >
                    <Lock size={14} className="text-violet-400 shrink-0" />
                    <span>{isAuthenticated ? "Dashboard" : "Staff Login"}</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Hero Right Column — Stylized Live Platform Preview Card */}
            <div className="lg:col-span-5">
              <div className="relative p-[1.5px] rounded-3xl bg-gradient-to-br from-violet-500/40 via-cyan-500/25 to-white/10 shadow-[0_25px_70px_rgba(0,0,0,0.65)]">
                <div className="rounded-[22px] bg-[#070d1e]/95 backdrop-blur-2xl p-5 sm:p-6 space-y-5 border border-white/[0.06]">
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-xs font-extrabold uppercase tracking-widest text-white">
                        {hubStats.hubName}
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Cold-Chain Active
                    </span>
                  </div>

                  {/* Mock Telemetry Metrics */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06]">
                      <div className="flex items-center gap-2 text-cyan-400 text-[11px] font-bold uppercase tracking-wider mb-1">
                        <Snowflake size={14} />
                        <span>Cold Range</span>
                      </div>
                      <p className="text-xl sm:text-2xl font-black text-white">2°C – 8°C</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Verified Ice-Pack Bags
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06]">
                      <div className="flex items-center gap-2 text-violet-400 text-[11px] font-bold uppercase tracking-wider mb-1">
                        <ShieldCheck size={14} />
                        <span>Handover Gate</span>
                      </div>
                      <p className="text-xl sm:text-2xl font-black text-white">6-Digit OTP</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        HMAC Payment &amp; POD
                      </p>
                    </div>
                  </div>

                  {/* Pipeline Status Preview */}
                  <div className="p-4 rounded-2xl bg-[#0b142c] border border-white/[0.07] space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-200 flex items-center gap-2">
                        <Activity size={14} className="text-emerald-400" />
                        Dispatch Pipeline Architecture
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-400">
                        Offline-Ready PWA
                      </span>
                    </div>
                    <div className="space-y-2">
                      {[
                        { label: "Pharmacist Rx Vault Validation", color: "bg-violet-500", w: "w-full" },
                        { label: "Zone Surge & Courier Assignment", color: "bg-cyan-400", w: "w-5/6" },
                        { label: "Geo-Checked POD & Ledger Audit", color: "bg-emerald-400", w: "w-4/5" },
                      ].map((row) => (
                        <div key={row.label} className="space-y-1">
                          <div className="flex justify-between text-[11px] text-slate-300">
                            <span>{row.label}</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                            <div className={`h-full rounded-full ${row.color} ${row.w}`} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1.5">
                      <Clock size={13} className="text-amber-400" />
                      Cutoff: {formatCutoff(hubStats.dailyCutoffHour)}
                    </span>
                    <Link
                      to="/help"
                      className="text-violet-300 hover:text-white font-bold transition-colors"
                    >
                      Compliance FAQ &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Authentic Platform Capabilities & Live Hub Strip */}
        <section
          aria-label="Verified Platform Metrics"
          className="border-y border-white/[0.07] bg-[#050b1c]/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.05]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Public Catalog SKUs
              </p>
              <p className="text-2xl sm:text-3xl font-black text-white mt-1">
                {hubStats.skuCount !== null ? `${hubStats.skuCount} Active` : "Live Inventory"}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {hubStats.coldChainSkuCount !== null
                  ? `${hubStats.coldChainSkuCount} Cold-Chain Monitored`
                  : "Synced with Hub Stock"}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.05]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Dispatch Cutoff
              </p>
              <p className="text-2xl sm:text-3xl font-black text-cyan-300 mt-1">
                {typeof hubStats.dailyCutoffHour === "number"
                  ? `${hubStats.dailyCutoffHour % 12 || 12}:00 ${hubStats.dailyCutoffHour >= 12 ? "PM" : "AM"}`
                  : "Scheduled"}
              </p>
              <p className="text-xs text-slate-400 mt-1">Same-Day Hub Cutoff Window</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.05]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Thermal Control
              </p>
              <p className="text-2xl sm:text-3xl font-black text-violet-300 mt-1">
                2°C – 8°C
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Excursion Logs &amp; Calibrated Bags
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.05]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Security &amp; Offline Sync
              </p>
              <p className="text-2xl sm:text-3xl font-black text-emerald-300 mt-1">
                OTP + HMAC
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Installable PWA with Offline Queue
              </p>
            </div>
          </div>
        </section>

        {/* 4. About Section */}
        <section id="about" className="py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-cyan-400">
                About HubCenter
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                Engineered Specifically for Regulated Healthcare &amp; Last-Mile Pharmacy Logistics
              </h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                Standard parcel trackers fail when shipments carry insulin pens, lab
                specimens, Schedule-X medicines, or clinic replenishments. HubCenter bridges
                pharmacies, dispatch administrators, field couriers, and patients with
                built-in regulatory compliance instead of ad-hoc spreadsheets.
              </p>
              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                  <Building2 size={20} className="text-violet-400 mb-2" />
                  <h3 className="text-sm font-bold text-white">Clinic &amp; Lab Ready</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Dedicated B2B credit accounts, diagnostic sample pickups, and GST/TPA
                    documentation packs.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                  <Users size={20} className="text-cyan-400 mb-2" />
                  <h3 className="text-sm font-bold text-white">Role-Tailored Workspaces</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Dedicated Admin Command Sidebar, Mobile-First Rider Panel, and Public
                    Self-Serve Tracking.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
              {[
                {
                  title: "Zero Fake Telemetry",
                  text: "Every ledger, calibration certificate, and temperature log binds to persisted backend timestamps and operator identities.",
                },
                {
                  title: "Pharmacist Gatekeeping",
                  text: "Prescription items wait cleanly in Rx Vault before rider dispatch, protecting clinical accuracy.",
                },
                {
                  title: "Resilient Field PWA",
                  text: "Install directly onto Android, iOS, or desktop Chrome with zero app-store approval bottlenecks.",
                },
                {
                  title: "Financial Integrity",
                  text: "Combine daily COD cash-cap alerts with Razorpay HMAC signature verification and automated shift settlements.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="p-5 rounded-2xl bg-[#070e20] border border-white/[0.08] hover:border-violet-500/35 transition-colors"
                >
                  <CheckCircle2 size={18} className="text-emerald-400 mb-3" />
                  <h3 className="text-sm font-extrabold text-white">{card.title}</h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Features Showcase Grid (Horizontal App Snap-Carousel on Mobile) */}
        <section id="features" className="py-14 sm:py-24 bg-[#040917] border-y border-white/[0.06]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12">
              <div className="max-w-2xl space-y-3">
                <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-violet-400">
                  Core Platform Modules
                </span>
                <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                  Everything Needed From Hub Intake to Verified Doorstep POD
                </h2>
                <p className="text-sm sm:text-base text-slate-400">
                  Every card below corresponds to active, production-built workflows running
                  inside HubCenter today.
                </p>
              </div>
              <span className="md:hidden self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-bold text-cyan-300">
                Swipe modules &rarr;
              </span>
            </div>

            <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 -mx-4 px-4 pb-2 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-5">
              {FEATURE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="group min-w-[82vw] sm:min-w-[300px] md:min-w-0 snap-center shrink-0 md:shrink p-6 rounded-3xl bg-[#081023] border border-white/[0.08] hover:border-violet-500/40 hover:-translate-y-1 active:scale-[0.99] transition-all duration-300 shadow-lg shadow-black/30"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${item.accent}`}>
                        <Icon size={20} />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-white/[0.04] text-slate-300 border border-white/[0.07]">
                        {item.badge}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-white mb-2 group-hover:text-violet-200 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. How It Works — 4-Step Workflow (Horizontal App Snap-Cards on Mobile) */}
        <section id="workflow" className="py-14 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12 space-y-3">
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-400">
                How It Works
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                Four Controlled Stages From Request to Reconciliation
              </h2>
            </div>

            <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 -mx-4 px-4 pb-2 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-5">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="relative min-w-[78vw] sm:min-w-[270px] md:min-w-0 snap-center shrink-0 md:shrink p-6 rounded-3xl bg-[#070e20] border border-white/[0.08] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <span className="text-2xl font-black text-violet-400/80 font-mono">
                          {item.step}
                        </span>
                        <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-cyan-300">
                          <Icon size={18} />
                        </div>
                      </div>
                      <h3 className="text-base font-extrabold text-white mb-2">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Role Benefits Tabs + 8. Interactive Product Preview */}
        <section id="preview" className="py-16 sm:py-24 bg-[#040917] border-y border-white/[0.06]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
            {/* Role Benefits Interactive Switcher */}
            <div className="grid lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-5">
                <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-fuchsia-400">
                  Built For Every Stakeholder
                </span>
                <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                  Tailored Benefits Across Ops, Fleet &amp; Patients
                </h2>
                <div
                  className="flex overflow-x-auto no-scrollbar gap-2 pb-1"
                  role="tablist"
                  aria-label="Role Benefits"
                >
                  {Object.entries(ROLE_BENEFITS).map(([key, val]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={activeRoleTab === key}
                      onClick={() => setActiveRoleTab(key)}
                      className={`px-4 min-h-[44px] rounded-xl text-xs font-extrabold uppercase tracking-wider whitespace-nowrap shrink-0 active:scale-[0.97] transition-all cursor-pointer ${
                        activeRoleTab === key
                          ? "bg-violet-600 text-white shadow-lg shadow-violet-600/30"
                          : "bg-white/[0.04] text-slate-300 border border-white/10 hover:text-white"
                      }`}
                    >
                      {val.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-[#081023] border border-white/10 shadow-xl space-y-5">
                <h3 className="text-xl sm:text-2xl font-black text-white">
                  {roleData.headline}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">{roleData.summary}</p>
                <ul className="space-y-3">
                  {roleData.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-3 text-xs sm:text-sm text-slate-200">
                      <CheckCircle2
                        size={17}
                        className="text-emerald-400 shrink-0 mt-0.5"
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2">
                  <Link
                    to={roleData.ctaPath}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/[0.06] hover:bg-violet-600 border border-white/10 hover:border-violet-500 text-xs font-extrabold uppercase tracking-wider text-white transition-all"
                  >
                    <span>{roleData.ctaLabel}</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>

            {/* Interactive Product Preview Switcher */}
            <div className="p-6 sm:p-10 rounded-[2rem] bg-gradient-to-br from-[#0b132b] to-[#060b18] border border-white/10 shadow-2xl space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-cyan-400">
                    Interactive Interface Preview
                  </span>
                  <h3 className="text-xl sm:text-3xl font-black text-white mt-1">
                    Explore HubCenter&apos;s Live Panels
                  </h3>
                </div>
                <div
                  className="flex overflow-x-auto no-scrollbar gap-2 pb-1"
                  role="tablist"
                  aria-label="Interface Previews"
                >
                  {PREVIEW_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activePreviewTab === tab.id}
                      onClick={() => setActivePreviewTab(tab.id)}
                      className={`px-4 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap shrink-0 active:scale-[0.97] transition-all cursor-pointer ${
                        activePreviewTab === tab.id
                          ? "bg-cyan-500 text-slate-950 font-extrabold shadow-md shadow-cyan-500/25"
                          : "bg-white/[0.05] text-slate-300 border border-white/10 hover:text-white"
                      }`}
                    >
                      {tab.title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-[11px] font-bold uppercase tracking-wider text-violet-300">
                    {currentPreview.badge}
                  </span>
                  <h4 className="text-xl sm:text-2xl font-black text-white">
                    {currentPreview.title}
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {currentPreview.description}
                  </p>
                  <div className="space-y-2 pt-1">
                    {currentPreview.highlights.map((hl) => (
                      <div
                        key={hl}
                        className="flex items-center gap-2.5 text-xs font-bold text-slate-200"
                      >
                        <span className="w-2 h-2 rounded-full bg-cyan-400" />
                        <span>{hl}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Stylized UI Frame */}
                <div className="lg:col-span-7 rounded-2xl bg-[#030712] border border-white/10 p-4 sm:p-5 space-y-4 shadow-inner">
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {activePreviewTab === "admin"
                        ? "/admin — Hub Command Sidebar"
                        : activePreviewTab === "delivery"
                        ? "/delivery — Field Partner App"
                        : "/track — Patient Live Tracking"}
                    </span>
                  </div>

                  {activePreviewTab === "admin" && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Left Sidebar Modules
                        </p>
                        <div className="space-y-1.5 text-xs text-slate-300">
                          <div className="px-2.5 py-1.5 rounded-lg bg-violet-500/20 text-white font-bold">
                            Dispatch Overview
                          </div>
                          <div className="px-2.5 py-1 rounded-lg bg-white/[0.02]">
                            Rx Vault &amp; Narcotics
                          </div>
                          <div className="px-2.5 py-1 rounded-lg bg-white/[0.02]">
                            Cold Storage Logs
                          </div>
                        </div>
                      </div>
                      <div className="sm:col-span-2 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">
                            Live Operations Summary
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold">
                            Role Guarded
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="p-2.5 rounded-lg bg-[#081023] border border-white/[0.05]">
                            <p className="text-[10px] text-slate-400">Auto-Routing</p>
                            <p className="text-sm font-black text-cyan-300">Zone Matched</p>
                          </div>
                          <div className="p-2.5 rounded-lg bg-[#081023] border border-white/[0.05]">
                            <p className="text-[10px] text-slate-400">Settlements</p>
                            <p className="text-sm font-black text-violet-300">
                              COD + Razorpay
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activePreviewTab === "delivery" && (
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-white">
                            Rider Field Dock
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                            On Duty
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">
                          Collapsible sidebar on desktop, native-feel mobile drawer + 5-item
                          bottom tab bar for thumb reach in transit.
                        </p>
                        <div className="flex items-center gap-2 text-[11px] font-bold text-cyan-300">
                          <MapPin size={14} />
                          <span>GPS Distance &amp; 6-Digit OTP Verification</span>
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Offline Resilience
                        </p>
                        <div className="p-2.5 rounded-lg bg-[#081023] border border-cyan-500/20 text-xs text-slate-200">
                          Pending status &amp; POD actions queue locally in offline mode and
                          auto-sync when signal restores.
                        </div>
                      </div>
                    </div>
                  )}

                  {activePreviewTab === "tracking" && (
                    <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-white">
                          Public Patient &amp; Clinic Self-Service
                        </span>
                        <span className="text-[11px] font-bold text-cyan-300">
                          /catalog &bull; /request-order &bull; /track
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Patients search real-time inventory availability, filter cold-chain
                        or prescription requirements, submit new doorstep requests, and watch
                        order checkpoints without creating a staff login.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link
                          to="/catalog"
                          className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25"
                        >
                          Open Live Catalog &rarr;
                        </Link>
                        <Link
                          to="/track"
                          className="px-3 py-1.5 rounded-lg bg-violet-500/15 border border-violet-500/30 text-xs font-bold text-violet-300 hover:bg-violet-500/25"
                        >
                          Open Tracker &rarr;
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 9. Working FAQ Accordion Section */}
        <section id="faq" className="py-16 sm:py-24">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10 space-y-3">
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
                Frequently Asked Questions
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                Operational Clarity Before You Dispatch
              </h2>
            </div>

            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={item.question}
                    className="rounded-2xl bg-[#070e20] border border-white/[0.08] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 sm:px-6 sm:py-5 min-h-[56px] text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] active:bg-white/[0.04] transition-colors"
                    >
                      <span className="text-sm sm:text-base font-bold text-white">
                        {item.question}
                      </span>
                      <ChevronDown
                        size={18}
                        className={`text-violet-400 shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 sm:px-6 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-white/[0.06] pt-4">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="text-center mt-8">
              <Link
                to="/help"
                className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300 hover:text-amber-200 transition-colors"
              >
                <HelpCircle size={15} />
                <span>Explore Full Help Center &amp; Cold-Chain SLA Guide &rarr;</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 10. Final Conversion CTA Banner */}
        <section className="pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto p-[1.5px] rounded-[2rem] bg-gradient-to-r from-violet-500/45 via-fuchsia-500/35 to-cyan-500/45 shadow-2xl">
            <div className="rounded-[30px] bg-[#070d1f]/95 p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="max-w-2xl space-y-3">
                <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-cyan-400">
                  Ready to Operate
                </span>
                <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                  Launch Your Next Verified Cold-Chain Delivery Now
                </h2>
                <p className="text-sm sm:text-base text-slate-300">
                  Place a medicine delivery request publicly, inspect live catalog stock, or
                  sign into the HubCenter Admin &amp; Rider workspace.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                <Link
                  to="/request-order"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-blue-600 hover:brightness-110 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white shadow-lg shadow-violet-600/25 transition-all"
                >
                  <span>Request Delivery</span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  to={isAuthenticated ? dashboardRoute : "/login"}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs sm:text-sm font-bold text-white transition-all"
                >
                  <span>{isAuthenticated ? "Open Dashboard" : "Portal Sign In"}</span>
                </Link>
                <InstallAppButton variant="hero" className="sm:!w-auto" />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 11. Footer */}
      <footer className="border-t border-white/[0.08] bg-[#020512] py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="col-span-2 lg:col-span-1 space-y-3">
            <div className="flex items-center gap-2.5">
              <img src={BrandLogo} alt="HubCenter" className="w-8 h-8 object-contain" />
              <span className="text-lg font-black text-white italic">
                HubCenter<span className="text-violet-400">.</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Smart medical logistics, 2–8°C cold-chain governance, and fleet dispatch
              command platform.
            </p>
            {hubStats.supportPhone && (
              <p className="text-xs font-bold text-cyan-300">
                Hub Support: {hubStats.supportPhone}
              </p>
            )}
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
              Public Services
            </p>
            <ul className="space-y-2 text-xs font-semibold text-slate-300">
              <li>
                <Link to="/catalog" className="hover:text-white transition-colors">
                  Medicine Catalog
                </Link>
              </li>
              <li>
                <Link to="/request-order" className="hover:text-white transition-colors">
                  Request Delivery
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-white transition-colors">
                  Track Shipment
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-white transition-colors">
                  Help &amp; Cold-Chain FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
              Platform Sections
            </p>
            <ul className="space-y-2 text-xs font-semibold text-slate-300">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="hover:text-white transition-colors">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 lg:col-span-1 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
              Staff &amp; Operations
            </p>
            <Link
              to={isAuthenticated ? dashboardRoute : "/login"}
              className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-bold text-white transition-colors"
            >
              <span>{isAuthenticated ? "Open Staff Dashboard" : "Admin & Rider Sign In"}</span>
              <ArrowRight size={13} />
            </Link>
            <p className="text-[11px] text-slate-500 pt-2">
              &copy; 2026 HubCenter Private Limited
            </p>
          </div>
        </div>
      </footer>

      {/* 12. Native-Feel Public Mobile Bottom Navigation Bar (md:hidden) */}
      <nav
        aria-label="Landing Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#060b19]/92 backdrop-blur-2xl border-t border-white/10 px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-12px_32px_rgba(2,6,23,0.8)]"
      >
        <div className="grid grid-cols-5 items-center max-w-md mx-auto">
          <a
            href="#top"
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] rounded-xl text-violet-300 active:scale-95 transition-transform"
          >
            <Home size={18} />
            <span className="text-[10px] font-bold">Home</span>
          </a>

          <Link
            to="/catalog"
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] rounded-xl text-slate-400 hover:text-cyan-300 active:scale-95 transition-all"
          >
            <Pill size={18} />
            <span className="text-[10px] font-bold">Catalog</span>
          </Link>

          <Link
            to="/request-order"
            aria-label="Request Delivery"
            className="flex flex-col items-center justify-center -mt-5 active:scale-95 transition-transform"
          >
            <span className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 via-fuchsia-600 to-blue-600 border border-violet-300/35 shadow-[0_8px_24px_rgba(139,92,246,0.5)] flex items-center justify-center text-white">
              <Plus size={20} />
            </span>
            <span className="text-[10px] font-black text-violet-300 mt-1">
              Request
            </span>
          </Link>

          <Link
            to="/track"
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] rounded-xl text-slate-400 hover:text-cyan-300 active:scale-95 transition-all"
          >
            <Search size={18} />
            <span className="text-[10px] font-bold">Track</span>
          </Link>

          <Link
            to={isAuthenticated ? dashboardRoute : "/login"}
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] rounded-xl text-slate-400 hover:text-white active:scale-95 transition-all"
          >
            {isAuthenticated ? <LayoutDashboard size={18} /> : <LogIn size={18} />}
            <span className="text-[10px] font-bold">
              {isAuthenticated ? "Panel" : "Sign In"}
            </span>
          </Link>
        </div>
      </nav>
    </div>
  );
}

export default LandingPage;
