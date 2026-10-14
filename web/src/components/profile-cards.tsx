"use client";

import {
  CalendarDays,
  Flame,
  History,
  Sparkles,
  Star,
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
        {hint ? <p className="mt-0.5 text-[11px] text-mist/70">{hint}</p> : null}
      </div>
    </div>
  );
}

/**
 * Kartu utama karakter.
 *
 * Semua yang paling sering dilihat dikumpulkan di satu kartu — identitas, level
 * beserta kemajuannya, dan rentetan hari — supaya halaman ini terbaca sebagai
 * satu profil, bukan tumpukan kotak yang terpisah-pisah.
 */
export function KartuKarakter() {
  const { data: me } = useMe();
  if (!me) return null;

  const { into, needed, percent } = levelProgress(me.xp);
  const nama = me.name?.trim() || me.username;
  const inisial = nama.charAt(0).toUpperCase();

  return (
    <section className="panel panel-glow anim-rise overflow-hidden">
      <div className="relative flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-aurum text-2xl font-black text-void">
          {inisial}
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xl font-bold text-white">{nama}</p>
          <p className="truncate text-sm text-mist">@{me.username}</p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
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
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-harta/40 bg-harta/10 px-3 py-2 text-sm font-bold text-harta">
            <Flame className="h-4 w-4" />
            {me.streak}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-aurum/40 bg-aurum/10 px-3 py-2 text-sm font-bold text-aurum">
            <Sparkles className="h-4 w-4" />
            {formatNumber(me.xp)}
          </span>
        </div>
      </div>

      <div className="border-t border-line px-5 py-4 sm:px-6">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-mist">
          <span>
            <Term name="level" /> {me.level} → {me.level + 1}
          </span>
          <span className="font-semibold text-white">
            {formatNumber(into)}/{formatNumber(needed)} XP
          </span>
        </div>
        <Progress value={percent} label="Kemajuan menuju level berikutnya" />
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
      <KartuAngka
        icon={<Star className="h-5 w-5" />}
        label="Level"
        value={`Level ${me.level}`}
        hint={`${formatNumber(me.xp)} XP terkumpul`}
        tone="text-aurum"
      />
      <KartuAngka
        icon={<Flame className="h-5 w-5" />}
        label="Rentetan hari"
        value={`${me.streak} hari`}
        hint="Sehari bolong tidak menghapusnya"
        tone="text-harta"
      />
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
