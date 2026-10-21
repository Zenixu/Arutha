"use client";

import { useEffect, useState } from "react";

/**
 * `true` bila lebar layar di bawah `ambang` (default 768 px = ponsel).
 *
 * Dipakai untuk memindahkan navigasi ke bilah bawah di ponsel — sama seperti
 * di aplikasi Android. Dibaca di `useEffect`, bukan saat render, karena
 * peramban tidak punya `window` saat halaman disusun di server; nilai awalnya
 * `false` supaya hasil susunan server dan peramban sama (tidak ada lompatan).
 */
export function useLayarKecil(ambang = 768) {
  const [kecil, setKecil] = useState(false);

  useEffect(() => {
    const ukur = () => setKecil(window.innerWidth < ambang);
    ukur();
    window.addEventListener("resize", ukur);
    return () => window.removeEventListener("resize", ukur);
  }, [ambang]);

  return kecil;
}
