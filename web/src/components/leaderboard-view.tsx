"use client";

import { motion } from "framer-motion";
import { Crown, Flame, Loader2, Trophy } from "lucide-react";
import { useState } from "react";
import { useLeaderboard } from "@/hooks/use-leaderboard";
import {
  LEADERBOARD_CATEGORIES,
  LEADERBOARD_VALUE_LABEL,
  type Leaderboard,
  type LeaderboardCategory,
  type LeaderboardEntry,
} from "@/lib/types";
import { cn, formatNumber, initials } from "@/lib/utils";
import { Memuat } from "./ui/memuat";
import { Term } from "./ui/term";

/** Warna lencana untuk tiga peringkat teratas. */
const MEDAL: Record<number, string> = {
  1: "bg-aurum text-void",
  2: "bg-slate-300 text-void",
  3: "bg-harta text-void",
};

function Avatar({ entry }: { entry: LeaderboardEntry }) {
  if (entry.avatar_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={entry.avatar_url}
        alt=""
        className="h-10 w-10 shrink-0 rounded-full object-cover"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/5 text-xs font-bold text-mist">
      {initials(entry.nama || entry.username)}
    </span>
  );
}

function Baris({
  entry,
  kategori,
  index,
}: {
  entry: LeaderboardEntry;
  kategori: LeaderboardCategory;
  index: number;
}) {
  const juara = entry.peringkat <= 3;
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index, 8) * 0.025 }}
      className={cn(
        "flex items-center gap-3 rounded-xl border px-3 py-2.5",
        entry.saya
          ? "border-aurum/55 bg-aurum/10 shadow-[0_0_0_1px_rgba(242,200,91,0.25)]"
          : juara
            ? "border-arcana/35 bg-arcana/8"
            : "border-line bg-surface2/40",
      )}
    >
      <span
        className={cn(
          "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm font-black",
          MEDAL[entry.peringkat] ?? "bg-white/5 text-mist",
        )}
        aria-label={`Peringkat ${entry.peringkat}`}
      >
        {entry.peringkat === 1 ? <Crown className="h-4 w-4" /> : entry.peringkat}
      </span>

      <Avatar entry={entry} />

      <div className="min-w-0 flex-1">
        {/* `truncate` hanya dipasang pada namanya, bukan pada barisnya —
            kalau barisnya yang dipotong, penanda "KAMU" ikut hilang. */}
        <p className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="truncate">{entry.nama || entry.username}</span>
          {entry.saya ? (
            <span className="shrink-0 rounded-md bg-aurum/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-aurum">
              KAMU
            </span>
          ) : null}
        </p>
        {/* Nama pengguna boleh dipotong, tetapi levelnya selalu terlihat. */}
        <p className="flex items-center gap-1 text-[11px] text-mist">
          <span className="truncate">@{entry.username}</span>
          <span className="shrink-0">
            · <Term name="level" /> {entry.level}
          </span>
        </p>
      </div>

      <span className="hidden items-center gap-1 text-xs font-medium text-harta sm:inline-flex">
        <Flame className="h-3.5 w-3.5" />
        {entry.streak}
      </span>

      <span className="w-16 shrink-0 text-right leading-tight">
        <span className="block text-sm font-bold text-aurum">{formatNumber(entry.nilai)}</span>
        <span className="block text-[10px] font-medium text-mist">
          {LEADERBOARD_VALUE_LABEL[kategori]}
        </span>
      </span>
    </motion.li>
  );
}

/**
 * Papan peringkat peserta.
 *
 * Tab kategori bekerja seperti penyaring di halaman misi: kategori yang sedang
 * dibuka diambil dari server, sedangkan tab yang sudah pernah dibuka tetap
 * tersimpan di cache sehingga kembali ke sana terasa seketika. Saat berpindah
 * ke tab baru, daftar lama tetap tampil (diredupkan) sampai data baru tiba.
 *
 * `initial` hanya terisi di web (hasil render server) — di Android daftar
 * diambil di perangkat.
 */
export function LeaderboardView({ initial }: { initial?: Leaderboard | null }) {
  const [kategori, setKategori] = useState<LeaderboardCategory>("level");
  const { data, isLoading, isPlaceholderData } = useLeaderboard(kategori, initial);

  if (isLoading || !data) return <Memuat label="Menyiapkan papan peringkat…" />;

  const baris = data.baris ?? [];
  const saya = baris.find((b) => b.saya);
  const aktif = LEADERBOARD_CATEGORIES.find((c) => c.value === kategori);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih kategori papan peringkat">
        {LEADERBOARD_CATEGORIES.map((item) => {
          const active = kategori === item.value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setKategori(item.value)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition",
                active
                  ? "border-arcana/60 bg-arcana/15 text-white"
                  : "border-line bg-surface2/50 text-mist hover:text-white",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Ringkasan posisi sendiri — selalu terlihat tanpa perlu menggulir. */}
      <section className="panel panel-glow p-4 sm:p-5" aria-label="Posisimu di papan peringkat">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-aurum text-void">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">
                {data.peringkat_saya > 0
                  ? `Kamu peringkat ${data.peringkat_saya} dari ${data.total_peserta} peserta`
                  : `Kamu belum masuk ${baris.length} besar dari ${data.total_peserta} peserta`}
              </p>
              <p className="text-xs text-mist">
                {aktif?.hint ?? "Papan peringkat"} ·{" "}
                {saya
                  ? `${LEADERBOARD_VALUE_LABEL[kategori]} ${formatNumber(saya.nilai)}`
                  : "selesaikan misi untuk naik"}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-3 py-1.5 text-xs font-medium text-mist">
            {data.total_peserta} peserta
          </span>
        </div>
      </section>

      {baris.length === 0 ? (
        <section className="panel p-6 text-center text-sm text-mist">
          Belum ada peserta yang melewati perkenalan. Ajak temanmu bergabung, lalu papan ini akan
          terisi.
        </section>
      ) : (
        <div className={cn("transition-opacity", isPlaceholderData && "opacity-45")}>
          <div className="mb-2 flex items-center justify-between px-1 text-[11px] font-semibold tracking-wide text-mist uppercase">
            <span>Peserta</span>
            <span className="flex items-center gap-3">
              <span className="hidden sm:inline">
                <Term name="streak" />
              </span>
              <span>{LEADERBOARD_VALUE_LABEL[kategori]}</span>
            </span>
          </div>

          <motion.ol
            key={kategori}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="space-y-2"
          >
            {baris.map((entry, index) => (
              <Baris key={entry.id} entry={entry} kategori={kategori} index={index} />
            ))}
          </motion.ol>

          {isPlaceholderData ? (
            <p className="mt-3 flex items-center justify-center gap-2 text-xs text-mist">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-aurum" />
              Memuat kategori {aktif?.label ?? kategori}…
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
