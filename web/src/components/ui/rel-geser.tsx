"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Rel geser mendatar dengan penguncian (scroll-snap) bawaan peramban.
 *
 * Sengaja **tidak** memakai pustaka animasi: geserannya ditangani mesin gulir
 * peramban sendiri, jadi tidak ada JavaScript yang berjalan tiap frame — hanya
 * satu pendengar `scroll` ringan untuk memperbarui titik penanda.
 *
 * Kartu berikutnya sengaja terlihat mengintip di tepi kanan supaya jelas bahwa
 * relnya memang bisa digeser, bukan sekadar deretan yang terpotong.
 */
export function RelGeser({
  children,
  /** Nama rel untuk pembaca layar. */
  label,
  className,
}: {
  children: ReactNode;
  label: string;
  className?: string;
}) {
  const isi = Children.toArray(children);
  const jumlah = isi.length;
  const rel = useRef<HTMLUListElement>(null);
  const [posisi, setPosisi] = useState(0);

  /** Petakan posisi gulir 0..1 ke indeks kartu 0..jumlah-1. */
  const ukur = useCallback(() => {
    const el = rel.current;
    if (!el) return;
    const maks = el.scrollWidth - el.clientWidth;
    if (maks <= 1) {
      setPosisi(0);
      return;
    }
    setPosisi(Math.round((el.scrollLeft / maks) * (jumlah - 1)));
  }, [jumlah]);

  useEffect(() => {
    const el = rel.current;
    if (!el) return;
    ukur();
    el.addEventListener("scroll", ukur, { passive: true });
    window.addEventListener("resize", ukur);
    return () => {
      el.removeEventListener("scroll", ukur);
      window.removeEventListener("resize", ukur);
    };
  }, [ukur]);

  const ke = (index: number) => {
    const el = rel.current;
    if (!el) return;
    const sasaran = Math.max(0, Math.min(jumlah - 1, index));
    // Peramban yang menghitung sendiri posisinya — termasuk jarak antarkartu.
    (el.children[sasaran] as HTMLElement | undefined)?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "start",
    });
  };

  if (jumlah === 0) return null;

  const bisaGeser = jumlah > 1;

  return (
    <div className={className}>
      <ul
        ref={rel}
        aria-label={label}
        tabIndex={bisaGeser ? 0 : -1}
        // Bilah gulirnya disembunyikan (dua-duanya: `scrollbar-width` untuk
        // Chrome/Firefox baru, `::-webkit-scrollbar` untuk WebKit lama) supaya
        // deretan kartunya terlihat rapi — penanda geserannya tetap ada di
        // titik-titik dan tombol panah di bawah.
        className={cn(
          // `py-1` memberi ruang untuk kartu yang membesar sedikit saat menjadi
          // kartu yang sedang ditengok — tanpa itu, sisi atasnya terpotong.
          "flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain py-1",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arcana/60",
        )}
      >
        {isi.map((anak, index) => (
          <li
            key={index}
            // Kartu yang sedang ditengok sedikit membesar — penanda "misi ini
            // yang sedang kamu lihat". Hanya `transform`, jadi tidak menggeser
            // kartu lain dan tidak memicu tata letak ulang saat digeser.
            className={cn(
              "flex w-[min(76vw,320px)] shrink-0 snap-start transition-transform duration-200 ease-out",
              "[&>*]:w-full [&>*]:flex-1",
              index === posisi ? "scale-[1.015]" : "scale-100",
            )}
          >
            {anak}
          </li>
        ))}
      </ul>

      {bisaGeser ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {isi.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => ke(index)}
                aria-label={`Ke misi ${index + 1} dari ${jumlah}`}
                aria-current={index === posisi}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  index === posisi ? "w-5 bg-arcana" : "w-1.5 bg-line hover:bg-mist",
                )}
              />
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => ke(posisi - 1)}
              disabled={posisi === 0}
              aria-label="Misi sebelumnya"
              className="grid h-8 w-8 place-items-center rounded-full border border-line text-mist transition enabled:hover:border-arcana/50 enabled:hover:text-white disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => ke(posisi + 1)}
              disabled={posisi >= jumlah - 1}
              aria-label="Misi berikutnya"
              className="grid h-8 w-8 place-items-center rounded-full border border-line text-mist transition enabled:hover:border-arcana/50 enabled:hover:text-white disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
