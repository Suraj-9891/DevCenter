import { createContext, useContext } from "react";

export const DeliverySidebarContext = createContext(null);

export function useDeliverySidebar() {
  return useContext(DeliverySidebarContext);
}
