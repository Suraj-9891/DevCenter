import { createContext, useContext } from "react";

export const PwaContext = createContext(null);

export function usePwa() {
  return useContext(PwaContext);
}
