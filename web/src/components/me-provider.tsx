"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Me } from "@/lib/types";

const MeContext = createContext<Me | null>(null);

/** Menyediakan data pengguna hasil render server (SSR) ke komponen klien. */
export function MeProvider({ me, children }: { me: Me; children: ReactNode }) {
  return <MeContext.Provider value={me}>{children}</MeContext.Provider>;
}

export function useInitialMe(): Me {
  const me = useContext(MeContext);
  if (!me) throw new Error("MeProvider tidak tersedia pada komponen ini.");
  return me;
}
