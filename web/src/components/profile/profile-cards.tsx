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
import { useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api-client";
import { useMe } from "@/hooks/use-me";
import { useStats, useStatsHistory } from "@/hooks/use-stats";
import { DIMENSION_LABEL, DIMENSIONS, type Dimension, type StatHistoryEntry } from "@/lib/types";
import { cn, formatDate, formatNumber, levelProgress } from "@/lib/utils";
import { DIMENSION_HEX } from "./dimension-radar";
import { TombolUbahProfil } from "./profil-ubah";
import { AngkaNaik } from "../ui/angka-naik";
import { Progress } from "../ui/progress";
import { Term } from "../ui/term";

/** Tanggal kelompok riwayat, mis. "15 Okt 2026". */
const TANGGAL_KELOMPOK = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Kunci hari untuk mengelompokkan riwayat, mis. "2026-9-15". */
function kunciHari(iso: string) {
  const tanggal = new Date(iso);
  if (Number.isNaN(tanggal.getTime())) return "tanpa-tanggal";
  return `${tanggal.getFullYear()}-${tanggal.getMonth()}-${tanggal.getDate()}`;
}

/**
 * Judul satu kelompok hari.
 *
 * Dua hari terakhir disebut namanya ("Hari ini", "Kemarin") karena itulah yang
 * paling sering dibaca; selebihnya tanggal lengkap. Sebelumnya tanggal ini
 * diulang di setiap baris, sehingga kolom riwayat tampak menumpuk.
 */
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

/**
 * Kartu utama karakter.
 *
 * Satu kelompok visual: foto profil (persegi, bukan bulat), nama, @username,
 * dan tombol Ubah profil di baris pertama; bio di bawahnya; lalu kemajuan level
 * beserta rentetan hari. Nama rasi dan arketipe tidak ditempel di sini karena
 * sudah punya tempatnya sendiri di panel Identitas.
 */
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
  ) : <>{inisial}</>;
}

