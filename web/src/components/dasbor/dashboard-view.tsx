"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { AjakanBakat } from "@/components/dasbor/ajakan-bakat";
import { PitaRingkasan } from "@/components/dasbor/pita-ringkasan";
import { RelDasbor } from "@/components/dasbor/rel-dasbor";
import { TarotHarian } from "@/components/dasbor/tarot-harian";
import { RentetanHari } from "@/components/dasbor/rentetan-hari";
import { LeaderboardView } from "@/components/leaderboard-view";
import { QuestBoard } from "@/components/quests/quest-board";
import { TutorialGate } from "@/components/tutorial-tour";
import { useMe } from "@/hooks/use-me";
import { useQuests } from "@/hooks/use-quests";
import { useStats } from "@/hooks/use-stats";
import { namaTampil } from "@/lib/identity";
import type {
  CharacterStats,
  Leaderboard,
  Quest,
  StatHistoryEntry,
  TalentState,
  TarotHariIni,
} from "@/lib/types";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

function tanggalHariIni() {
  const kini = new Date();
  return {
    hari: new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(kini),
    tanggal: new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(kini),
  };
}

/**
 * Isi dashboard. Di web seluruh datanya sudah tersedia dari render server
 * (tanpa layar tunggu); di Android data yang belum ada diambil di perangkat.
 *
 * Susunannya mengikuti alur kerja pengguna, tetapi dalam bentuk dua kolom:
 *
 *   1. sapaan singkat + tanggal,
 *   2. jalur instrumen — cincin level, penggaris XP, tiga angka misi, ticker,
 *   3. kolom utama: misi yang bisa dikerjakan sekarang, sebagai baris;
 *      rel kanan: lima dimensi. Bacaan tarot duduk di dasar bagian misi.
 *
 * Dua kolom dipakai justru supaya halaman ini TIDAK menjadi tumpukan kartu
 * seragam dari atas ke bawah — misi tampil sebagai baris, dan angka-angka
 * pendamping pindah ke rel di sampingnya.
 */
