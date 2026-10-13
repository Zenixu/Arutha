"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { CharacterStats, StatHistoryEntry } from "@/lib/types";

export const statsKey = ["stats"] as const;
export const statsHistoryKey = ["stats-history"] as const;

/** Nilai lima dimensi — data awal dari render server (web). */
export function useStats(initial?: CharacterStats) {
  return useQuery({
    queryKey: statsKey,
    queryFn: api.stats,
    initialData: initial,
  });
}

/** Riwayat perubahan dimensi (untuk grafik). */
export function useStatsHistory(initial: StatHistoryEntry[] = [], enabled = true) {
  return useQuery({
    queryKey: statsHistoryKey,
    queryFn: async () => (await api.statsHistory(60)).history ?? [],
    initialData: initial,
    enabled,
  });
}
