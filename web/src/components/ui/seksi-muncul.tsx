"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { useKurangGerak } from "@/hooks/use-kurang-gerak";

/**
 * Satu bagian halaman yang muncul halus saat masuk layar.
 *
 * Bentuknya **menggantikan** `<section>`, bukan membungkusnya — jadi tidak ada
 * elemen tambahan yang bisa menggeser tata letak, dan indentasi isinya tidak
 * perlu diubah.
 *
 * Aturan yang dijaga ketat supaya halaman tidak jadi berat:
 *
 * - Hanya `opacity` dan `translateY` — dijalankan compositor, bukan mesin tata
 *   letak, jadi tidak ada perhitungan ulang tiap frame.
 * - `once: true` — animasinya jalan sekali lalu pendengarnya dilepas; tidak ada
 *   animasi yang mengikuti gerakan gulir.
 * - `prefers-reduced-motion` dihormati: bagian langsung tampil utuh.
 *
 * Karena isinya datang dari server component, teksnya tetap dirender server;
 * yang dikirim ke peramban hanya pembungkus animasinya.
 */
export function SeksiMuncul({
  id,
  className,
  children,
  /** Jeda kecil supaya dua bagian berdekatan tidak muncul serentak (detik). */
  jeda = 0,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
  jeda?: number;
}) {
  const kurangGerak = useKurangGerak();

  if (kurangGerak) {
    return (
      <section id={id} className={className}>
        {children}
      </section>
    );
  }

  return (
    <motion.section
      id={id}
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: jeda }}
    >
      {children}
    </motion.section>
  );
}
