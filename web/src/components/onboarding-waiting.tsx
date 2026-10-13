"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

/**
 * Layar tunggu saat The Arbiter membaca jawaban perkenalan.
 *
 * Menunggu analisis AI bisa memakan 5–20 detik. Supaya pengguna tidak menyangka
 * aplikasinya menggantung atau sinyalnya bermasalah, layar ini mengerjakan dua
 * hal sekaligus:
 *
 * 1. **Tahap pemrosesan** — daftar tahap yang memang dilalui mesin AI di server
 *    (membaca jawaban → menimbang sifat → dimensi → rasi bintang → arketipe).
 *    Tahap maju mengikuti waktu, dan tahap terakhir ditahan sampai server
 *    benar-benar menjawab, jadi tidak pernah "selesai" sebelum hasilnya ada.
 * 2. **Slide FAQ** — informasi ringan bergantian tampil supaya waktu tunggu
 *    terasa seperti bagian dari permainan, bukan jeda.
 */

/** Tahap yang ditampilkan; urutannya mengikuti alur analisis di server. */
const TAHAP = [
  "Membaca jawabanmu satu per satu",
  "Menimbang empat pasangan sifat",
  "Menghitung dimensi hidup & tujuan 90 hari",
  "Menyelaraskan dengan rasi bintangmu",
  "Menyusun arketipe & pesan pembuka",
];

/** Slide FAQ yang bergantian selama menunggu. */
const SLIDE = [
  {
    ikon: "🎯",
    judul: "Pilih bakatmu lebih dulu",
    isi: "Sebelum menjalankan misi, pilih bakat yang kamu butuhkan untuk melakukannya. Bakat memberi keunggulan nyata dan menambah hasil XP-mu.",
  },
  {
    ikon: "🔥",
    judul: "Jaga streak-mu tetap hidup",
    isi: "Selesaikan setidaknya satu misi Daily setiap hari. Streak yang panjang membuat perjalananmu naik lebih cepat.",
  },
  {
    ikon: "✨",
    judul: "Manfaatkan buff rasi bintangmu",
    isi: "Saat dimensi misi sama dengan dimensi rasi bintangmu, XP yang kamu terima bertambah. Susun misimu sesuai bintangmu.",
  },
  {
    ikon: "🏆",
    judul: "Raih peringkat 1",
    isi: "XP yang kamu kumpulkan menentukan posisimu di Hall of Fame. Misi Spesial memberi XP paling besar.",
  },
  {
    ikon: "🗣️",
    judul: "The Arbiter selalu siap",
    isi: "Ada yang mengganjal? Tanya The Arbiter kapan saja. Ia mengingat seluruh perjalananmu dan menjawab sesuai kondisimu.",
  },
  {
    ikon: "📓",
    judul: "Catat suasana hatimu",
    isi: "Jurnal suasana hati membantumu melihat pola emosi dari waktu ke waktu — bahan berharga untuk refleksi mingguan.",
  },
];

const JEDA_TAHAP = 2600; // ms antar tahap
const JEDA_SLIDE = 5200; // ms antar slide FAQ

