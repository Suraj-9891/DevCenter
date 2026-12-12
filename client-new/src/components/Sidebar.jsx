import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../redux/authSlice";
import { useAdminSidebar } from "../context/adminSidebarContextValue";
import HubCenterLogo from "../assets/hubcenter-logo.svg";
import InstallAppButton from "./InstallAppButton";
import ProfileModal from "./ProfileModal";
import {
  FiActivity,
  FiAlertOctagon,
  FiArchive,
  FiAward,
  FiBarChart2,
  FiBell,
  FiBookOpen,
  FiBox,
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiClipboard,
  FiClock,
  FiCpu,
  FiDollarSign,
  FiFileText,
  FiGrid,
  FiKey,
  FiLifeBuoy,
  FiLock,
  FiLogOut,
  FiMapPin,
  FiPackage,
  FiPhoneCall,
  FiPlusCircle,
  FiRadio,
  FiRefreshCw,
  FiRepeat,
  FiRotateCcw,
  FiSearch,
  FiSettings,
  FiSliders,
  FiStar,
  FiTag,
  FiThermometer,
  FiTool,
  FiTrash2,
  FiTruck,
  FiUserCheck,
  FiUsers,
  FiX,
  FiZap,
} from "react-icons/fi";
import { FaShieldAlt } from "react-icons/fa";

const ADMIN_GROUPS = [
  {
    title: "Operations",
    items: [
      { to: "/admin", label: "Dashboard", icon: FiGrid },
      { to: "/admin/orders", label: "Orders", icon: FiPackage },
      { to: "/admin/create", label: "Create Order", icon: FiPlusCircle },
      { to: "/admin/planner", label: "Planner", icon: FiCalendar },
      { to: "/admin/automation", label: "Auto-Routing", icon: FiCpu },
      { to: "/admin/transfers", label: "Hub Transfers", icon: FiRepeat },
      { to: "/admin/eod", label: "EOD Sign-Off", icon: FiCheckSquare },
      { to: "/admin/lab-samples", label: "Lab Specimens", icon: FiActivity },
      { to: "/admin/stat-relay", label: "STAT Relay", icon: FiZap },
      { to: "/admin/live-map", label: "Live Radar", icon: FiRadio },
      { to: "/admin/incidents", label: "SOS Incidents", icon: FiAlertOctagon },
      { to: "/admin/returns", label: "Returns", icon: FiRotateCcw },
      { to: "/admin/tickets", label: "Support Desk", icon: FiLifeBuoy },
      { to: "/admin/consults", label: "Tele-Consults", icon: FiPhoneCall },
      { to: "/admin/adr", label: "ADR Desk", icon: FiAlertOctagon },
      { to: "/admin/shift-audit", label: "Shift Audit", icon: FiCheckSquare },
      { to: "/admin/zone-sla", label: "Zone SLA", icon: FiMapPin },
      { to: "/admin/holidays", label: "Holidays & Surge", icon: FiCalendar },
      { to: "/admin/hygiene-audits", label: "Hygiene Audits", icon: FiCheckSquare },
    ],
  },
  {
    title: "Catalog & CRM",
    items: [
      { to: "/admin/inventory", label: "Inventory", icon: FiBox },
      { to: "/admin/backorders", label: "Backorders", icon: FiClock },
      { to: "/admin/rentals", label: "Medical Rentals", icon: FiActivity },
      { to: "/admin/assets", label: "Thermal Assets", icon: FiArchive },
      { to: "/admin/cooling-prep", label: "Cooling Prep", icon: FiThermometer },
      { to: "/admin/packaging-profiles", label: "Box Pack-Out", icon: FiBox },
      { to: "/admin/cold-storage", label: "Cold Storage", icon: FiThermometer },
      { to: "/admin/power-log", label: "Power & DG Log", icon: FiZap },
      { to: "/admin/recalls", label: "Batch Recalls", icon: FiAlertOctagon },
      { to: "/admin/disposal", label: "Bio-Disposal", icon: FiTrash2 },
      { to: "/admin/adherence", label: "Adherence Care", icon: FiBell },
      { to: "/admin/suppliers", label: "Suppliers & POs", icon: FiClipboard },
      { to: "/admin/customers", label: "Customers", icon: FiUsers },
      { to: "/admin/feedback", label: "Feedback NPS", icon: FiStar },
      { to: "/admin/zones", label: "Zones & Fees", icon: FiMapPin },
      { to: "/admin/coupons", label: "Coupons", icon: FiTag },
      { to: "/admin/subscriptions", label: "Subscriptions", icon: FiRefreshCw },
      { to: "/admin/memberships", label: "Care Memberships", icon: FiStar },
    ],
  },
  {
    title: "Finance & Fleet",
    items: [
      { to: "/admin/b2b", label: "B2B Credit", icon: FiBriefcase },
      { to: "/admin/contracts", label: "Rate Contracts", icon: FiBriefcase },
      { to: "/admin/vendor-bills", label: "Vendor Bills", icon: FiFileText },
      { to: "/admin/statements", label: "Tax Statements", icon: FiFileText },
      { to: "/admin/settlements", label: "Settlements", icon: FiDollarSign },
      { to: "/admin/rider-adjustments", label: "Rider Adjustments", icon: FiDollarSign },
      { to: "/admin/pnl", label: "Net P&L Margin", icon: FiBarChart2 },
      { to: "/admin/spoilage-claims", label: "Spoilage Claims", icon: FiAlertOctagon },
      { to: "/admin/reports", label: "Reports", icon: FiBarChart2 },
      { to: "/admin/users", label: "Fleet & Users", icon: FiTruck },
      { to: "/admin/ppe-issue", label: "PPE & Uniforms", icon: FaShieldAlt },
      { to: "/admin/credentials", label: "Staff Licenses", icon: FiAward },
      { to: "/admin/training", label: "SOP Training", icon: FiAward },
      { to: "/admin/leaves", label: "Rider Leaves", icon: FiCalendar },
      { to: "/admin/vehicles", label: "Vehicles", icon: FiTool },
      { to: "/admin/rx-vault", label: "Rx Vault", icon: FiFileText },
      { to: "/admin/interactions", label: "Drug Interactions", icon: FiAlertOctagon },
      { to: "/admin/doctors", label: "Doctor Directory", icon: FiUserCheck },
      { to: "/admin/controlled-log", label: "Controlled Drugs", icon: FiLock },
      { to: "/admin/quotas", label: "Clinic Quotas", icon: FiLock },
      { to: "/admin/key-custody", label: "Key Custody", icon: FiKey },
      { to: "/admin/vault-audits", label: "Vault Audits", icon: FiLock },
      { to: "/admin/calibrations", label: "Calibrations", icon: FiSliders },
      { to: "/admin/capa", label: "Quality CAPA", icon: FiCheckSquare },
      { to: "/admin/sop", label: "SOP Library", icon: FiBookOpen },
      { to: "/admin/settings", label: "Hub Settings", icon: FiSettings },
    ],
  },
];

