import React from "react";
import { DeliverySidebarProvider } from "../context/DeliverySidebarContext";
import DeliverySidebar from "./DeliverySidebar";
import MobileBottomNav from "./MobileBottomNav";

function DeliveryShell({ children }) {
  return (
    <DeliverySidebarProvider>
      <div className="min-h-screen bg-[#020617] flex print:block">
        <DeliverySidebar />
        <div className="flex-1 min-w-0 flex flex-col pb-24 lg:pb-0 animate-app-in">
          {children}
        </div>
        <MobileBottomNav />
      </div>
    </DeliverySidebarProvider>
  );
}

export default DeliveryShell;
