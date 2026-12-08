import React from "react";
import { AdminSidebarProvider } from "../context/AdminSidebarContext";
import Sidebar from "./Sidebar";
import MobileBottomNav from "./MobileBottomNav";

function AdminShell({ children }) {
  return (
    <AdminSidebarProvider>
      <div className="min-h-screen bg-[#020617] flex print:block">
        <Sidebar />
        <div className="flex-1 min-w-0 flex flex-col pb-24 lg:pb-0 animate-app-in">
          {children}
        </div>
        <MobileBottomNav />
      </div>
    </AdminSidebarProvider>
  );
}

export default AdminShell;
