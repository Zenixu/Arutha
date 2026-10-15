"use client";

import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/components/toast";
import { api, ApiError } from "@/lib/api-client";
import type { ChatTurn, CompanionMode } from "@/lib/types";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

/** Kirim satu pesan ke The Arbiter / Soul Guard. */
export function useChat() {
  // Tanpa toast di sini. Kegagalan obrolan ditampilkan DI DALAM percakapan
  // (lihat `companion-chat.tsx`), lengkap dengan tombol coba lagi. Toast hanya
  // lewat sekilas, sementara pengguna butuh tahu bahwa pesannya belum terkirim
  // dan bisa dikirim ulang tanpa mengetik lagi.
  return useMutation({
    mutationFn: (body: { mode: CompanionMode; message: string; history: ChatTurn[] }) =>
      api.chat(body),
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
