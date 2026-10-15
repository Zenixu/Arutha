"use client";

import { motion } from "framer-motion";
import { useKurangGerak } from "@/hooks/use-kurang-gerak";
import { cn } from "@/lib/utils";

/**
 * Bilah nilai yang tumbuh dari kiri saat masuk layar.
 *
 * Memakai `scaleX` (transform), **bukan** lebar (`width`): mengubah lebar
 * memaksa peramban menghitung ulang tata letak tiap frame, sedangkan `scaleX`
 * cukup dijalankan compositor.
 */
export function BilahNaik({
  persen,
  warna,
  className,
}: {
  /** Nilai akhir 0–100. */
  persen: number;
  /** Warna batang (hex dari palet dimensi). */
  warna: string;
  className?: string;
}) {
  const kurangGerak = useKurangGerak();
  const dasar = cn("block h-full origin-left rounded-full", className);

  // Tanpa animasi: batang langsung berada di panjang akhirnya.
  if (kurangGerak) {
    return (
      <span
        className={dasar}
        style={{ backgroundColor: warna, transform: `scaleX(${persen / 100})` }}
      />
    );
  }

  return (
    <motion.span
      className={dasar}
      style={{ backgroundColor: warna }}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: persen / 100 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
    />
  );
}
