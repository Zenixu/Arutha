"use client";

import {
  CalendarDays,
  Flame,
  History,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import type { ReactNode } from "react";
import { useMe } from "@/hooks/use-me";
import { useStats, useStatsHistory } from "@/hooks/use-stats";
import { gayaArketipe } from "@/lib/archetype-style";
import { DIMENSION_LABEL, DIMENSIONS, type StatHistoryEntry } from "@/lib/types";
import { cn, formatDate, formatNumber, levelProgress } from "@/lib/utils";
import { DIMENSION_HEX } from "./dimension-radar";
import { Progress } from "./ui/progress";
import { Term } from "./ui/term";

/** Kartu kecil berisi satu angka — dipakai di deretan ringkasan karakter. */
function KartuAngka({
  icon,
  label,
  value,
  hint,
  tone = "text-arcana",
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: string;
}) {
  return (
    <div className="panel anim-rise flex items-start gap-3 p-4">
      <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5", tone)}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-mist">{label}</p>
        <p className="mt-0.5 truncate text-lg font-bold text-white">{value}</p>
        {hint ? <p className="mt-0.5 text-[11px] text-mist">{hint}</p> : null}
      </div>
    </div>
  );
}

/**
 * Kartu utama karakter.
 *
 * Disusun bertingkat supaya tetap rapi di layar ponsel selebar 360 px: baris
 * pertama hanya berisi avatar dan nama — tidak ada elemen lain yang berebut
 * lebar, sehingga nama panjang tetap terbaca utuh. Baris kedua memuat label
 * rasi bintang dan arketipe, baris ketiga kemajuan level.
 */
export function KartuKarakter() {
  const { data: me } = useMe();
  if (!me) return null;

  const { into, needed, percent } = levelProgress(me.xp);
  const nama = me.name?.trim() || me.username;
  const inisial = nama.charAt(0).toUpperCase();

  return (
    <section className="panel panel-glow anim-rise overflow-hidden">
      <div className="flex items-center gap-3.5 p-4 sm:gap-4 sm:p-6">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-aurum text-xl font-black text-void sm:h-16 sm:w-16 sm:text-2xl">
          {inisial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-snug font-bold text-balance text-white sm:text-xl">{nama}</p>
          <p className="truncate text-xs text-mist sm:text-sm">@{me.username}</p>
        </div>
      </div>

      {me.zodiac || me.archetype ? (
        <div className="flex flex-wrap items-center gap-2 px-4 pb-4 sm:px-6 sm:pb-5">
          {me.zodiac ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white">
              <span aria-hidden>{me.zodiac.icon}</span>
              {me.zodiac.name}
            </span>
          ) : null}
          {me.archetype ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                gayaArketipe(me.archetype).garis,
                gayaArketipe(me.archetype).latar,
                gayaArketipe(me.archetype).teks,
              )}
            >
              {me.archetype.title}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="border-t border-line px-4 py-3.5 sm:px-6 sm:py-4">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <span className="text-xs text-mist">
            <Term name="level" /> {me.level} → {me.level + 1}
          </span>
          <span className="text-xs font-semibold text-white">
            {formatNumber(into)}/{formatNumber(needed)} XP
          </span>
        </div>
        <Progress value={percent} label="Kemajuan menuju level berikutnya" />
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-mist">
          <span className="inline-flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5 text-harta" aria-hidden />
            <span className="font-semibold text-white">{me.streak}</span> hari berturut-turut
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-aurum" aria-hidden />
            <span className="font-semibold text-white">{formatNumber(me.xp)}</span> XP terkumpul
          </span>
        </div>
      </div>
    </section>
  );
}

/** Deretan kartu angka ringkas tentang karakter. */
export function KartuAngkaKarakter({ initialHistory = [] }: { initialHistory?: StatHistoryEntry[] }) {
  const { data: me } = useMe();
  const { data: stats } = useStats();
  const { data: history } = useStatsHistory(initialHistory);

  if (!me) return null;

  const catatan = history ?? initialHistory;
  const nilai = stats ? DIMENSIONS.map((d) => stats[d]) : [];
  const rata = nilai.length > 0 ? Math.round(nilai.reduce((a, b) => a + b, 0) / nilai.length) : null;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {/* Level, XP, dan rentetan hari tidak diulang di sini: ketiganya sudah
          ada di kartu identitas di atas, lengkap dengan bilah kemajuannya. */}
      <KartuAngka
        icon={<Target className="h-5 w-5" />}
        label="Rata-rata dimensi"
        value={rata === null ? "—" : `${rata}/100`}
        hint="Dari lima dimensi"
        tone="text-ilmu"
      />
      <KartuAngka
        icon={<CalendarDays className="h-5 w-5" />}
        label="Tanggal lahir"
        value={me.birth_date || "—"}
        hint="Dasar rasi bintangmu"
        tone="text-arcana"
      />
      <KartuAngka
        icon={<History className="h-5 w-5" />}
        label="Perubahan tercatat"
        value={`${catatan.length} titik`}
        hint="Catatan naik-turun dimensi"
        tone="text-karma"
      />
      <KartuAngka
        icon={<TrendingUp className="h-5 w-5" />}
        label="Terakhir berubah"
        value={catatan.length > 0 ? formatDate(catatan[0].created_at) : "—"}
        hint="Perubahan dimensi terbaru"
        tone="text-jiwa"
      />
    </div>
  );
}

/**
 * Catatan perkembangan dimensi: daftar perubahan terakhir, bukan hanya
 * jumlahnya — jadi pengguna bisa melihat apa yang naik dan apa yang turun.
 */
export function CatatanPerkembangan({ initialHistory = [] }: { initialHistory?: StatHistoryEntry[] }) {
  const { data: history } = useStatsHistory(initialHistory);
  const catatan = (history ?? initialHistory).slice(0, 8);

  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <History className="h-4 w-4 text-arcana" />
        Catatan perkembangan
      </h2>
      <p className="mt-1 text-xs text-mist">
        Setiap kali sebuah dimensi berubah — karena misi selesai atau misi harian terlewat —
        perubahannya dicatat di sini.
      </p>

      {catatan.length === 0 ? (
        <p className="mt-4 text-sm text-mist">Belum ada perubahan tercatat.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {catatan.map((entri) => (
            <li
              key={entri.id}
              className="flex items-center gap-3 rounded-xl border border-line bg-void2/50 px-3.5 py-2.5"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: DIMENSION_HEX[entri.dimension] }}
                aria-hidden
              />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">
                {DIMENSION_LABEL[entri.dimension]}
              </span>
              <span className="text-sm font-bold text-white">{entri.value}</span>
              <span className="w-24 shrink-0 text-right text-[11px] text-mist">
                {formatDate(entri.created_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
