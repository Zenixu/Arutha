"use client";

import { useEffect, useLayoutEffect, useState } from "react";

// Di server `useLayoutEffect` diganti `useEffect` agar tidak memicu peringatan.
const useEfekIsomorf = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Apakah pengguna meminta gerakan seminimal mungkin
 * (`prefers-reduced-motion: reduce`).
 *
 * Nilainya selalu `false` pada render pertama — baik di server maupun saat
 * hidrasi di klien — lalu dibetulkan di efek sebelum cat pertama. Ini penting:
 * `useReducedMotion` bawaan framer-motion membaca media query **saat render**,
 * sehingga pada perangkat yang menyalakan "kurangi gerakan" HTML hasil server
 * dan render klien berbeda dan React mengeluh soal hidrasi. Karena nilainya
 * dipakai untuk memilih antara elemen beranimasi dan elemen biasa, perbedaan
 * itu bukan sekadar warna yang meleset.
 */
export function useKurangGerak() {
  const [kurangGerak, setKurangGerak] = useState(false);

  useEfekIsomorf(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const terapkan = () => setKurangGerak(mq.matches);
    terapkan();
    mq.addEventListener("change", terapkan);
    return () => mq.removeEventListener("change", terapkan);
  }, []);

  return kurangGerak;
}