export function LayarMenungguAI({
  galat,
  onCoba,
}: {
  galat: string | null;
  onCoba: () => void;
}) {
  const [tahap, setTahap] = useState(0);
  const [slide, setSlide] = useState(0);
  const [detik, setDetik] = useState(0);

  // Maju satu tahap tiap beberapa detik, berhenti di tahap terakhir.
  useEffect(() => {
    if (galat) return;
    const timer = window.setInterval(() => {
      setTahap((kini) => Math.min(kini + 1, TAHAP.length - 1));
    }, JEDA_TAHAP);
    return () => window.clearInterval(timer);
  }, [galat]);

  // Berganti slide FAQ.
  useEffect(() => {
    if (galat) return;
    const timer = window.setInterval(() => {
      setSlide((kini) => (kini + 1) % SLIDE.length);
    }, JEDA_SLIDE);
    return () => window.clearInterval(timer);
  }, [galat]);

  // Penghitung detik: menegaskan bahwa prosesnya benar-benar berjalan.
  useEffect(() => {
    if (galat) return;
    const timer = window.setInterval(() => setDetik((d) => d + 1), 1000);
    return () => window.clearInterval(timer);
  }, [galat]);

  if (galat) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="panel w-full p-6 text-center sm:p-8"
      >
        <p className="text-3xl" aria-hidden>
          ⚠️
        </p>
        <h1 className="mt-3 text-xl font-bold text-white">Analisis belum selesai</h1>
        <p className="mt-2 text-sm text-raga">{galat}</p>
        <p className="mt-3 text-xs text-mist">
          Jawabanmu sudah tersimpan, jadi kamu tidak perlu mengulang dari awal.
        </p>
        <Button size="lg" className="mt-6 w-full" onClick={onCoba}>
          Coba analisis lagi
        </Button>
      </motion.section>
    );
  }

  const sekarang = SLIDE[slide];

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="w-full space-y-4"
    >
      {/* ── Kartu proses AI ─────────────────────────────────────────────── */}
      <div className="panel panel-glow p-6 text-center sm:p-7">
        <motion.span
          className="mx-auto grid h-20 w-20 place-items-center rounded-3xl border border-arcana/40 bg-surface2/70 text-3xl text-aurum"
          animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.05, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          aria-hidden
        >
          ✦
        </motion.span>

        <h1 className="mt-5 text-xl font-bold text-white sm:text-2xl">
          The Arbiter sedang membaca jawabanmu…
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-mist">
          Ia menimbang sifat, dimensi hidup, dan rasi bintangmu untuk menentukan arketipe dan
          titik awal perjalananmu.
        </p>

        {/* Batang kemajuan: mendekati penuh tapi sengaja tidak menutup
            sebelum hasil dari server benar-benar tiba. */}
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-surface2">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-arcana to-aurum"
            initial={{ width: "6%" }}
            animate={{ width: `${Math.min(6 + tahap * 18, 92)}%` }}
            transition={{ duration: 0.9, ease: "easeOut" }}
          />
        </div>

        <ol className="mx-auto mt-5 max-w-sm space-y-2 text-left">
          {TAHAP.map((nama, i) => {
            const selesai = i < tahap;
            const aktif = i === tahap;
            return (
              <li key={nama} className="flex items-start gap-2.5 text-sm">
                <span
                  className={cn(
                    "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold",
                    selesai && "border-aurum bg-aurum text-void",
                    aktif && "border-arcana bg-arcana/25 text-aurum",
                    !selesai && !aktif && "border-line bg-surface2/60 text-mist/50",
                  )}
                  aria-hidden
                >
                  {selesai ? "✓" : i + 1}
                </span>
                <span
                  className={cn(
                    "transition-colors",
                    aktif ? "font-semibold text-white" : selesai ? "text-mist" : "text-mist/50",
                  )}
                >
                  {nama}
                  {aktif ? (
                    <motion.span
                      className="ml-1 inline-block"
                      animate={{ opacity: [0.2, 1, 0.2] }}
                      transition={{ duration: 1.1, repeat: Infinity }}
                      aria-hidden
                    >
                      …
                    </motion.span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ol>

        <p className="mt-5 text-xs text-mist/80">
          Sudah berjalan {detik} detik. Proses ini biasanya memakan 5–20 detik dan dikerjakan
          sepenuhnya di server Arutha — bukan masalah sinyal di perangkatmu.
        </p>
      </div>

      {/* ── Slide FAQ ───────────────────────────────────────────────────── */}
      <div className="panel overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-mist">
            Sambil menunggu
          </p>
          <span className="flex gap-1.5" aria-hidden>
            {SLIDE.map((s, i) => (
              <span
                key={s.judul}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === slide ? "w-4 bg-aurum" : "w-1.5 bg-line",
                )}
              />
            ))}
          </span>
        </div>

        <div className="relative min-h-[132px] px-5 py-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={sekarang.judul}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-start gap-3.5"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface2/80 text-xl" aria-hidden>
                {sekarang.ikon}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-white">{sekarang.judul}</p>
                <p className="mt-1 text-sm leading-relaxed text-mist">{sekarang.isi}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  );
}
