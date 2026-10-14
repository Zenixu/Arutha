"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { Codex, TarotHariIni } from "@/lib/types";

export const tarotKey = ["tarot", "hari-ini"] as const;
export const codexKey = ["codex"] as const;

/** Kartu tarot hari ini. `initial` hanya terisi di web (hasil render server). */
export function useTarotHariIni(initial?: TarotHariIni | null) {
  return useQuery({
    queryKey: tarotKey,
    queryFn: api.tarotHariIni,
    initialData: initial ?? undefined,
    // Kartu berganti mengikuti tanggal, jadi cukup dianggap segar sehari.
    staleTime: 1000 * 60 * 60,
  });
}

/**
 * Buka kartu tarot hari ini.
 *
 * Hasil undiannya langsung menggantikan data di cache, jadi kartunya tidak
 * berkedip kembali ke keadaan tertutup dan tidak ada permintaan ulang.
 */
export function useBukaTarot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.bukaTarot,
    onSuccess: (hasil) => qc.setQueryData(tarotKey, hasil),
  });
}

/** Ensiklopedia dunia Arutha. Isinya jarang berubah, jadi tahan lama di cache. */
export function useCodex(initial?: Codex | null) {
  return useQuery({
    queryKey: codexKey,
    queryFn: api.codex,
    initialData: initial ?? undefined,
    staleTime: 1000 * 60 * 60,
  });
}