export function DashboardView({
  quests: awalQuests,
  stats: awalStats,
  history: awalHistory = [],
  tarot: awalTarot,
  bakat: awalBakat,
  peringkat: awalPeringkat,
}: {
  quests?: Quest[];
  stats?: CharacterStats;
  history?: StatHistoryEntry[];
  tarot?: TarotHariIni | null;
  bakat?: TalentState | null;
  peringkat?: Leaderboard | null;
}) {
  const { data: me } = useMe();
  const { data: quests } = useQuests(awalQuests);
  const { data: stats } = useStats(awalStats);
  const qc = useQueryClient();

  // Server menandai misi harian yang terlewat (dan menurunkan dimensinya) saat
  // daftar misi dibaca. Karena daftar misi dan statistik diambil bersamaan saat
  // halaman dimuat, statistik bisa saja terbaca sesaat SEBELUM penurunannya
  // terjadi — jadi di sini statistiknya disegarkan sekali bila memang ada misi
  // yang terlewat. Dijaga agar hanya berjalan sekali per kunjungan.
  const sudahSegarkan = useRef(false);
  useEffect(() => {
    if (sudahSegarkan.current || !quests) return;
    if (!quests.some((q) => q.status === "expired")) return;
    sudahSegarkan.current = true;
    void qc.invalidateQueries({ queryKey: ["stats"] });
    void qc.invalidateQueries({ queryKey: ["stats-history"] });
  }, [quests, qc]);

  if (!me) {
    return (
      <div className="panel p-6 text-sm text-mist">
        Sesi kamu berakhir. Silakan{" "}
        <Link href="/login" className="font-semibold text-arcana hover:underline">
          masuk kembali
        </Link>
        .
      </div>
    );
  }

  const daftar = quests ?? [];
  const berjalan = daftar.filter((q) => q.status === "active").length;
  const menunggu = daftar.filter((q) => q.status === "completed").length;
  const { hari, tanggal } = tanggalHariIni();

  return (
    <div>
      <header className="anim-rise flex flex-col items-start gap-3 pb-4 min-[880px]:flex-row min-[880px]:items-end min-[880px]:justify-between min-[880px]:gap-6 min-[880px]:pt-3 min-[880px]:pb-6">
        <div className="min-w-0">
          <h1 className="text-[21px] leading-tight font-medium tracking-[-.018em] text-white sm:text-2xl">
            {greeting()}, {namaTampil(me)}
          </h1>
          <p className="mt-1.5 max-w-[48ch] text-[13px] text-mist">
            Kerjakan satu misi kecil saja hari ini — itu sudah cukup.
          </p>
        </div>
        {/* Rentetan hari menempel pada hari & tanggal, dipisah garis rambut —
            bukan lagi satu blok tersendiri di rel kanan (permintaan pemilik
            produk). */}
        <div className="flex min-w-0 flex-col items-start gap-2 min-[880px]:flex-row min-[880px]:items-center min-[880px]:justify-end min-[880px]:gap-3.5">
          <RentetanHari className="min-[880px]:flex-nowrap" />
          <span aria-hidden className="hidden h-8 w-px shrink-0 bg-line min-[880px]:block" />
          <p className="shrink-0 text-[11px] leading-[1.75] text-mist min-[880px]:text-right">
            <span className="block tracking-[.12em] uppercase">{hari}</span>
            <span className="block tabular-nums">{tanggal}</span>
          </p>
        </div>
      </header>

      <PitaRingkasan quests={quests} history={awalHistory} />

      <AjakanBakat initial={awalBakat} />

      <div className="grid grid-cols-1 gap-9 pt-8 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-12">
        <section className="min-w-0" data-tour="misi">
          <div className="flex h-auto flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5 lg:h-[38px] lg:flex-nowrap lg:pb-0">
            <h2 className="text-base font-medium tracking-[-.01em] text-white">Misi untukmu</h2>
            {/* Tidak ada lagi tautan "Lihat semua misi": Misi sudah jadi tab
                sendiri di bilah bawah (Android) dan butir menu di bilah atas
                (web), jadi tautan ini jalan kedua menuju halaman yang sama.
                Angka berjalan/menunggu tetap, karena di sinilah ia terbaca
                sekilas tanpa berpindah halaman. */}
            <span className="text-[11px] text-mist">
              <b className="font-medium text-white">{berjalan}</b> berjalan ·{" "}
              <b className="font-medium text-white">{menunggu}</b> menunggu
            </span>
          </div>

          <div className="mt-6">
            <QuestBoard initial={awalQuests} limit={6} layout="cincin" />
          </div>

        </section>

        <RelDasbor stats={stats ?? me.character} history={awalHistory} />
      </div>

      {/* Bacaan tarot jadi pita selebar halaman di bawah grid. Di dalam kolom
          misi (726 px) ia hanya bisa memakai 680 px, dan separuh kanannya
          kosong karena rel di sebelahnya sudah habis lebih tinggi. */}
      <div className="mt-11">
        <TarotHarian initial={awalTarot} />
      </div>

      {/* Peringkat menempel di sini, bukan di halaman sendiri.
          Dulu ia punya butir menu terpisah, dan halaman itu nyaris kosong:
          satu papan, satu tab, tanpa apa pun yang bisa dikerjakan. Karena
          menu bawah hanya muat lima tab, papannya dipindah ke Dasbor —
          dan tidak ada lagi jalan kedua menuju halaman yang sama. */}
      <section className="mt-12" aria-labelledby="judul-peringkat">
        <div className="flex h-[38px] items-center border-b border-line">
          <h2 id="judul-peringkat" className="text-base font-medium tracking-[-.01em] text-white">
            Peringkat
          </h2>
        </div>
        <div className="mt-6">
          <LeaderboardView initial={awalPeringkat} />
        </div>
      </section>

      <TutorialGate halaman="dashboard" />
    </div>
  );
}
