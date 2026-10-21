"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Flame,
  History,
  Layers,
  Sparkles,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useMe } from "@/hooks/use-me";
import { useStats, useStatsHistory } from "@/hooks/use-stats";
import { api } from "@/lib/api-client";
import { gayaArketipe } from "@/lib/archetype-style";
import {
  DIMENSION_LABEL,
  DIMENSIONS,
  type CharacterStats,
  type Dimension,
  type StatHistoryEntry,
  type TalentState,
} from "@/lib/types";
import { cn, formatDate, formatNumber, levelProgress } from "@/lib/utils";
import { DimensionRadar, DIMENSION_HEX } from "./dimension-radar";
import { TombolUbahProfil } from "./profil-ubah";
import { StatTrendChart } from "./stat-trend-chart";
import { AngkaNaik } from "../ui/angka-naik";
import { BilahNaik } from "../ui/bilah-naik";
import { Memuat } from "../ui/memuat";
import { Progress } from "../ui/progress";
import { Term } from "../ui/term";

/** Nama tingkat kelangkaan bakat */
const NAMA_LANGKA: Record<string, { label: string; badge: string }> = {
  common: { label: "Umum", badge: "bg-surface2 text-mist border-line" },
  uncommon: { label: "Agak langka", badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  rare: { label: "Langka", badge: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
  epic: { label: "Epik", badge: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
  legendary: { label: "Legendaris", badge: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
};

/** Tanggal kelompok riwayat, mis. "15 Okt 2026". */
const TANGGAL_KELOMPOK = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function kunciHari(iso: string) {
  const tanggal = new Date(iso);
  if (Number.isNaN(tanggal.getTime())) return "tanpa-tanggal";
  return `${tanggal.getFullYear()}-${tanggal.getMonth()}-${tanggal.getDate()}`;
}

function labelHari(iso: string) {
  const tanggal = new Date(iso);
  if (Number.isNaN(tanggal.getTime())) return "Tanpa tanggal";

  const sekarang = new Date();
  const selisihHari = Math.round(
    (new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate()).getTime() -
      new Date(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate()).getTime()) /
      86_400_000,
  );
  if (selisihHari === 0) return "Hari ini";
  if (selisihHari === 1) return "Kemarin";
  return TANGGAL_KELOMPOK.format(tanggal);
}

function FotoKarakter({ url, nama, inisial }: { url?: string; nama: string; inisial: string }) {
  const [foto, setFoto] = useState<string | null>(null);

  useEffect(() => {
    if (!url?.startsWith("/uploads/")) return;
    let aktif = true;
    let blob: string | null = null;
    void api.ambilGambar(url).then((hasil) => {
      if (aktif) {
        blob = hasil;
        setFoto(hasil);
      } else URL.revokeObjectURL(hasil);
    }).catch(() => {});
    return () => {
      aktif = false;
      if (blob) URL.revokeObjectURL(blob);
    };
  }, [url]);

  const sumber = foto ?? (url && !url.startsWith("/uploads/") ? url : null);
  return sumber ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={sumber} alt={`Foto profil ${nama}`} className="h-full w-full object-cover" onError={() => setFoto(null)} />
  ) : (
    <>{inisial}</>
  );
}

interface BarisRiwayat extends StatHistoryEntry {
  selisih: number | null;
}

function hitungSelisih(history: StatHistoryEntry[]): BarisRiwayat[] {
  const urutLama = [...history].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const terakhir = new Map<Dimension, number>();
  const selisih = new Map<string, number | null>();

  for (const entri of urutLama) {
    const sebelumnya = terakhir.get(entri.dimension);
    selisih.set(entri.id, sebelumnya === undefined ? null : entri.value - sebelumnya);
    terakhir.set(entri.dimension, entri.value);
  }

  return history.map((entri) => ({ ...entri, selisih: selisih.get(entri.id) ?? null }));
}

interface KelompokRiwayat {
  kunci: string;
  label: string;
  baris: BarisRiwayat[];
}

function kelompokkanPerHari(catatan: BarisRiwayat[]): KelompokRiwayat[] {
  const kelompok = new Map<string, KelompokRiwayat>();

  for (const entri of catatan) {
    const kunci = kunciHari(entri.created_at);
    const ada = kelompok.get(kunci);
    if (ada) {
      ada.baris.push(entri);
    } else {
      kelompok.set(kunci, { kunci, label: labelHari(entri.created_at), baris: [entri] });
    }
  }

  return [...kelompok.values()];
}

const KOLOM_RIWAYAT = "grid grid-cols-[minmax(0,1fr)_3rem_2.5rem] items-center gap-x-3";

export interface ProfileViewProps {
  initialStats?: CharacterStats;
  initialHistory?: StatHistoryEntry[];
  initialTalents?: TalentState | null;
}

export function ProfileView({ initialStats, initialHistory = [], initialTalents }: ProfileViewProps) {
  const { data: me } = useMe();
  const { data: stats } = useStats(initialStats);
  const { data: history = [] } = useStatsHistory(initialHistory, true);
  const [tabAktif, setTabAktif] = useState<"status" | "riwayat">("status");
  const [tampilSemuaRiwayat, setTampilSemuaRiwayat] = useState(false);

  const { data: talentData } = useQuery({
    queryKey: ["talents"],
    queryFn: () => api.talents(),
    initialData: initialTalents ?? undefined,
    staleTime: 30_000,
  });

  if (!me) return null;

  const { into, needed, percent } = levelProgress(me.xp);
  const nama = me.name?.trim() || me.username;
  const inisial = nama.charAt(0).toUpperCase();
  const bio = me.bio?.trim();
  const { zodiac, archetype } = me;
  const gaya = archetype ? gayaArketipe(archetype) : null;

  const catatan = history.length > 0 ? history : initialHistory;
  const nilaiStats = stats ? DIMENSIONS.map((dimension) => stats[dimension]) : [];
  const rataRata =
    nilaiStats.length > 0
      ? Math.round(nilaiStats.reduce((jumlah, angka) => jumlah + angka, 0) / nilaiStats.length)
      : null;

  const terkuat = stats
    ? DIMENSIONS.reduce((best, d) => (stats[d] > stats[best] ? d : best))
    : null;

  const riwayatDihitung = hitungSelisih(catatan);
  const riwayatTerlihat = tampilSemuaRiwayat ? riwayatDihitung : riwayatDihitung.slice(0, 8);
  const kelompokRiwayat = kelompokkanPerHari(riwayatTerlihat);

  const dimilikiBakat = talentData?.dimiliki ?? [];
  const jatahBakat = talentData?.jatah;
  const kartuBakat = talentData?.kartu ?? [];
  const adaUndianBakat = (jatahBakat?.sisa ?? 0) > 0 || kartuBakat.length > 0;

  return (
    <div className="space-y-5">
      {/* 1. HERO CHARACTER CARD */}
      <section
        className="panel anim-rise relative overflow-hidden rounded-2xl border border-line/80 bg-surface/90 p-4 shadow-xl backdrop-blur-md sm:rounded-3xl sm:p-6"
        data-tour="karakter-identitas"
      >
        {/* Ambient Glow */}
        <div
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-arcana/15 blur-3xl"
          aria-hidden
        />

        {/* Row 1: Avatar + Name & Username + Edit Button */}
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Avatar with Level Badge */}
            <div className="relative shrink-0">
              <div className="grid h-14 w-14 place-items-center overflow-hidden rounded-2xl bg-aurum text-xl font-black text-void shadow-lg ring-2 ring-aurum/40 sm:h-18 sm:w-18 sm:text-2xl">
                <FotoKarakter url={me.avatar_url} nama={nama} inisial={inisial} />
              </div>
              <span className="absolute -right-1 -bottom-1 rounded-full bg-gradient-to-r from-aurum to-amber-500 px-1.5 py-0.2 text-[9px] font-black text-void shadow-md ring-2 ring-void sm:text-[10px]">
                Lv.{me.level}
              </span>
            </div>

            {/* Name & @handle */}
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold tracking-tight text-white sm:text-2xl">{nama}</h2>
              <p className="truncate text-xs text-mist">@{me.username}</p>
            </div>
          </div>

          <TombolUbahProfil ringkas className="shrink-0 text-xs px-2.5 py-1 h-8" />
        </div>

        {/* Row 2: Badges spanning full width (prevents cramped wrapping on mobile) */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {archetype && gaya ? (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-xs",
                gaya.latar,
                gaya.teks,
                gaya.garis,
              )}
            >
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden />
              <span>{archetype.title}</span>
            </span>
          ) : null}

          {zodiac ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-2.5 py-1 text-xs font-semibold text-white shadow-xs">
              <span aria-hidden>{zodiac.icon}</span>
              <span>
                {zodiac.name} · {zodiac.element}
              </span>
            </span>
          ) : null}
        </div>

        {/* Bio (only rendered if present) */}
        {bio ? (
          <p className="mt-3 rounded-xl border border-line/40 bg-white/[0.02] px-3 py-2 text-xs leading-relaxed text-mist italic">
            &ldquo;{bio}&rdquo;
          </p>
        ) : null}

        {/* Level Progression Bar */}
        <div className="mt-3.5 border-t border-line/50 pt-2.5">
          <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[11px] sm:text-xs">
            <span className="text-mist font-medium">
              <Term name="level" /> {me.level} → {me.level + 1}
            </span>
            <span className="font-semibold text-white tabular-nums">
              {formatNumber(into)} / {formatNumber(needed)} XP{" "}
              <span className="text-mist text-[10px]">({percent}%)</span>
            </span>
          </div>
          <Progress value={percent} label="Kemajuan menuju level berikutnya" />
        </div>

        {/* 4 Stat Highlights: 2x2 grid on mobile for generous breathing room, 4-col on desktop */}
        <div
          className="mt-3.5 grid grid-cols-2 gap-2 border-t border-line/50 pt-3 sm:grid-cols-4 sm:gap-3"
          data-tour="karakter-ringkasan"
          aria-label="Ringkasan Karakter"
        >
          <div className="flex items-center gap-2.5 rounded-xl border border-line/40 bg-white/[0.02] p-2.5 sm:p-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-streak/10 text-streak">
              <Flame className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white sm:text-sm">
                <AngkaNaik ke={me.streak} /> hari
              </p>
              <p className="truncate text-[10px] text-mist">Rentetan hari</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-line/40 bg-white/[0.02] p-2.5 sm:p-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-arcana/10 text-arcana">
              <Sparkles className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white sm:text-sm">
                <AngkaNaik ke={me.xp} format={formatNumber} />
              </p>
              <p className="truncate text-[10px] text-mist">Total XP</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-line/40 bg-white/[0.02] p-2.5 sm:p-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cyan-500/10 text-cyan-400">
              <Target className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white sm:text-sm">
                {rataRata === null ? "—" : <AngkaNaik ke={rataRata} akhiran="/100" />}
              </p>
              <p className="truncate text-[10px] text-mist">Rata-rata stat</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-line/40 bg-white/[0.02] p-2.5 sm:p-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-500/10 text-amber-400">
              <History className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white sm:text-sm">
                <AngkaNaik ke={catatan.length} akhiran=" titik" />
              </p>
              <p className="truncate text-[10px] text-mist">Perubahan stat</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TAB NAVIGATION (FULL-WIDTH ON MOBILE, CLEAN & FOCUSED) */}
      <div className="flex items-center border-b border-line pb-2">
        <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-line bg-surface2/60 p-1 sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => setTabAktif("status")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95",
              tabAktif === "status"
                ? "bg-arcana text-white shadow-sm"
                : "text-mist hover:bg-white/5 hover:text-white",
            )}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden />
            <span>Dimensi & Bakat</span>
          </button>

          <button
            type="button"
            onClick={() => setTabAktif("riwayat")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-95",
              tabAktif === "riwayat"
                ? "bg-arcana text-white shadow-sm"
                : "text-mist hover:bg-white/5 hover:text-white",
            )}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden />
            <span>Riwayat & Tren</span>
            {catatan.length > 0 ? (
              <span className="rounded-full bg-white/15 px-1.5 py-0.2 text-[10px] text-white">
                {catatan.length}
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {/* 3. TAB 1: DIMENSI & BAKAT */}
      {tabAktif === "status" && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Kolom Kiri: 5 Dimensi Radar + Bar (7 Cols) */}
          <div className="space-y-5 lg:col-span-7">
            <section className="panel p-5 sm:p-6" data-tour="karakter-dimensi">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <div>
                  <h2 className="text-base font-bold text-white">Lima Dimensi</h2>
                  <p className="text-xs text-mist">Fondasi pertumbuhan karaktermu</p>
                </div>
                {rataRata !== null && terkuat ? (
                  <p className="text-xs text-mist">
                    Rata-rata <span className="font-semibold text-white">{rataRata}/100</span> · Terkuat:{" "}
                    <span className="font-semibold" style={{ color: DIMENSION_HEX[terkuat] }}>
                      {DIMENSION_LABEL[terkuat]}
                    </span>
                  </p>
                ) : null}
              </div>

              {!stats ? (
                <div className="py-10 text-center">
                  <Memuat label="Menghitung dimensi..." />
                </div>
              ) : (
                <div className="mt-4 grid items-center gap-5 sm:grid-cols-1 md:grid-cols-1">
                  <div className="py-2">
                    <DimensionRadar stats={stats} />
                  </div>

                  <ul className="space-y-3 border-t border-line/60 pt-4">
                    {DIMENSIONS.map((dimension) => {
                      const value = stats[dimension];
                      return (
                        <li key={dimension} className="flex items-center gap-3">
                          <span
                            className="w-16 shrink-0 text-xs font-semibold"
                            style={{ color: DIMENSION_HEX[dimension] }}
                          >
                            {DIMENSION_LABEL[dimension]}
                          </span>
                          <span className="w-16 shrink-0 text-xs text-mist">
                            <AngkaNaik ke={value} className="font-semibold text-white" />
                            /100
                          </span>
                          <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-void2">
                            <BilahNaik persen={value} warna={DIMENSION_HEX[dimension]} />
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </section>
          </div>

          {/* Kolom Kanan: Bakat & Afinitas (5 Cols) */}
          <div className="space-y-5 lg:col-span-5">
            {/* Bakat Dimiliki */}
            <section className="panel overflow-hidden" data-tour="karakter-bakat">
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <span className="text-xs font-bold text-white">Bakat Dimiliki</span>
                <span className="text-xs text-mist">
                  {dimilikiBakat.length} / {talentData?.batas ?? 5} slot
                </span>
              </div>

              {dimilikiBakat.length === 0 ? (
                <div className="p-5 text-xs leading-relaxed text-mist">
                  Belum ada bakat aktif. Naikkan level untuk mendapatkan jatah undian bakat barumu!
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {dimilikiBakat.slice(0, 4).map((t) => {
                    const rarityKey = (t.rarity ?? "common").toLowerCase();
                    const rarityInfo = NAMA_LANGKA[rarityKey] ?? {
                      label: t.rarity,
                      badge: "bg-surface2 text-mist border-line",
                    };
                    return (
                      <li key={t.id} className="p-4 transition-colors hover:bg-white/[0.01]">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-white">{t.name}</p>
                          <span
                            className={cn(
                              "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                              rarityInfo.badge,
                            )}
                          >
                            {rarityInfo.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-mist leading-relaxed">{t.desc}</p>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="border-t border-line bg-surface2/30 px-5 py-3">
                <Link
                  href="/bakat"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-arcana transition hover:gap-2 active:scale-95"
                >
                  {adaUndianBakat ? "Undi bakat baru" : "Buka pohon bakat"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>

            {/* Lore & Efek Rasi / Arketipe (Accordion) */}
            <section className="panel p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-mist">Afinitas & Lore</h2>

              <div className="mt-3 space-y-3">
                {zodiac ? (
                  <details className="group rounded-xl border border-line/60 bg-white/[0.02] p-3 transition">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-white [&::-webkit-details-marker]:hidden">
                      <span className="flex items-center gap-2">
                        <span>{zodiac.icon}</span>
                        <span>Rasi {zodiac.name}</span>
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-mist transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="mt-2.5 space-y-1.5 border-t border-line/40 pt-2 text-xs leading-relaxed text-mist">
                      <p className="text-arcana font-medium">
                        Bonus +{Math.round(zodiac.xpBoost * 100)}% XP {DIMENSION_LABEL[zodiac.dimension]}
                      </p>
                      <p>{zodiac.buff}</p>
                      <p>{zodiac.rpgEffect}</p>
                    </div>
                  </details>
                ) : null}

                {archetype ? (
                  <details className="group rounded-xl border border-line/60 bg-white/[0.02] p-3 transition">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-white [&::-webkit-details-marker]:hidden">
                      <span className="flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-arcana" />
                        <span>Arketipe: {archetype.title}</span>
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-mist transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="mt-2.5 space-y-1.5 border-t border-line/40 pt-2 text-xs leading-relaxed text-mist">
                      <p className="font-medium text-white">Golongan {archetype.group}</p>
                      <p>{archetype.desc}</p>
                    </div>
                  </details>
                ) : null}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* 4. TAB 2: RIWAYAT & TREN (RESPONSIVE 2-COLUMN ON DESKTOP, BALANCED & NO EMPTY VOID) */}
      {tabAktif === "riwayat" && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Kolom Kiri: Grafik Tren (7 Cols) */}
          <div className="space-y-5 lg:col-span-7">
            <section className="panel p-5 sm:p-6" data-tour="karakter-perkembangan">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <div>
                  <h2 className="text-base font-bold text-white">Tren Perkembangan</h2>
                  <p className="text-xs text-mist">Arah perubahan lima dimensi dari waktu ke waktu</p>
                </div>
                {stats && terkuat ? (
                  <span className="text-xs text-mist">
                    Tertinggi:{" "}
                    <strong className="font-semibold" style={{ color: DIMENSION_HEX[terkuat] }}>
                      {DIMENSION_LABEL[terkuat]} ({stats[terkuat]})
                    </strong>
                  </span>
                ) : null}
              </div>
              <div className="mt-4">
                <StatTrendChart history={catatan} stats={stats ?? undefined} />
              </div>
            </section>
          </div>

          {/* Kolom Kanan: Catatan Log Harian (5 Cols) */}
          <div className="space-y-5 lg:col-span-5">
            <section className="panel p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="text-sm font-semibold text-white">Catatan Perubahan</h2>
                {catatan.length > 0 ? (
                  <p className="text-xs text-mist">{catatan.length} perubahan tercatat</p>
                ) : null}
              </div>

              {catatan.length === 0 ? (
                <p className="mt-4 text-xs text-mist">Belum ada riwayat perubahan tercatat.</p>
              ) : (
                <>
                  <div
                    className={cn(
                      KOLOM_RIWAYAT,
                      "mt-3.5 border-b border-line pb-2 text-[10px] font-semibold tracking-wide text-mist uppercase",
                    )}
                  >
                    <span>Dimensi</span>
                    <span className="text-right">Selisih</span>
                    <span className="text-right">Nilai</span>
                  </div>

                  <div className="max-h-[460px] overflow-y-auto pr-1">
                    {kelompokRiwayat.map((hari) => (
                      <div key={hari.kunci} className="pt-3">
                        <div className="flex items-center gap-3">
                          <span className="text-[11px] font-semibold text-mist">{hari.label}</span>
                          <span className="h-px flex-1 bg-line" aria-hidden />
                        </div>

                        <ul className="mt-1">
                          {hari.baris.map((entri) => (
                            <li key={entri.id} className={cn(KOLOM_RIWAYAT, "py-1.5")}>
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-[2px]"
                                  style={{ backgroundColor: DIMENSION_HEX[entri.dimension] }}
                                  aria-hidden
                                />
                                <span className="truncate text-xs sm:text-sm text-white">
                                  {DIMENSION_LABEL[entri.dimension]}
                                </span>
                              </span>
                              <span
                                className={cn(
                                  "text-right text-xs font-semibold tabular-nums",
                                  entri.selisih === null
                                    ? "text-mist"
                                    : entri.selisih > 0
                                      ? "text-karma"
                                      : "text-bahaya",
                                )}
                              >
                                {entri.selisih === null
                                  ? "—"
                                  : `${entri.selisih > 0 ? "+" : "−"}${Math.abs(entri.selisih)}`}
                              </span>
                              <span className="text-right text-xs sm:text-sm font-bold text-white tabular-nums">
                                {entri.value}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {riwayatDihitung.length > riwayatTerlihat.length ? (
                    <button
                      type="button"
                      onClick={() => setTampilSemuaRiwayat(true)}
                      className="mt-4 rounded-lg text-xs font-semibold text-arcana transition hover:underline"
                    >
                      Tampilkan semua ({riwayatDihitung.length})
                    </button>
                  ) : null}
                </>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
