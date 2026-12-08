import React, { useState } from "react";
import { AdminSidebarContext } from "./adminSidebarContextValue";

const COLLAPSED_STORAGE_KEY = "hubcenter_admin_sidebar_collapsed";

export function AdminSidebarProvider({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSED_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <AdminSidebarContext.Provider
      value={{
        mobileOpen,
        setMobileOpen,
        openMobile: () => setMobileOpen(true),
        closeMobile: () => setMobileOpen(false),
        collapsed,
        toggleCollapsed,
      }}
    >
      {children}
    </AdminSidebarContext.Provider>
  );
}
