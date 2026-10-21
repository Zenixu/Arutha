"use client";

import { motion } from "framer-motion";
import { Crown, Flame, Loader2, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { useLeaderboard } from "@/hooks/use-leaderboard";
import { api } from "@/lib/api-client";
import {
  LEADERBOARD_CATEGORIES,
  LEADERBOARD_CATEGORY_TONE,
  LEADERBOARD_MODES,
  LEADERBOARD_VALUE_LABEL,
  type Leaderboard,
  type LeaderboardCategory,
  type LeaderboardEntry,
  type LeaderboardMode,
} from "@/lib/types";
import { cn, formatNumber, initials } from "@/lib/utils";
import { Memuat } from "./ui/memuat";
import { Term } from "./ui/term";

/**
 * Warna lencana tiga peringkat teratas: emas, perak, perunggu.
 *
 * Perunggu ditulis langsung sebagai warna (bukan memakai warna dimensi) supaya
 * tidak ada dimensi yang tampak sama dengan medali.
 */
const MEDAL: Record<number, string> = {
  1: "bg-aurum text-void",
  2: "bg-slate-300 text-void",
  3: "bg-[#cd7f32] text-void",
};

function Avatar({ entry }: { entry: LeaderboardEntry }) {
  const [foto, setFoto] = useState<string | null>(null);
  const [gagal, setGagal] = useState(false);
  const url = entry.avatar_url;

  useEffect(() => {
    if (!url?.startsWith("/uploads/")) return;
    let aktif = true;
    let blob: string | null = null;
    void api
      .ambilGambar(url)
      .then((hasil) => {
        if (aktif) {
          blob = hasil;
          setFoto(hasil);
        } else URL.revokeObjectURL(hasil);
      })
      .catch(() => {
        if (aktif) setGagal(true);
      });

    return () => {
      aktif = false;
      if (blob) URL.revokeObjectURL(blob);
    };
  }, [url]);

  const sumber = foto ?? (url && !url.startsWith("/uploads/") ? url : null);

  if (sumber && !gagal) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={sumber}
        alt=""
        className="h-10 w-10 shrink-0 rounded-full object-cover"
        referrerPolicy="no-referrer"
        onError={() => setGagal(true)}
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
  const warna = LEADERBOARD_CATEGORY_TONE[kategori];
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index, 8) * 0.025 }}
      // Tanpa kotak sendiri: seluruh daftar duduk di satu panel, dan tiap
      // barisnya dipisah garis rambut. Sebelumnya tiap baris berbingkai
      // sendiri, sehingga sepuluh baris berarti sepuluh kotak yang bersaing
      // dengan isinya. Barismu sendiri tetap ditandai warna, bukan garis.
      className={cn(
        "flex items-center gap-3 px-3 py-2.5",
        entry.saya ? "bg-arcana/10" : juara ? "bg-arcana/[.07]" : "",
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
            <span className="shrink-0 rounded-md bg-arcana/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-arcana">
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

      <span className="hidden items-center gap-1 text-xs font-medium text-streak sm:inline-flex">
        <Flame className="h-3.5 w-3.5" />
        {entry.streak}
      </span>

      {/* Angka nilainya memakai warna kategorinya sendiri, jadi dari warnanya
          saja sudah kelihatan halaman ini sedang mengurutkan ukuran apa. */}
      <span className="w-16 shrink-0 text-right leading-tight">
        <span className={cn("block text-sm font-bold", warna.teks)}>
          {formatNumber(entry.nilai)}
        </span>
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
 * Ada dua hal yang bisa dipilih:
 *
 * 1. **Kategori** — Level (total XP) atau salah satu dari lima dimensi. Setiap
 *    kategori punya warnanya sendiri sejak tabnya belum dipilih, jadi keenam
 *    pilihan bisa dibedakan sekilas tanpa membaca labelnya satu per satu.
 * 2. **Berapa baris** — `10 Besar` (bawaan) atau `1–100`. Pada mode 10 besar,
 *    baris posisi sendiri selalu disematkan di bawah daftar, jadi pengguna tahu
 *    posisinya tanpa menggulir dan tanpa membuka mode 1–100.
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
  const [mode, setMode] = useState<LeaderboardMode>("top10");
  const batas = LEADERBOARD_MODES.find((m) => m.value === mode)?.batas ?? 10;
  const { data, isLoading, isPlaceholderData } = useLeaderboard(kategori, batas, initial);

  if (isLoading || !data) return <Memuat label="Menyiapkan papan peringkat…" />;

  const baris = data.baris ?? [];
  const aktif = LEADERBOARD_CATEGORIES.find((c) => c.value === kategori);
  const warna = LEADERBOARD_CATEGORY_TONE[kategori];
  const saya = data.saya ?? baris.find((b) => b.saya) ?? null;
  const sayaAdaDiDaftar = baris.some((b) => b.saya);

  // Jarak ke orang tepat di atasmu. Hanya bisa dihitung kalau kamu memang
  // muncul di daftar yang sedang tampil — kalau tidak, tidak ada pembanding.
  const indeksSaya = baris.findIndex((b) => b.saya);
  const diAtas = indeksSaya > 0 ? baris[indeksSaya - 1] : null;
  const selisih = diAtas && saya ? diAtas.nilai - saya.nilai : 0;

  return (
    <div className="space-y-4">
      {/* Kategori di kiri, pilihan jumlah baris di kanan. Di layar sempit
          keduanya turun ke baris masing-masing supaya tidak ada yang terpotong. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Enam kategori duduk di dalam SATU kontrol bersegmen, bukan enam
            kotak berbingkai sendiri-sendiri. Warna tiap kategori tetap terbaca
            dari titiknya, jadi tidak ada pilihan yang tampak kembar. */}
        <div
          className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-surface2/50 p-1"
          role="tablist"
          aria-label="Pilih kategori papan peringkat"
          data-tour="peringkat-kategori"
        >
          {LEADERBOARD_CATEGORIES.map((item) => {
            const active = kategori === item.value;
            const nada = LEADERBOARD_CATEGORY_TONE[item.value];
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setKategori(item.value)}
                title={item.hint}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                  active ? "bg-arcana text-white" : "text-mist hover:text-white",
                )}
              >
                {/* Titik warna selalu tampil, termasuk saat tabnya belum
                    dipilih — inilah yang membuat enam pilihan langsung
                    terbaca sebagai enam hal berbeda. */}
                <span className={cn("h-2 w-2 shrink-0 rounded-full", nada.titik)} aria-hidden />
                {item.label}
              </button>
            );
          })}
        </div>

        <div
          className="inline-flex shrink-0 rounded-xl border border-line bg-surface2/50 p-1"
          role="radiogroup"
          data-tour="peringkat-mode"
          aria-label="Berapa baris yang ditampilkan"
        >
          {LEADERBOARD_MODES.map((m) => {
            const active = mode === m.value;
            return (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMode(m.value)}
                title={m.hint}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                  active ? "bg-arcana text-white" : "text-mist hover:text-white",
                )}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ringkasan posisi sendiri — selalu terlihat tanpa perlu menggulir.
          Warna rata tanpa cahaya: aplikasi ini memang tanpa gradien dan tanpa
          glow, dan cahaya ungu di tengah daftar justru membuat angkanya kalah
          dari bingkainya. Ikon pialanya pun tidak lagi emas — emas di aplikasi
          ini hanya untuk lambang merek dan medali juara 1, sedangkan ini
          sekadar penanda "posisimu". */}
      <section
        className="panel p-4 sm:p-5"
        aria-label="Posisimu di papan peringkat"
        data-tour="peringkat-saya"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/5 text-arcana">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">
                {data.peringkat_saya > 0
                  ? `Kamu peringkat ${data.peringkat_saya} dari ${data.total_peserta} peserta`
                  : `Kamu belum masuk ${batas} besar dari ${data.total_peserta} peserta`}
              </p>
              <p className="text-xs text-mist">
                {aktif?.hint ?? "Papan peringkat"} ·{" "}
                <span className={warna.teks}>
                  {saya
                    ? `${LEADERBOARD_VALUE_LABEL[kategori]} ${formatNumber(saya.nilai)}`
                    : "selesaikan misi untuk naik"}
                </span>
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/5 px-3 py-1.5 text-xs font-medium text-mist">
            {data.total_peserta} peserta
          </span>
        </div>

        {/* Satu baris yang menjawab "berapa lagi?" — jarak ke orang tepat di
            atasmu jauh lebih berguna daripada kalimat penyemangat. Hanya
            muncul kalau kamu memang ada di daftar yang sedang tampil dan bukan
            yang teratas. */}
        {diAtas && selisih > 0 ? (
          <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-mist">
            <span className="font-medium text-white">
              {formatNumber(selisih)} {LEADERBOARD_VALUE_LABEL[kategori]}
            </span>{" "}
            lagi untuk menyalip {diAtas.nama || diAtas.username}.
          </p>
        ) : null}
      </section>

      {baris.length === 0 ? (
        <section className="panel p-6 text-center text-sm text-mist">
          Belum ada peserta yang melewati perkenalan. Ajak temanmu bergabung, lalu papan ini akan
          terisi.
        </section>
      ) : (
        <div className={cn("panel overflow-hidden", isPlaceholderData && "opacity-45")}>
          <div className="flex items-center justify-between border-b border-line px-3 py-2.5 text-[11px] font-semibold tracking-wide text-mist uppercase">
            <span>Peserta</span>
            <span className="flex items-center gap-3">
              <span className="hidden sm:inline">
                <Term name="streak" />
              </span>
              <span>{LEADERBOARD_VALUE_LABEL[kategori]}</span>
            </span>
          </div>

          <motion.ol
            key={`${kategori}-${mode}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="divide-y divide-line"
          >
            {baris.map((entry, index) => (
              <Baris key={entry.id} entry={entry} kategori={kategori} index={index} />
            ))}
          </motion.ol>

          {/* Baris posisi sendiri disematkan di bawah daftar bila ia tidak ikut
              terambil (misalnya ia peringkat 42 sementara yang ditampilkan
              hanya 10 besar). Pemisahnya menandakan masih ada peserta lain di
              antara daftar dan baris ini. */}
          {!sayaAdaDiDaftar && saya ? (
            <div className="border-t border-line">
              <p
                className="flex items-center gap-2 px-3 py-1.5 text-[11px] font-medium text-mist"
                aria-hidden
              >
                <span className="h-px flex-1 bg-line" />
                <span>posisimu</span>
                <span className="h-px flex-1 bg-line" />
              </p>
              <ol>
                <Baris entry={saya} kategori={kategori} index={0} />
              </ol>
            </div>
          ) : null}

          {isPlaceholderData ? (
            <p className="flex items-center justify-center gap-2 border-t border-line px-3 py-2.5 text-xs text-mist">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-arcana" />
              Memuat kategori {aktif?.label ?? kategori}…
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
