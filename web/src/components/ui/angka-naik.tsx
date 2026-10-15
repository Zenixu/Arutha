"use client";

import { animate, useInView } from "framer-motion";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useKurangGerak } from "@/hooks/use-kurang-gerak";
import { cn } from "@/lib/utils";

// Angka ditulis ke simpul teks sebelum cat pertama supaya angka akhir tidak
// sempat berkedip. Di server `useLayoutEffect` diganti `useEffect` agar tidak
// memicu peringatan hidrasi.
const useEfekIsomorf = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Angka yang menghitung naik saat masuk layar — satu kali saja.
 *
 * Nilainya ditulis **langsung ke simpul teks** lewat `animate()` dari
 * framer-motion, bukan lewat state React: kalau memakai state, React akan
 * merender ulang ±60 kali per detik untuk satu angka. Dengan cara ini tidak ada
 * satu pun render ulang — yang berubah hanya isi teksnya.
 *
 * Teks akhir tetap ada di HTML hasil server, jadi angkanya tetap terbaca
 * walaupun JavaScript belum jalan.
 */
export function AngkaNaik({
  ke,
  /** Lama hitungan dalam detik. */
  durasi = 1.1,
  /** Jumlah angka di belakang koma. */
  desimal = 0,
  /** Teks tetap di depan angka, misal `"Level "`. */
  awalan = "",
  /** Teks tetap di belakang angka, misal `"/100"`. */
  akhiran = "",
  /** Cara menulis angkanya; bawaannya `toFixed(desimal)`. */
  format,
  className,
}: {
  ke: number;
  durasi?: number;
  desimal?: number;
  awalan?: string;
  akhiran?: string;
  /** Fungsi penulis angka — misal pemisah ribuan. */
  format?: (nilai: number) => string;
  className?: string;
}) {
  const simpul = useRef<HTMLSpanElement>(null);
  const terlihat = useInView(simpul, { once: true, amount: 0.5 });
  const kurangGerak = useKurangGerak();

  const teks = (nilai: number) =>
    `${awalan}${format ? format(nilai) : nilai.toFixed(desimal)}${akhiran}`;

  useEfekIsomorf(() => {
    const el = simpul.current;
    if (!el) return;

    if (kurangGerak) {
      el.textContent = teks(ke);
      return;
    }
    if (!terlihat) {
      el.textContent = teks(0);
      return;
    }

    const kendali = animate(0, ke, {
      duration: durasi,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (nilai) => {
        el.textContent = teks(nilai);
      },
    });
    return () => kendali.stop();
  }, [terlihat, ke, durasi, desimal, awalan, akhiran, format, kurangGerak]);

  return (
    <span ref={simpul} className={cn("tabular-nums", className)}>
      {teks(ke)}
    </span>
  );
}
