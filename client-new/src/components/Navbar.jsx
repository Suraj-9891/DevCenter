import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../redux/authSlice";
import HubCenterLogo from "../assets/hubcenter-logo.svg";
import {
  FiActivity,
  FiGrid,
  FiPackage,
  FiPlusCircle,
  FiUsers,
  FiLock,
  FiLogOut,
  FiMenu,
  FiX,
  FiTruck,
  FiDollarSign,
  FiMapPin,
  FiBox,
  FiBarChart2,
  FiBell,
  FiClipboard,
  FiRotateCcw,
  FiTag,
  FiThermometer,
  FiSettings,
  FiSearch,
  FiRefreshCw,
  FiBriefcase,
  FiAlertOctagon,
  FiArchive,
  FiBookOpen,
  FiCalendar,
  FiCheckSquare,
  FiCpu,
  FiFileText,
  FiKey,
  FiLifeBuoy,
  FiRepeat,
  FiSliders,
  FiStar,
  FiTool,
  FiTrash2,
  FiUserCheck,
  FiRadio,
  FiSun,
  FiMoon,
  FiZap,
  FiCamera,
} from "react-icons/fi";
import { FaShieldAlt } from "react-icons/fa";
import InstallAppButton from "./InstallAppButton";
import ProfileModal from "./ProfileModal";
import CommandPaletteModal from "./CommandPaletteModal";
import NotificationBell from "./NotificationBell";
import BroadcastBanner from "./BroadcastBanner";
import { usePwa } from "../context/pwaContextValue";
import { useAdminSidebar } from "../context/adminSidebarContextValue";
import { useDeliverySidebar } from "../context/deliverySidebarContextValue";

const ADMIN_LINKS = [
  { to: "/admin", label: "Dashboard", icon: FiGrid },
  { to: "/admin/orders", label: "Orders", icon: FiPackage },
  { to: "/admin/create", label: "Create", icon: FiPlusCircle },
  { to: "/admin/planner", label: "Dispatch Planner", icon: FiCalendar },
  { to: "/admin/automation", label: "Auto-Routing", icon: FiCpu },
  { to: "/admin/transfers", label: "Hub Transfers", icon: FiRepeat },
  { to: "/admin/eod", label: "EOD Sign-Off", icon: FiCheckSquare },
  { to: "/admin/lab-samples", label: "Lab Specimens", icon: FiActivity },
  { to: "/admin/stat-relay", label: "STAT Relay", icon: FiZap },
  { to: "/admin/live-map", label: "Live Radar", icon: FiRadio },
  { to: "/admin/incidents", label: "SOS Incidents", icon: FiAlertOctagon },
  { to: "/admin/returns", label: "Returns", icon: FiRotateCcw },
  { to: "/admin/tickets", label: "Support Desk", icon: FiLifeBuoy },
  { to: "/admin/inventory", label: "Inventory", icon: FiBox },
  { to: "/admin/assets", label: "Thermal Assets", icon: FiArchive },
  { to: "/admin/cold-storage", label: "Cold Storage", icon: FiThermometer },
  { to: "/admin/recalls", label: "Batch Recalls", icon: FiAlertOctagon },
  { to: "/admin/disposal", label: "Bio-Disposal", icon: FiTrash2 },
  { to: "/admin/adherence", label: "Adherence Care", icon: FiBell },
  { to: "/admin/suppliers", label: "Suppliers", icon: FiClipboard },
  { to: "/admin/customers", label: "Customers", icon: FiUsers },
  { to: "/admin/feedback", label: "Feedback NPS", icon: FiStar },
  { to: "/admin/zones", label: "Zones", icon: FiMapPin },
  { to: "/admin/coupons", label: "Coupons", icon: FiTag },
  { to: "/admin/subscriptions", label: "Subscriptions", icon: FiRefreshCw },
  { to: "/admin/b2b", label: "B2B Credit", icon: FiBriefcase },
  { to: "/admin/settlements", label: "Settlements", icon: FiDollarSign },
  { to: "/admin/reports", label: "Reports", icon: FiBarChart2 },
  { to: "/admin/users", label: "Fleet", icon: FiTruck },
  { to: "/admin/leaves", label: "Rider Leaves", icon: FiCalendar },
  { to: "/admin/vehicles", label: "Vehicles", icon: FiTool },
  { to: "/admin/rx-vault", label: "Rx Vault", icon: FiFileText },
  { to: "/admin/doctors", label: "Doctor Directory", icon: FiUserCheck },
  { to: "/admin/controlled-log", label: "Controlled Drugs", icon: FiLock },
  { to: "/admin/key-custody", label: "Key Custody", icon: FiKey },
  { to: "/admin/calibrations", label: "Calibrations", icon: FiSliders },
  { to: "/admin/sop", label: "SOP Library", icon: FiBookOpen },
  { to: "/admin/rentals", label: "Medical Rentals", icon: FiActivity },
  { to: "/admin/adr", label: "ADR Desk", icon: FiAlertOctagon },
  { to: "/admin/consults", label: "Tele-Consults", icon: FiAlertOctagon },
  { to: "/admin/credentials", label: "Staff Licenses", icon: FiUserCheck },
  { to: "/admin/cooling-prep", label: "Cooling Prep", icon: FiThermometer },
  { to: "/admin/statements", label: "Tax Statements", icon: FiFileText },
  { to: "/admin/power-log", label: "Power & DG Log", icon: FiZap },
  { to: "/admin/capa", label: "Quality CAPA", icon: FiCheckSquare },
  { to: "/admin/backorders", label: "Backorders", icon: FiArchive },
  { to: "/admin/vendor-bills", label: "Vendor Bills", icon: FiFileText },
  { to: "/admin/zone-sla", label: "Zone SLA", icon: FiMapPin },
  { to: "/admin/shift-audit", label: "Shift Audit", icon: FiCheckSquare },
  { to: "/admin/memberships", label: "Memberships", icon: FiStar },
  { to: "/admin/vault-audits", label: "Vault Audits", icon: FiLock },
  { to: "/admin/rider-adjustments", label: "Rider Adjustments", icon: FiDollarSign },
  { to: "/admin/settings", label: "Settings", icon: FiSettings },
];