function SidebarContent({ isCollapsed, isMobile, onCloseMobile, onToggleCollapse, onOpenProfile }) {
  const { userInfo } = useSelector((state) => state.auth);
  const location = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [navQuery, setNavQuery] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const normalizedQuery = navQuery.trim().toLowerCase();
  const filteredGroups = ADMIN_GROUPS.map((group) => ({
    ...group,
    items: normalizedQuery
      ? group.items.filter((item) => item.label.toLowerCase().includes(normalizedQuery))
      : group.items,
  })).filter((group) => group.items.length > 0);

  const toggleGroup = (title) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const handleLogout = () => {
    if (onCloseMobile) onCloseMobile();
    dispatch(logout());
    navigate("/", { replace: true });
  };

  return (
    <div className="h-full flex flex-col bg-[#060b19] border-r border-white/10 text-slate-200 select-none">
      {/* Header */}
      <div
        className={`flex items-center border-b border-white/10 px-4 py-4 ${
          isCollapsed ? "justify-center" : "justify-between"
        }`}
      >
        <Link
          to="/admin"
          onClick={onCloseMobile}
          className="flex items-center gap-3 min-w-0 group"
        >
          <div className="w-10 h-10 rounded-2xl overflow-hidden shadow-[0_0_20px_rgba(139,92,246,0.35)] border border-white/15 bg-slate-950 p-0.5 shrink-0 transition-transform group-hover:scale-105">
            <img
              src={HubCenterLogo}
              alt="HubCenter Logo"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <h2 className="text-base font-black tracking-tight text-white flex items-center gap-1.5 leading-none">
                HUBCENTER
                <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent text-xs font-bold">
                  OPS
                </span>
              </h2>
              <p className="flex items-center gap-1 text-[9px] text-slate-400 font-bold uppercase tracking-[0.16em] mt-1">
                <FaShieldAlt className="text-emerald-500 shrink-0" />
                <span className="truncate">Admin Console</span>
              </p>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={onCloseMobile}
            className="p-2 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
          >
            <FiX size={18} />
          </button>
        ) : (
          !isCollapsed && (
            <button
              type="button"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              onClick={onToggleCollapse}
              className="p-1.5 rounded-xl bg-slate-900/80 border border-white/10 text-slate-400 hover:text-white cursor-pointer"
            >
              <FiChevronLeft size={16} />
            </button>
          )
        )}
      </div>

      {isCollapsed && !isMobile && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            aria-label="Expand sidebar"
            title="Expand sidebar"
            onClick={onToggleCollapse}
            className="p-2 rounded-xl bg-slate-900/80 border border-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <FiChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Quick Search Filter */}
      {!isCollapsed && (
        <div className="px-3 pt-3 pb-1">
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={13} />
            <input
              type="text"
              value={navQuery}
              onChange={(e) => setNavQuery(e.target.value)}
              placeholder="Filter modules..."
              aria-label="Filter admin modules"
              className="w-full pl-8 pr-7 py-2 rounded-xl bg-slate-900/90 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500/60"
            />
            {navQuery && (
              <button
                type="button"
                aria-label="Clear module filter"
                onClick={() => setNavQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <FiX size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4 custom-scrollbar">
        {filteredGroups.length === 0 ? (
          <p className="px-3 py-4 text-xs text-slate-500 text-center">No matching modules</p>
        ) : (
          filteredGroups.map((group) => {
            const groupClosed = !isCollapsed && !normalizedQuery && Boolean(collapsedGroups[group.title]);
            return (
              <div key={group.title} className="space-y-1.5">
                {!isCollapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.title)}
                    className="w-full flex items-center justify-between px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                  >
                    <span>
                      {group.title} ({group.items.length})
                    </span>
                    <FiChevronDown
                      size={12}
                      className={`transition-transform duration-200 ${groupClosed ? "-rotate-90" : "rotate-0"}`}
                    />
                  </button>
                )}
                {!groupClosed && (
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = location.pathname === item.to;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          title={isCollapsed ? item.label : undefined}
                          onClick={onCloseMobile}
                          className={`flex items-center ${
                            isCollapsed ? "justify-center px-2 py-3" : "gap-3 px-3.5 py-2.5"
                          } rounded-2xl text-xs font-bold tracking-wide transition-all ${
                            active
                              ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/25"
                              : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
                          }`}
                        >
                          <Icon size={17} className="shrink-0" />
                          {!isCollapsed && <span className="truncate">{item.label}</span>}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </nav>

      {/* Sidebar Footer */}
      <div className="border-t border-white/10 p-3 space-y-2.5">
        {!isCollapsed && (
          <InstallAppButton
            variant="mobile-menu"
            onAfterClick={onCloseMobile}
          />
        )}

        {userInfo?.name && (
          <button
            type="button"
            title={isCollapsed ? `${userInfo.name} (Profile)` : "Edit Profile & Password"}
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              onOpenProfile();
            }}
            className={`w-full flex items-center ${
              isCollapsed ? "justify-center p-2" : "gap-3 px-3 py-2.5"
            } rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 transition-colors cursor-pointer text-left`}
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-xs font-black text-white shrink-0">
              {userInfo.name.charAt(0).toUpperCase()}
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1 leading-tight">
                <p className="text-xs font-bold text-white truncate">{userInfo.name}</p>
                <p className="text-[10px] text-violet-400 font-bold uppercase tracking-wider truncate">
                  {userInfo.role} &bull; Profile
                </p>
              </div>
            )}
          </button>
        )}

        <button
          type="button"
          title="Logout"
          onClick={handleLogout}
          className={`w-full flex items-center ${
            isCollapsed ? "justify-center p-2.5" : "justify-center gap-2 px-3 py-2.5"
          } rounded-2xl text-xs font-bold text-rose-300 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 hover:text-white transition-all cursor-pointer`}
        >
          <FiLogOut size={15} />
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
}

function Sidebar() {
  const sidebarCtx = useAdminSidebar();
  const [profileOpen, setProfileOpen] = useState(false);

  const mobileOpen = sidebarCtx?.mobileOpen ?? false;
  const closeMobile = sidebarCtx?.closeMobile;
  const collapsed = sidebarCtx?.collapsed ?? false;
  const toggleCollapsed = sidebarCtx?.toggleCollapsed ?? (() => {});

  useEffect(() => {
    if (!mobileOpen) return;
    const onEsc = (e) => {
      if (e.key === "Escape" && closeMobile) closeMobile();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [mobileOpen, closeMobile]);

  return (
    <>
      {/* Desktop Sticky Left Sidebar */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen shrink-0 transition-all duration-300 z-[90] print:hidden ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <SidebarContent
          isCollapsed={collapsed}
          isMobile={false}
          onCloseMobile={undefined}
          onToggleCollapse={toggleCollapsed}
          onOpenProfile={() => setProfileOpen(true)}
        />
      </aside>

      {/* Mobile / Tablet Slide-Over Left Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[200] flex print:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={closeMobile}
          />
          <aside className="relative w-72 max-w-[82vw] h-full z-10 shadow-2xl">
            <SidebarContent
              isCollapsed={false}
              isMobile={true}
              onCloseMobile={closeMobile}
              onToggleCollapse={toggleCollapsed}
              onOpenProfile={() => setProfileOpen(true)}
            />
          </aside>
        </div>
      )}

      <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}

export default Sidebar;
