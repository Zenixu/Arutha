"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/components/toast";
import { api, ApiError } from "@/lib/api-client";
import type { AiStatus, ChatTurn, CompanionMode } from "@/lib/types";

export const aiStatusKey = ["ai-status"] as const;

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

/** Keadaan mesin AI (penyedia aktif, cache, batas waktu). */
export function useAiStatus(initial?: AiStatus | null) {
  return useQuery({
    queryKey: aiStatusKey,
    queryFn: () => api.aiStatus(),
    initialData: initial ?? undefined,
    staleTime: 30_000,
  });
}

/** Kirim satu pesan ke The Arbiter / Soul Guard. */
export function useChat() {
  const push = useToast((s) => s.push);

  return useMutation({
    mutationFn: (body: { mode: CompanionMode; message: string; history: ChatTurn[] }) =>
      api.chat(body),
    onError: (error) => {
      push({
        kind: "error",
        title: "Pendamping tidak menjawab",
        desc: errorMessage(error, "Periksa koneksi lalu coba lagi."),
      });
    },
  });
}

/** Cek kondisi emosi — AI memberi refleksi + saran kecil. */
export function useMentalCheck() {
  const push = useToast((s) => s.push);

  return useMutation({
    mutationFn: (body: { mood: string; note: string }) => api.mentalCheck(body),
    onError: (error) => {
      push({
        kind: "error",
        title: "Gagal memeriksa kondisi",
        desc: errorMessage(error, "Coba lagi sebentar lagi."),
      });
    },
  });
}
