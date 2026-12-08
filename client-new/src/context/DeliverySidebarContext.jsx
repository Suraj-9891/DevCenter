import React, { useState } from "react";
import { DeliverySidebarContext } from "./deliverySidebarContextValue";

const COLLAPSED_STORAGE_KEY = "hubcenter_delivery_sidebar_collapsed";

export function DeliverySidebarProvider({ children }) {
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
    <DeliverySidebarContext.Provider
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
    </DeliverySidebarContext.Provider>
  );
}