const DELIVERY_LINKS = [
  { to: "/delivery", label: "Dashboard", icon: FiGrid },
  { to: "/delivery/route", label: "Route Runsheet", icon: FiMapPin },
  { to: "/delivery/orders", label: "My Orders", icon: FiTruck },
  { to: "/delivery/scanner", label: "Product Scanner", icon: FiCamera },
  { to: "/delivery/gear", label: "My Gear & Lab", icon: FiArchive },
  { to: "/delivery/earnings", label: "Earnings", icon: FiDollarSign },
  { to: "/delivery/performance", label: "Performance", icon: FiBarChart2 },
  { to: "/delivery/sop", label: "SOP Handbook", icon: FiBookOpen },
];

function Navbar({ rightSlot = null }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [isDaylight, setIsDaylight] = useState(
    () => localStorage.getItem("hubcenter_theme") === "light"
  );
  const { userInfo } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = userInfo?.role === "admin";
  const adminSidebar = useAdminSidebar();
  const deliverySidebar = useDeliverySidebar();
  const activeSidebar = isAdmin ? adminSidebar : deliverySidebar;
  const hasAdminSidebar = isAdmin && Boolean(adminSidebar);
  const hasLeftSidebar = Boolean(activeSidebar);
  const links = isAdmin ? ADMIN_LINKS : DELIVERY_LINKS;
  const currentPageItem = links.find((item) => item.to === location.pathname);
  const homePath = isAdmin ? "/admin" : "/delivery";
  const pwa = usePwa();

  useEffect(() => {
    document.documentElement.classList.toggle("theme-daylight", isDaylight);
    localStorage.setItem("hubcenter_theme", isDaylight ? "light" : "dark");
  }, [isDaylight]);

  useEffect(() => {
    if (!hasAdminSidebar) return;
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasAdminSidebar]);

  const handleLogout = () => {
    setMobileOpen(false);
    dispatch(logout());
    navigate("/", { replace: true });
  };

  return (
    <>
    <nav className="sticky top-0 z-[100] backdrop-blur-xl bg-[#020617]/85 border-b border-white/10 print:hidden">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile Drawer Button (when Left Sidebar active) + Brand / Page Title */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          {hasLeftSidebar && (
            <button
              type="button"
              aria-label="Open sidebar menu"
              onClick={activeSidebar.openMobile}
              className="lg:hidden p-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <FiMenu size={20} />
            </button>
          )}

          {hasLeftSidebar ? (
            <>
              <Link to={homePath} className="flex lg:hidden items-center gap-2.5 shrink-0">
                <div className="w-9 h-9 rounded-xl overflow-hidden border border-white/15 bg-slate-950 p-0.5">
                  <img
                    src={HubCenterLogo}
                    alt="HubCenter Logo"
                    className="w-full h-full object-contain rounded-lg"
                  />
                </div>
                <span className="text-sm sm:text-base font-black text-white tracking-tight">
                  HUBCENTER <span className={isAdmin ? "text-violet-400" : "text-amber-400"}>{isAdmin ? "OPS" : "FLEET"}</span>
                </span>
              </Link>
              <div className="hidden lg:flex items-center gap-2.5">
                <span className={`h-2 w-2 rounded-full ${isAdmin ? "bg-violet-500" : "bg-amber-400"}`}></span>
                <span className="text-sm font-black text-white tracking-tight">
                  {currentPageItem?.label || (isAdmin ? "Admin Panel" : "Delivery Hub")}
                </span>
                <span className="text-xs text-slate-500 font-medium hidden xl:inline">
                  / {isAdmin ? "HubCenter Operations" : "Delivery Partner Portal"}
                </span>
              </div>
            </>
          ) : (
            <Link to={homePath} className="flex items-center gap-3 shrink-0 group">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl overflow-hidden shadow-[0_0_20px_rgba(139,92,246,0.35)] border border-white/15 bg-slate-950 p-0.5 transition-transform group-hover:scale-105">
                <img
                  src={HubCenterLogo}
                  alt="HubCenter Logo"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-1.5 leading-none">
                  HUBCENTER
                  <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent font-semibold text-sm sm:text-base">
                    {isAdmin ? "OPS" : "FLEET"}
                  </span>
                </h1>
                <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-[0.18em] mt-1">
                  <FaShieldAlt className="text-emerald-500" />
                  {isAdmin ? "Secure Admin Panel" : "Delivery Partner Portal"}
                </div>
              </div>
            </Link>
          )}
        </div>

        {/* Desktop Nav Links (shown only if not wrapped by Left Sidebar) */}
        {!hasLeftSidebar && (
          <div className="hidden lg:flex items-center gap-1.5 bg-slate-900/70 border border-white/10 p-1.5 rounded-2xl">
            {links.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-1.5 px-2.5 xl:px-3.5 py-2 rounded-xl text-xs font-bold tracking-wide transition-all ${
                    active
                      ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/25"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon size={15} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {pwa && !pwa.isOnline && (
            <span
              title="Offline Mode"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider bg-amber-500/15 border border-amber-500/30 text-amber-300"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
              <span className="hidden sm:inline">Offline</span>
            </span>
          )}

          {hasAdminSidebar && (
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Quick Search"
              className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-xs text-slate-300 cursor-pointer"
            >
              <FiSearch size={14} className="text-violet-400" />
              <span className="hidden sm:inline">Quick Search</span>
              <kbd className="hidden md:inline px-1.5 py-0.5 rounded bg-slate-950 text-[10px] font-mono text-slate-400">
                Ctrl+K
              </kbd>
            </button>
          )}

          <NotificationBell />

          <button
            type="button"
            onClick={() => setIsDaylight((prev) => !prev)}
            title={isDaylight ? "Switch to Dark Mode" : "Switch to Daylight Mode"}
            aria-label="Toggle color theme"
            className="p-2.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-amber-300 cursor-pointer"
          >
            {isDaylight ? <FiMoon size={16} /> : <FiSun size={16} />}
          </button>

          <InstallAppButton variant="navbar" />

          {rightSlot}

          {userInfo?.name && (
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              title="Edit Profile & Password"
              className="hidden md:flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 transition-colors cursor-pointer text-left"
            >
              <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-xs font-black text-white">
                {userInfo.name.charAt(0).toUpperCase()}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-bold text-white max-w-[120px] truncate">
                  {userInfo.name}
                </p>
                <p className="text-[9px] uppercase tracking-widest text-violet-400 font-bold">
                  {userInfo.role} • Profile
                </p>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-rose-300 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 hover:text-white transition-all cursor-pointer"
          >
            <FiLogOut size={15} />
            <span className="hidden xl:inline">Logout</span>
          </button>

          {/* Mobile Hamburger (only when rendered outside Left Sidebar shells) */}
          {!hasLeftSidebar && (
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-200 hover:text-white transition-colors"
            >
              {mobileOpen ? <FiX size={20} /> : <FiMenu size={20} />}
            </button>
          )}
        </div>
      </div>

      {/* Fallback Mobile Dropdown Menu (outside Left Sidebar shells) */}
      {!hasLeftSidebar && mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#020617]/95 backdrop-blur-xl px-4 py-4 space-y-2">
          {userInfo?.name && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setProfileOpen(true);
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 mb-2 rounded-2xl bg-white/[0.03] border border-white/10 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-xs font-black text-white">
                  {userInfo.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-xs font-bold text-white">{userInfo.name}</p>
                  <p className="text-[10px] text-slate-400">{userInfo.email}</p>
                </div>
              </div>
              <span className="text-[9px] px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-300 uppercase font-black tracking-wider">
                Edit Profile
              </span>
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {links.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    active
                      ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white"
                      : "text-slate-300 bg-slate-900/60 border border-white/5 hover:bg-slate-800"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <InstallAppButton
            variant="mobile-menu"
            className="mt-2"
            onAfterClick={() => setMobileOpen(false)}
          />

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 mt-2 rounded-xl text-sm font-bold text-rose-300 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-all"
          >
            <FiLogOut size={16} />
            Logout
          </button>
        </div>
      )}
      {/* Mobile Dropdown Menu end */}
      <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
      {hasAdminSidebar && (
        <CommandPaletteModal isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
      )}
    </nav>
    <BroadcastBanner />
    </>
  );
}

export default Navbar;
