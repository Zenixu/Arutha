import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, CheckCircle2, Flame } from "lucide-react";
import { CharacterPanel } from "@/components/character-panel";
import { LevelCard } from "@/components/level-card";
import { QuestBoard } from "@/components/quest-board";
import { StreakCard } from "@/components/streak-card";
import { fetchMe, fetchQuests, fetchStats } from "@/lib/api-server";

export const metadata: Metadata = { title: "Dashboard" };

function greeting() {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

export default async function DashboardPage() {
  const [me, quests, stats] = await Promise.all([fetchMe(), fetchQuests(), fetchStats()]);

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

  const running = quests.filter((q) => q.status === "active").length;
  const waiting = quests.filter((q) => q.status === "completed").length;
  const claimed = quests.filter((q) => q.status === "claimed").length;

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          {greeting()}, <span className="gold-text">{me.username}</span>
        </h1>
        <p className="mt-1 text-sm text-mist">
          Ini ringkasan perjalananmu hari ini. Kerjakan satu misi kecil saja — itu sudah cukup.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: CalendarClock, label: "Misi berjalan", value: running, tone: "text-arcana" },
          { icon: CheckCircle2, label: "Menunggu hadiah", value: waiting, tone: "text-ilmu" },
          { icon: Flame, label: "Misi diklaim", value: claimed, tone: "text-karma" },
        ].map((item, index) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="panel anim-rise flex items-center gap-3 p-4"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/5 ${item.tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xl font-bold text-white">{item.value}</p>
                <p className="text-xs text-mist">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <LevelCard />
        <StreakCard />
      </div>

      <CharacterPanel initialStats={stats ?? me.character} />

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">Misi untukmu</h2>
          <Link
            href="/quests"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-aurum transition hover:gap-2.5"
          >
            Lihat semua misi <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <QuestBoard initial={quests} limit={6} />
      </section>
    </div>
  );
}
