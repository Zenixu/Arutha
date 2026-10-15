"use client";

import {
  CalendarDays,
  Flame,
  History,
  Sparkles,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { useMe } from "@/hooks/use-me";
import { useStats, useStatsHistory } from "@/hooks/use-stats";
import { DIMENSION_LABEL, DIMENSIONS, type Dimension, type StatHistoryEntry } from "@/lib/types";
import { cn, formatDate, formatNumber, levelProgress } from "@/lib/utils";
import { DIMENSION_HEX } from "./dimension-radar";
import { Progress } from "./ui/progress";
import { Term } from "./ui/term";

/** Tanggal ringkas untuk layar sempit, mis. "14 Okt". */
const TANGGAL_RINGKAS = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });

function tanggalRingkas(iso: string) {
  const tanggal = new Date(iso);
  return Number.isNaN(tanggal.getTime()) ? "—" : TANGGAL_RINGKAS.format(tanggal);
}

/**
 * Kartu utama karakter.
 *
 * Satu kelompok visual: avatar, nama, dan @username di baris pertama; kemajuan
 * level beserta rentetan hari di baris kedua. Nama rasi dan arketipe tidak lagi
 * ditempel di sini karena sudah punya tempatnya sendiri di panel Identitas —
 * dulu keduanya muncul dua kali dalam satu halaman.
 */
