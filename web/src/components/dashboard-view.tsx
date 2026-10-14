"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { CharacterPanel } from "@/components/character-panel";
import { QuestBoard } from "@/components/quest-board";
import { SummaryPanel } from "@/components/summary-panel";
import { TarotCard } from "@/components/tarot-card";
import { TutorialGate } from "@/components/tutorial-tour";
import { useMe } from "@/hooks/use-me";
import { useQuests } from "@/hooks/use-quests";
import { useStats } from "@/hooks/use-stats";
import { namaTampil } from "@/lib/identity";
import type { CharacterStats, Quest, TarotHariIni } from "@/lib/types";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

/**
 * Isi dashboard. Di web seluruh datanya sudah tersedia dari render server
 * (tanpa layar tunggu); di Android data yang belum ada diambil di perangkat.
 *
 * Urutannya mengikuti apa yang perlu dilakukan pengguna: sapaan singkat →
 * satu panel ringkasan (level, XP, rentetan, tiga angka misi) → kartu tarot
 * harian → misi yang bisa dikerjakan sekarang → lima dimensi. Misi selesai dan
 * diklaim tidak lagi tampil sebagai kartu penuh, melainkan baris riwayat di
 * dalam bagian misi.
 */
export function DashboardView({
  quests: awalQuests,
  stats: awalStats,
  tarot: awalTarot,
}: {
  quests?: Quest[];
  stats?: CharacterStats;
  tarot?: TarotHariIni | null;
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
        <Link href="/login" className="font-semibold text-aurum hover:underline">
          masuk kembali
        </Link>
        .
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          {greeting()}, {namaTampil(me)}
        </h1>
        <p className="mt-1 text-sm text-mist">
          Kerjakan satu misi kecil saja hari ini — itu sudah cukup.
        </p>
      </header>

      <SummaryPanel quests={quests} />

      <TarotCard initial={awalTarot} />

      <section className="space-y-3" data-tour="misi">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white">Misi untukmu</h2>
          <Link
            href="/quests"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-aurum transition hover:gap-2.5"
          >
            Lihat semua misi <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <QuestBoard initial={awalQuests} limit={6} />
      </section>

      <div data-tour="dimensi">
        <CharacterPanel initialStats={stats ?? me.character} />
      </div>

      <TutorialGate halaman="dashboard" />
    </div>
  );
}
