"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { meKey } from "@/hooks/use-me";
import { api } from "@/lib/api-client";
import { LogoArutha } from "./logo-arutha";
import { MeProvider } from "./me-provider";

/** Layar siap-siap saat aplikasi Android memuat data pengguna.
 *  Bukan kerangka (skeleton) — hanya animasi singkat yang menenangkan. */
function Menyiapkan() {
  return (
    <div className="aurora grid min-h-dvh place-items-center px-6">
      <div className="flex flex-col items-center gap-5">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 18 }}
          className="relative grid place-items-center"
        >
          {/* Cincinnya bulat, bukan kotak: lambangnya tegak, jadi cincin kotak
              akan tampak seperti bingkai yang tidak sebidang dengannya. */}
          <motion.span
            aria-hidden
            className="absolute h-28 w-28 rounded-full border border-arcana/40"
            animate={{ opacity: [0.15, 0.7, 0.15], scale: [1, 1.06, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
          <LogoArutha className="relative h-24" alt="Arutha" />
        </motion.div>

        <div className="text-center">
          <p className="text-sm font-semibold tracking-wide text-white">ARUTHA</p>
          <p className="mt-1 text-xs text-mist">Menyiapkan perjalananmu…</p>
        </div>

        <span className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-arcana"
              animate={{ opacity: [0.25, 1, 0.25], y: [0, -4, 0] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

/**
 * Gerbang halaman untuk aplikasi Android.
 *
 * Di web, halaman dilindungi oleh proksi Next + cookie httpOnly. Di Android
 * tidak ada server yang menjalankan proksi itu, sehingga pemeriksaan sesi
 * dilakukan di perangkat: ambil `/me`; bila gagal (token tidak ada/kedaluwarsa),
 * pengguna diarahkan ke halaman masuk.
 */
export function NativeGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data, isError } = useQuery({
    queryKey: meKey,
    queryFn: api.me,
    retry: false,
    staleTime: 0,
  });

  useEffect(() => {
    if (isError) router.replace("/login");
  }, [isError, router]);

  if (!data) return <Menyiapkan />;

  return <MeProvider me={data}>{children}</MeProvider>;
}

/**
 * Untuk halaman perkenalan di Android: bila pengguna sudah punya sesi,
 * langsung antar ke dalam aplikasi.
 */
export function ArahkanKeDashboard() {
  const router = useRouter();
  const { isSuccess } = useQuery({
    queryKey: meKey,
    queryFn: api.me,
    retry: false,
    staleTime: 0,
  });

  useEffect(() => {
    if (isSuccess) router.replace("/dashboard");
  }, [isSuccess, router]);

  return null;
}