export function KartuKarakter() {
  const { data: me } = useMe();
  if (!me) return null;

  const { into, needed, percent } = levelProgress(me.xp);
  const nama = me.name?.trim() || me.username;
  const inisial = nama.charAt(0).toUpperCase();

  return (
    <section className="panel panel-glow anim-rise overflow-hidden" data-tour="karakter-identitas">
      <div className="flex items-center gap-3.5 p-4 sm:gap-4 sm:p-6">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-aurum text-xl font-black text-void sm:h-16 sm:w-16 sm:text-2xl">
          {inisial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-snug font-bold text-balance text-white sm:text-xl">{nama}</p>
          <p className="truncate text-xs text-mist sm:text-sm">@{me.username}</p>
        </div>
      </div>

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
            <Flame className="h-3.5 w-3.5 text-streak" aria-hidden />
            <span className="font-semibold text-white">{me.streak}</span> hari berturut-turut
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-arcana" aria-hidden />
            <span className="font-semibold text-white">{formatNumber(me.xp)}</span> XP terkumpul
          </span>
        </div>
      </div>
    </section>
  );
}

/** Satu kotak di deretan ringkasan karakter. */
function KotakRingkasan({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 px-3.5 py-3">
      <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5", tone)}>
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-white">{value}</p>
        <p className="truncate text-[11px] text-mist">{label}</p>
      </div>
    </div>
  );
}

/**
 * Deretan ringkasan karakter.
 *
 * Empat angka pendukung (rata-rata dimensi, tanggal lahir, jumlah perubahan,
 * perubahan terakhir) dulu masing-masing punya kartu sendiri — empat kotak
 * berbingkai yang isinya cuma satu baris. Sekarang keempatnya berbagi satu
 * panel dengan garis pemisah tipis, jadi tidak ada lagi dinding kartu.
 */
export function RingkasanKarakter({ initialHistory = [] }: { initialHistory?: StatHistoryEntry[] }) {
  const { data: me } = useMe();
  const { data: stats } = useStats();
  const { data: history } = useStatsHistory(initialHistory);

  if (!me) return null;

  const catatan = history ?? initialHistory;
  const nilai = stats ? DIMENSIONS.map((dimension) => stats[dimension]) : [];
  const rata =
    nilai.length > 0 ? Math.round(nilai.reduce((jumlah, angka) => jumlah + angka, 0) / nilai.length) : null;

  const kotak = [
    {
      icon: Target,
      label: "Rata-rata dimensi",
      value: rata === null ? "—" : `${rata}/100`,
      tone: "text-ilmu",
    },
    { icon: CalendarDays, label: "Tanggal lahir", value: me.birth_date || "—", tone: "text-arcana" },
    {
      icon: History,
      label: "Perubahan",
      value: `${catatan.length} titik`,
      tone: "text-karma",
    },
    {
      icon: TrendingUp,
      label: "Terakhir berubah",
      value: catatan.length > 0 ? formatDate(catatan[0].created_at) : "—",
      tone: "text-jiwa",
    },
  ];

  // Dua kolom di ponsel, empat kolom di layar lebar. Garis pemisah ditulis per
  // kotak supaya tidak ada aturan yang saling menimpa saat jumlah kolom berubah.
  const garis = ["border-r border-b sm:border-b-0", "border-b sm:border-r sm:border-b-0", "border-r", ""];

  return (
    <section
      className="panel anim-rise grid grid-cols-2 sm:grid-cols-4"
      aria-label="Ringkasan karakter"
      data-tour="karakter-ringkasan"
    >
      {kotak.map((item, index) => (
        <div key={item.label} className={cn("border-line", garis[index])}>
          <KotakRingkasan {...item} />
        </div>
      ))}
    </section>
  );
}

/** Riwayat dengan selisih terhadap perubahan sebelumnya pada dimensi yang sama. */
interface BarisRiwayat extends StatHistoryEntry {
  /** Selisih dari perubahan sebelumnya; null bila belum ada pembandingnya. */
  selisih: number | null;
}

/**
 * Menghitung selisih tiap baris riwayat.
 *
 * Server menyimpan nilai dimensi SESUDAH perubahan (bukan selisihnya) dan
 * mengirim riwayat dari yang terbaru. Pembanding sebuah baris karena itu adalah
 * baris berikutnya yang lebih tua untuk dimensi yang sama — jadi riwayat
 * diurutkan dari yang tertua saat menghitung, lalu dikembalikan seperti semula.
 */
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

/**
 * Riwayat perubahan dimensi.
 *
 * Sebelumnya setiap baris dibungkus kartu kecil berbingkai dan hanya memuat
 * nilai akhir — angka yang tidak cocok dengan ringkasan di atasnya (mis. RAGA 17
 * padahal ringkasan menulis 18) sehingga tampak seperti kesalahan. Sekarang
 * setiap baris menampilkan selisihnya (+1, −2) berdampingan dengan nilai saat
 * itu, dan tiap baris cukup dipisahkan garis tipis.
 */
export function CatatanPerkembangan({ initialHistory = [] }: { initialHistory?: StatHistoryEntry[] }) {
  const { data: history } = useStatsHistory(initialHistory);
  const [tampilSemua, setTampilSemua] = useState(false);

  const catatan = hitungSelisih(history ?? initialHistory);
  const terlihat = tampilSemua ? catatan : catatan.slice(0, 8);

  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-sm font-semibold text-white">Riwayat perubahan</h2>
        {catatan.length > 0 ? <p className="text-xs text-mist">{catatan.length} perubahan terakhir</p> : null}
      </div>
      <p className="mt-1 text-xs text-mist">
        Naik-turun nilai dimensi, terbaru di atas. Angka di kanan adalah nilai dimensi pada saat
        perubahan itu terjadi; tanda — berarti belum ada pembandingnya di riwayat ini.
      </p>

      {catatan.length === 0 ? (
        <p className="mt-4 text-sm text-mist">Belum ada perubahan tercatat.</p>
      ) : (
        <>
          <ul className="mt-3 divide-y divide-line">
            {terlihat.map((entri, index) => (
              <li key={entri.id} className="flex items-center gap-3 py-2.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: DIMENSION_HEX[entri.dimension] }}
                  aria-hidden
                />
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="truncate text-sm font-medium text-white">
                    {DIMENSION_LABEL[entri.dimension]}
                  </span>
                  {index === 0 ? (
                    <span className="hidden shrink-0 rounded-md bg-arcana/15 px-1.5 py-0.5 text-[10px] font-bold text-arcana sm:inline">
                      terbaru
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    "w-9 shrink-0 text-right text-xs font-semibold tabular-nums",
                    entri.selisih === null ? "text-mist" : entri.selisih > 0 ? "text-karma" : "text-bahaya",
                  )}
                >
                  {entri.selisih === null
                    ? "—"
                    : `${entri.selisih > 0 ? "+" : "−"}${Math.abs(entri.selisih)}`}
                </span>
                <span className="w-11 shrink-0 text-right text-sm font-bold text-white tabular-nums">
                  {entri.value}
                </span>
                <span className="w-14 shrink-0 text-right text-[11px] text-mist sm:w-24">
                  <span className="sm:hidden">{tanggalRingkas(entri.created_at)}</span>
                  <span className="hidden sm:inline">{formatDate(entri.created_at)}</span>
                </span>
              </li>
            ))}
          </ul>

          {catatan.length > terlihat.length ? (
            <button
              type="button"
              onClick={() => setTampilSemua(true)}
              className="mt-3 rounded-lg text-xs font-semibold text-arcana transition hover:text-arcana focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arcana"
            >
              Tampilkan semua ({catatan.length})
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}
