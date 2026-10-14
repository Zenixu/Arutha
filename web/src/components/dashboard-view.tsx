"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowRight, CalendarClock, CheckCircle2, Flame } from "lucide-react";
import { useEffect, useRef } from "react";
import { CharacterPanel } from "@/components/character-panel";
import { LevelCard } from "@/components/level-card";
import { QuestBoard } from "@/components/quest-board";
import { StreakCard } from "@/components/streak-card";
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
 * Tata letaknya sengaja tidak berupa kotak-kotak yang sama besar dari atas ke
 * bawah: ringkasan harian digabung menjadi satu jalur, lalu bagian level diberi
 * ruang lebih lebar daripada rentetan hari, sehingga mata punya urutan yang
 * jelas saat menuruni halaman.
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

  const daftar = quests ?? [];
  const running = daftar.filter((q) => q.status === "active").length;
  const waiting = daftar.filter((q) => q.status === "completed").length;
  const claimed = daftar.filter((q) => q.status === "claimed").length;

  const ringkasan = [
    { icon: CalendarClock, label: "Misi berjalan", value: running, tone: "text-arcana" },
    { icon: CheckCircle2, label: "Menunggu hadiah", value: waiting, tone: "text-ilmu" },
    { icon: Flame, label: "Misi diklaim", value: claimed, tone: "text-karma" },
  ];

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          {greeting()}, <span className="text-aurum">{namaTampil(me)}</span>
        </h1>
        <p className="mt-1 text-sm text-mist">
          Ini ringkasan perjalananmu hari ini. Kerjakan satu misi kecil saja — itu sudah cukup.
        </p>
      </header>

      {/* Ringkasan harian: satu jalur berbagi, bukan tiga kotak yang sama.
          Ikon dan angkanya dibuat kecil supaya jalur ini tidak memakan tinggi
          halaman — angkanya tetap yang paling menonjol. */}
      <section
        className="panel anim-rise flex flex-col divide-y divide-line sm:flex-row sm:divide-x sm:divide-y-0"
        data-tour="ringkasan"
      >
        {ringkasan.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex flex-1 items-center gap-3 px-4 py-3">
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/5 ${item.tone}`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-lg leading-none font-bold text-white">
                  {quests ? item.value : "—"}
                </p>
                <p className="mt-1 truncate text-xs text-mist">{item.label}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Level mendapat ruang lebih lebar daripada rentetan hari. */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div data-tour="level">
          <LevelCard />
        </div>
        <div data-tour="streak">
          <StreakCard />
        </div>
      </div>

      <TarotCard initial={awalTarot} />

      <div data-tour="dimensi">
        <CharacterPanel initialStats={stats ?? me.character} />
      </div>

      <section className="space-y-4" data-tour="misi">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">Misi untukmu</h2>
          <Link
            href="/quests"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-aurum transition hover:gap-2.5"
          >
            Lihat semua misi <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <QuestBoard initial={awalQuests} limit={6} />
      </section>

      <TutorialGate />
    </div>
  );
}
