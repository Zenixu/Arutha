"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Potongan kecil yang dipakai berulang di konsol admin.
 *
 * Aturan tampilan yang dipegang seluruh berkas di folder ini:
 *
 *   * SATU lapisan permukaan per kelompok. Kelompok dibungkus `Kotak` sekali;
 *     di dalamnya pemisah dibuat garis rambut (`divide-y divide-line`), bukan
 *     kotak-kotak bersarang. Kartu di dalam kartu membuat admin kehilangan
 *     batas kelompok.
 *
 *   * Angka selalu `tabular-nums` supaya kolom angka tidak bergoyang saat
 *     nilainya berubah — penting di tabel yang dibaca cepat.
 *
 *   * Aksen violet hanya untuk tindakan. Keadaan (aktif/menunggu/ditolak)
 *     memakai warna dimensi atau `mist`, bukan violet, supaya mata tidak
 *     mengira semuanya bisa diklik.
 */

/** Satu kelompok: label kecil huruf besar, keterangan opsional, lalu isinya. */
export function Kelompok({
  judul,
  keterangan,
  aksi,
  children,
  className,
}: {
  judul: string;
  keterangan?: ReactNode;
  aksi?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("anim-rise", className)}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-[11px] font-semibold tracking-[0.14em] text-mist uppercase">{judul}</h2>
        {aksi ? <div className="text-xs text-mist">{aksi}</div> : null}
      </header>
      {keterangan ? (
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-mist">{keterangan}</p>
      ) : null}
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

/** Satu-satunya lapisan permukaan di dalam konsol admin. */
export function Kotak({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("panel overflow-hidden", className)}>{children}</div>;
}

/** Satu baris di dalam `Kotak`. Pemisah antar baris dibuat induknya. */
export function Baris({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("px-4 py-3.5 sm:px-5", className)}>
      {children}
    </div>
  );
}

/** Lencana keadaan. Kecil dan datar — bukan tombol. */
export function Lencana({
  children,
  tone = "mist",
  title,
}: {
  children: ReactNode;
  tone?: "mist" | "arcana" | "karma" | "bahaya" | "streak" | "ilmu";
  title?: string;
}) {
  const TONE: Record<string, string> = {
    mist: "border-line text-mist",
    arcana: "border-arcana/40 bg-arcana/10 text-arcana",
    karma: "border-karma/40 bg-karma/10 text-karma",
    bahaya: "border-bahaya/40 bg-bahaya/10 text-bahaya",
    streak: "border-streak/40 bg-streak/10 text-streak",
    ilmu: "border-ilmu/40 bg-ilmu/10 text-ilmu",
  };
  return (
    <span
      title={title}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] leading-4 font-semibold",
        TONE[tone],
      )}
    >
      {children}
    </span>
  );
}

/**
 * Angka utama satu metrik.
 *
 * Angka dan labelnya ditulis berdampingan, bukan bertumpuk: mata membaca
 * "Total pengguna 11" sebagai satu keterangan, bukan dua baris terpisah.
 */
export function Angka({
  label,
  nilai,
  satuan,
  keterangan,
  bar,
  barClass = "bg-arcana",
  besar = false,
  className,
}: {
  label: string;
  nilai: string;
  satuan?: string;
  keterangan?: ReactNode;
  bar?: { nilai: number; dari: number };
  barClass?: string;
  /** Metrik utama satu kelompok: angkanya lebih besar supaya ada titik masuk. */
  besar?: boolean;
  className?: string;
}) {
  const persen = bar && bar.dari > 0 ? Math.min(100, Math.round((bar.nilai / bar.dari) * 100)) : 0;

  return (
    <div className={cn("px-4 py-4 sm:px-5", className)}>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <p className="text-xs text-mist">{label}</p>
        <p
          className={cn(
            "leading-none font-bold text-white tabular-nums",
            besar ? "text-4xl sm:text-[2.75rem]" : "text-2xl sm:text-3xl",
          )}
        >
          {nilai}
        </p>
        {satuan ? <p className="text-xs text-mist">{satuan}</p> : null}
      </div>

      {bar ? (
        <div className="mt-2.5">
          {/* Ujung datar, tinggi 4px: bilah ini alat baca, bukan hiasan. */}
          <div className="h-1 w-full bg-void2">
            <div className={cn("h-full", barClass)} style={{ width: `${persen}%` }} />
          </div>
          <p className="mt-1.5 text-[11px] text-mist tabular-nums">
            {persen}%{keterangan ? <> · {keterangan}</> : null}
          </p>
        </div>
      ) : keterangan ? (
        <p className="mt-1.5 text-[11px] text-mist">{keterangan}</p>
      ) : null}
    </div>
  );
}

/** Keterangan "tidak ada isinya" — satu baris tenang, bukan kotak kosong. */
export function Kosong({ children }: { children: ReactNode }) {
  return <p className="px-4 py-6 text-center text-xs text-mist sm:px-5">{children}</p>;
}

/** Tanggal ringkas untuk daftar: "14 Okt 2026". */
export function tanggal(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

/** Tanggal + jam, untuk jejak tindakan yang perlu urutan waktu. */
export function tanggalJam(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Label manusia untuk nama aksi di jejak admin. */
export const NAMA_AKSI: Record<string, string> = {
  beri_xp: "Memberi XP",
  beri_bakat: "Memberi bakat",
  kirim_surat: "Mengirim surat",
  reset_progres: "Mengatur ulang progres",
  hapus_akun: "Menghapus akun",
  buat_misi: "Membuat misi",
  ubah_misi: "Menyunting misi",
  hapus_misi: "Menghapus misi",
  putus_pengajuan: "Memutus pengajuan",
};
