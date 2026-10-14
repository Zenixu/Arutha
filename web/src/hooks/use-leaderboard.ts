"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { Leaderboard, LeaderboardCategory } from "@/lib/types";

/** Kunci cache papan peringkat — satu per kategori DAN per jumlah baris. */
export function leaderboardKey(kategori: LeaderboardCategory, batas: number) {
  return ["leaderboard", kategori, batas] as const;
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
 * `batas` ikut masuk ke kunci cache karena jumlah baris ikut ditentukan
 * pengguna (10 besar atau 1–100); tanpa itu, berpindah mode akan menampilkan
 * hasil mode sebelumnya.
 *
 * `initial` hanya terisi di web (hasil render server) dan hanya berlaku untuk
 * tampilan bawaan (kategori level, 10 besar).
 */
export function useLeaderboard(
  kategori: LeaderboardCategory,
  batas: number,
  initial?: Leaderboard | null,
) {
  return useQuery({
    queryKey: leaderboardKey(kategori, batas),
    queryFn: () => api.leaderboard(kategori, batas),
    initialData: kategori === "level" && batas === 10 && initial ? initial : undefined,
    placeholderData: keepPreviousData,
  });
}
