import type { Metadata } from "next";
import { CharacterPanel } from "@/components/character-panel";
import { LevelCard } from "@/components/level-card";
import { fetchMe, fetchStats, fetchStatsHistory } from "@/lib/api-server";
import { formatDate, formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Karakter" };

export default async function ProfilePage() {
  const [me, stats, history] = await Promise.all([
    fetchMe(),
    fetchStats(),
    fetchStatsHistory(60),
  ]);

  if (!me) return null;

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Karakter</h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Perkembanganmu sebagai sebuah karakter: level, pengalaman, dan lima dimensi kehidupan.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <LevelCard />

        <div className="panel p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-white">Ringkasan</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs uppercase tracking-wider text-mist">Username</dt>
              <dd className="mt-1 truncate text-sm font-medium text-white">{me.username}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-mist">Total XP</dt>
              <dd className="mt-1 text-sm font-medium text-white">{formatNumber(me.xp)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-mist">Level</dt>
              <dd className="mt-1 text-sm font-medium text-white">{me.level}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-mist">Streak</dt>
              <dd className="mt-1 text-sm font-medium text-white">{me.streak} hari</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs uppercase tracking-wider text-mist">Catatan perkembangan</dt>
              <dd className="mt-1 text-sm font-medium text-white">
                {history.length > 0
                  ? `${history.length} titik data · terbaru ${formatDate(history[0].created_at)}`
                  : "Belum ada perubahan tercatat"}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <CharacterPanel
        initialStats={stats ?? me.character}
        initialHistory={history}
        showTrend
      />
    </div>
  );
}
