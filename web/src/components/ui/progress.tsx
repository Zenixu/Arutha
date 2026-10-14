"use client";

import { cn } from "@/lib/utils";

/**
 * Bilah kemajuan (kemajuan XP, kemajuan laporan harian misi berkala).
 *
 * Lebarnya diatur lewat gaya sebaris dan dianimasikan oleh CSS — bukan
 * `framer-motion`. Dua sebabnya: nilainya sudah benar sejak gambar pertama,
 * dan saat tab tidak terlihat (permintaan gambar ulang dihentikan peramban)
 * bilahnya tidak tertinggal di titik awal. Animasinya tetap ada: ketika
 * nilainya berubah — misalnya setelah laporan harian terkirim — bilahnya
 * memanjang dengan halus.
 */
export function Progress({
  value,
  className,
  barClassName,
  label,
}: {
  /** Nilai 0–100. */
  value: number;
  className?: string;
  barClassName?: string;
  label?: string;
}) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(safe)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("relative h-2.5 w-full overflow-hidden rounded-full bg-void2", className)}
    >
      <div
        style={{ width: `${safe}%` }}
        className={cn(
          "relative h-full rounded-full bg-arcana transition-[width] duration-500 ease-out",
          barClassName,
        )}
      />
    </div>
  );
}
