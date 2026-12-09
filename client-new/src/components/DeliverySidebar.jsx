import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../redux/authSlice";
import { useDeliverySidebar } from "../context/deliverySidebarContextValue";
import HubCenterLogo from "../assets/hubcenter-logo.svg";
import InstallAppButton from "./InstallAppButton";
import ProfileModal from "./ProfileModal";
import {
  FiArchive,
  FiBookOpen,
  FiCamera,
  FiChevronLeft,
  FiChevronRight,
  FiDollarSign,
  FiGrid,
  FiLogOut,
  FiMapPin,
  FiSearch,
  FiTrendingUp,
  FiTruck,
  FiX,
} from "react-icons/fi";
import { FaShieldAlt } from "react-icons/fa";

const DELIVERY_GROUPS = [
  {
    title: "Field Operations",
    items: [
      { to: "/delivery", label: "Hub Dashboard", icon: FiGrid },
      { to: "/delivery/route", label: "Route Runsheet", icon: FiMapPin },
      { to: "/delivery/orders", label: "My Tasks", icon: FiTruck },
      { to: "/delivery/scanner", label: "Product Scanner", icon: FiCamera },
    ],
  },
  {
    title: "Gear & Finance",
    items: [
      { to: "/delivery/gear", label: "My Gear & Lab", icon: FiArchive },
      { to: "/delivery/earnings", label: "Earnings & Cash", icon: FiDollarSign },
      { to: "/delivery/performance", label: "My Performance", icon: FiTrendingUp },
    ],
  },
  {
    title: "Protocols & Track",
    items: [
      { to: "/delivery/sop", label: "SOP Handbook", icon: FiBookOpen },
      { to: "/track", label: "Track Order", icon: FiSearch },
    ],
  },
];

function DeliverySidebarContent({
  isCollapsed,
  isMobile,
  onCloseMobile,
  onToggleCollapse,
  onOpenProfile,
}) {
  const { userInfo } = useSelector((state) => state.auth);
  const location = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();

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
          to="/delivery"
          onClick={onCloseMobile}
          className="flex items-center gap-3 min-w-0"
        >
          <div className="w-10 h-10 rounded-2xl overflow-hidden shadow-[0_0_20px_rgba(139,92,246,0.35)] border border-white/15 bg-slate-950 p-0.5 shrink-0">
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
                <span className="bg-gradient-to-r from-amber-400 to-violet-400 bg-clip-text text-transparent text-xs font-bold">
                  FLEET
                </span>
              </h2>
              <p className="flex items-center gap-1 text-[9px] text-slate-400 font-bold uppercase tracking-[0.16em] mt-1">
                <FaShieldAlt className="text-emerald-500 shrink-0" />
                <span className="truncate">Partner Portal</span>
              </p>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            aria-label="Close delivery sidebar"
            onClick={onCloseMobile}
            className="p-2 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
          >
            <FiX size={18} />
          </button>
        ) : (
          !isCollapsed && (
            <button
              type="button"
              aria-label="Collapse delivery sidebar"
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
            aria-label="Expand delivery sidebar"
            title="Expand sidebar"
            onClick={onToggleCollapse}
            className="p-2 rounded-xl bg-slate-900/80 border border-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <FiChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 custom-scrollbar">
        {DELIVERY_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1.5">
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                {group.title}
              </p>
            )}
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
          </div>
        ))}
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
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-violet-600 flex items-center justify-center text-xs font-black text-white shrink-0">
              {userInfo.name.charAt(0).toUpperCase()}
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1 leading-tight">
                <p className="text-xs font-bold text-white truncate">{userInfo.name}</p>
                <p className="text-[10px] text-amber-300 font-bold uppercase tracking-wider truncate">
                  Rider &bull; Profile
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

function DeliverySidebar() {
  const sidebarCtx = useDeliverySidebar();
  const [profileOpen, setProfileOpen] = useState(false);

  const mobileOpen = sidebarCtx?.mobileOpen ?? false;
  const closeMobile = sidebarCtx?.closeMobile ?? (() => {});
  const collapsed = sidebarCtx?.collapsed ?? false;
  const toggleCollapsed = sidebarCtx?.toggleCollapsed ?? (() => {});

  return (
    <>
      {/* Desktop Sticky Left Sidebar */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen shrink-0 transition-all duration-300 z-[90] print:hidden ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <DeliverySidebarContent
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
            <DeliverySidebarContent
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

export default DeliverySidebar;
