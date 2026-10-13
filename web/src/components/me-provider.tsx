"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Me } from "@/lib/types";

const MeContext = createContext<Me | null>(null);

/**
 * Menyediakan data pengguna ke komponen klien.
 * Di web, nilainya berasal dari render server (SSR) — halaman langsung penuh
 * tanpa layar kosong. Di Android, nilainya diisi setelah pengambilan di
 * perangkat (lihat `NativeGate`).
 */
export function MeProvider({ me, children }: { me: Me | null; children: ReactNode }) {
  return <MeContext.Provider value={me}>{children}</MeContext.Provider>;
}

/** Data pengguna hasil render server; `null` bila belum tersedia. */
export function useInitialMe(): Me | null {
  return useContext(MeContext);
}
