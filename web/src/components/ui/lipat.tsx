"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

type LipatProps = {
  /** Judul baris — selalu terlihat. */
  judul: ReactNode;
  /**
   * Ringkasan satu baris saat tertutup. Isi ini yang membuat baris tetap
   * berguna tanpa dibuka, jadi usahakan menyebut keadaan terkininya.
   */
  ringkas?: ReactNode;
  /** Isi yang muncul setelah dibuka. */
  children: ReactNode;
  /** Ikon kecil di kiri baris. */
  ikon?: ReactNode;
  /** Buka sejak awal — untuk bagian yang memang perlu dibaca lebih dulu. */
  bawaanBuka?: boolean;
  /** Paksa terbuka, mis. saat pencarian sedang aktif. */
  paksaBuka?: boolean;
  /** Keterangan tambahan untuk pembaca layar, bila judulnya kurang jelas. */
  label?: string;
};

/**
 * Baris yang bisa dilipat: judul + ringkasan selalu terlihat, isinya dibuka
 * saat dibutuhkan.
 *
 * Sengaja TIDAK membungkus isinya dengan panel kedua — satu kelompok cukup
 * satu lapisan permukaan. Pemisah antar baris dibuat oleh induknya
 * (`divide-y divide-line`), bukan oleh komponen ini.
 */
export function Lipat({
  judul,
  ringkas,
  children,
  ikon,
  bawaanBuka = false,
  paksaBuka = false,
  label,
}: LipatProps) {
  const [buka, setBuka] = useState(bawaanBuka);
  const tampil = buka || paksaBuka;
  const idIsi = useId();

  return (
    <div>
      <button
        type="button"
        onClick={() => setBuka((v) => !v)}
        aria-expanded={tampil}
        aria-controls={idIsi}
        aria-label={label}
        className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-white/[0.03] sm:px-6"
      >
        {ikon ? (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-arcana/10 text-arcana">
            {ikon}
          </span>
        ) : null}

        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-white">{judul}</span>
          {ringkas ? <span className="mt-0.5 block truncate text-xs text-mist">{ringkas}</span> : null}
        </span>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-mist transition-transform duration-200 ${
            tampil ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>

      {tampil ? (
        <div id={idIsi} className="px-5 pb-5 sm:px-6">
          {children}
        </div>
      ) : null}
    </div>
  );
}
