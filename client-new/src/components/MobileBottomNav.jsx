import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { useAdminSidebar } from "../context/adminSidebarContextValue";
import { useDeliverySidebar } from "../context/deliverySidebarContextValue";
import {
  FiDollarSign,
  FiGrid,
  FiMapPin,
  FiMenu,
  FiPackage,
  FiPlus,
  FiRadio,
  FiTruck,
} from "react-icons/fi";

function MobileBottomNav() {
  const location = useLocation();
  const { userInfo } = useSelector((state) => state.auth);
  const adminSidebar = useAdminSidebar();
  const deliverySidebar = useDeliverySidebar();

  if (!userInfo?.token) return null;

  const isAdmin = userInfo.role === "admin";
  const path = location.pathname;

  if (isAdmin) {
    const adminTabs = [
      { to: "/admin", label: "Home", icon: FiGrid },
      { to: "/admin/orders", label: "Orders", icon: FiPackage },
      { to: "/admin/create", label: "Create", icon: FiPlus, isCenter: true },
      { to: "/admin/live-map", label: "Radar", icon: FiRadio },
    ];

    return (
      <nav
        aria-label="Mobile Admin Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-[140] bg-[#060b19]/92 backdrop-blur-xl border-t border-white/10 px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-12px_30px_rgba(2,6,23,0.7)] print:hidden"
      >
        <div className="grid grid-cols-5 items-center max-w-md mx-auto">
          {adminTabs.map((tab) => {
            const Icon = tab.icon;
            const active = path === tab.to;
            if (tab.isCenter) {
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  aria-label="Create New Order"
                  className="flex flex-col items-center justify-center -mt-5"
                >
                  <span className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 border border-violet-300/30 shadow-[0_8px_24px_rgba(139,92,246,0.45)] flex items-center justify-center text-white active:scale-95 transition-transform">
                    <Icon size={20} />
                  </span>
                  <span className="text-[10px] font-black text-violet-300 mt-1">
                    {tab.label}
                  </span>
                </Link>
              );
            }
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors ${
                  active ? "text-violet-300" : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon size={18} />
                <span className="text-[10px] font-bold">{tab.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => adminSidebar?.openMobile()}
            aria-label="Open Full Menu"
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-slate-400 hover:text-white cursor-pointer"
          >
            <FiMenu size={18} />
            <span className="text-[10px] font-bold">Menu</span>
          </button>
        </div>
      </nav>
    );
  }

  const deliveryTabs = [
    { to: "/delivery", label: "Hub", icon: FiGrid },
    { to: "/delivery/route", label: "Route", icon: FiMapPin },
    { to: "/delivery/orders", label: "Tasks", icon: FiTruck, isCenter: true },
    { to: "/delivery/earnings", label: "Cash", icon: FiDollarSign },
  ];

  return (
    <nav
      aria-label="Mobile Rider Bottom Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-[140] bg-[#060b19]/92 backdrop-blur-xl border-t border-white/10 px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-12px_30px_rgba(2,6,23,0.7)] print:hidden"
    >
      <div className="grid grid-cols-5 items-center max-w-md mx-auto">
        {deliveryTabs.map((tab) => {
          const Icon = tab.icon;
          const active = path === tab.to;
          if (tab.isCenter) {
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-label="My Tasks"
                className="flex flex-col items-center justify-center -mt-5"
              >
                <span className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-violet-600 border border-amber-300/30 shadow-[0_8px_24px_rgba(245,158,11,0.35)] flex items-center justify-center text-white active:scale-95 transition-transform">
                  <Icon size={20} />
                </span>
                <span className="text-[10px] font-black text-amber-300 mt-1">
                  {tab.label}
                </span>
              </Link>
            );
          }
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors ${
                active ? "text-amber-300" : "text-slate-400 hover:text-white"
              }`}
            >
              <Icon size={18} />
              <span className="text-[10px] font-bold">{tab.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => deliverySidebar?.openMobile()}
          aria-label="Open Rider Drawer Menu"
          className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-slate-400 hover:text-white cursor-pointer"
        >
          <FiMenu size={18} />
          <span className="text-[10px] font-bold">Menu</span>
        </button>
      </div>
    </nav>
  );
}

export default MobileBottomNav;