export function KartuKarakter() {
  const { data: me } = useMe();
  if (!me) return null;

  const { into, needed, percent } = levelProgress(me.xp);
  const nama = me.name?.trim() || me.username;
  const inisial = nama.charAt(0).toUpperCase();
  const bio = me.bio?.trim();

  return (
    <section className="panel anim-rise overflow-hidden" data-tour="karakter-identitas">
      <div className="flex items-start gap-3.5 p-4 sm:gap-4 sm:p-6">
        <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-aurum text-xl font-black text-void sm:h-20 sm:w-20 sm:text-2xl">
          <FotoKarakter url={me.avatar_url} nama={nama} inisial={inisial} />
        </span>

        <div className="min-w-0 flex-1">
          {/* Tombolnya membungkus ke baris sendiri di layar sempit, bukan
              menghimpit nama. */}
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <div className="min-w-0 flex-1">
              <p className="text-lg leading-snug font-bold text-balance text-white sm:text-xl">{nama}</p>
              <p className="truncate text-xs text-mist sm:text-sm">@{me.username}</p>
            </div>
            <TombolUbahProfil className="shrink-0" />
          </div>

          {bio ? (
            <p className="mt-2.5 text-xs leading-relaxed text-balance text-mist sm:text-sm">{bio}</p>
          ) : (
            <p className="mt-2.5 text-xs leading-relaxed text-mist sm:text-sm">
              Belum ada bio. Tekan Ubah profil untuk menuliskan satu-dua baris tentang dirimu.
            </p>
          )}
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
            <AngkaNaik ke={me.streak} className="font-semibold text-white" /> hari berturut-turut
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-arcana" aria-hidden />
            <AngkaNaik ke={me.xp} format={formatNumber} className="font-semibold text-white" /> XP terkumpul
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
  value: ReactNode;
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
      value: rata === null ? "—" : <AngkaNaik ke={rata} akhiran="/100" />,
      tone: "text-ilmu",
    },
    { icon: CalendarDays, label: "Tanggal lahir", value: me.birth_date || "—", tone: "text-arcana" },
    {
      icon: History,
      label: "Perubahan",
      value: <AngkaNaik ke={catatan.length} akhiran=" titik" />,
      tone: "text-karma",
    },
    {
      icon: TrendingUp,
      label: "Terakhir berubah",
      value: catatan.length > 0 ? formatDate(catatan[0].created_at) : "—",
      tone: "text-jiwa",
    },
  ];

  // Dua kolom: kartu ini kini duduk di satu kolom kisi yang sempit, jadi empat
  // kolom angka akan berdesakan. Garis pemisah ditulis per kotak supaya tidak
  // ada aturan yang saling menimpa.
  const garis = ["border-r border-b", "border-b", "border-r", ""];

  return (
    <section
      className="panel anim-rise grid grid-cols-2"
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

/** Riwayat yang sudah dikelompokkan per hari. */
interface KelompokRiwayat {
  kunci: string;
  label: string;
  baris: BarisRiwayat[];
}

/**
 * Mengelompokkan riwayat per hari, hari terbaru lebih dulu.
 *
 * Riwayat datang dari server sudah urut dari yang terbaru, dan Map menjaga
 * urutan penyisipan — jadi kelompoknya ikut urut tanpa pengurutan ulang.
 */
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

/** Lebar kolom angka dikunci supaya nilai satu sampai tiga digit tetap sejajar. */
const KOLOM_RIWAYAT = "grid grid-cols-[minmax(0,1fr)_3rem_2.5rem] items-center gap-x-3";

/**
 * Riwayat perubahan dimensi.
 *
 * Dirancang ulang supaya tidak menumpuk: tanggal ditulis SEKALI sebagai judul
 * kelompok hari, bukan diulang di setiap baris seperti sebelumnya. Di atas
 * daftar ada baris judul kolom (Dimensi, Selisih, Nilai), jadi angka di kanan
 * punya keterangan tanpa paragraf penjelasan panjang yang harus dibaca lebih
 * dulu. Tiap baris tetap menampilkan selisihnya (+1, −2) berdampingan dengan
 * nilai dimensi saat perubahan itu terjadi.
 */
export function CatatanPerkembangan({ initialHistory = [] }: { initialHistory?: StatHistoryEntry[] }) {
  const { data: history } = useStatsHistory(initialHistory);
  const [tampilSemua, setTampilSemua] = useState(false);

  const catatan = hitungSelisih(history ?? initialHistory);
  const terlihat = tampilSemua ? catatan : catatan.slice(0, 8);
  const kelompok = kelompokkanPerHari(terlihat);

  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-sm font-semibold text-white">Riwayat perubahan</h2>
        {catatan.length > 0 ? <p className="text-xs text-mist">{catatan.length} perubahan terakhir</p> : null}
      </div>

      {catatan.length === 0 ? (
        <p className="mt-4 text-sm text-mist">Belum ada perubahan tercatat.</p>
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

          {kelompok.map((hari) => (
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
                      <span className="truncate text-sm text-white">
                        {DIMENSION_LABEL[entri.dimension]}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "text-right text-xs font-semibold tabular-nums",
                        entri.selisih === null ? "text-mist" : entri.selisih > 0 ? "text-karma" : "text-bahaya",
                      )}
                    >
                      {entri.selisih === null
                        ? "—"
                        : `${entri.selisih > 0 ? "+" : "−"}${Math.abs(entri.selisih)}`}
                    </span>
                    <span className="text-right text-sm font-bold text-white tabular-nums">
                      {entri.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {catatan.length > terlihat.length ? (
            <button
              type="button"
              onClick={() => setTampilSemua(true)}
              className="mt-4 rounded-lg text-xs font-semibold text-arcana transition hover:text-arcana focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arcana"
            >
              Tampilkan semua ({catatan.length})
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}
