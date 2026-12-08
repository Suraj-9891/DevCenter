import { createContext, useContext } from "react";

export const AdminSidebarContext = createContext(null);

export function useAdminSidebar() {
  return useContext(AdminSidebarContext);
}
