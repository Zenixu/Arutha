"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { Leaderboard, LeaderboardCategory } from "@/lib/types";

/** Kunci cache papan peringkat — satu per kategori. */
export function leaderboardKey(kategori: LeaderboardCategory) {
  return ["leaderboard", kategori] as const;
}

/**
 * Papan peringkat satu kategori.
 *
 * Kategori yang sedang dibuka diambil dari server; kategori lain yang sempat
 * dibuka tetap tersimpan di cache sehingga kembali ke tab itu terasa seketika.
 * Saat berpindah ke kategori yang belum pernah dibuka, daftar lama tetap
 * tampil (sedikit diredupkan) sampai data baru tiba — jadi tidak ada kerangka
 * memuat yang berkedip dan tidak ada bagian yang kosong.
 *
 * `initial` hanya terisi di web (hasil render server).
 */
export function useLeaderboard(kategori: LeaderboardCategory, initial?: Leaderboard | null) {
  return useQuery({
    queryKey: leaderboardKey(kategori),
    queryFn: () => api.leaderboard(kategori),
    initialData: kategori === "level" && initial ? initial : undefined,
    placeholderData: keepPreviousData,
  });
}
