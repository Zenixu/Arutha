import type { Metadata } from "next";
import { CharacterPanel } from "@/components/character-panel";
import { LevelCard } from "@/components/level-card";
import { IdentityPanel, ProfileSummary } from "@/components/profile-summary";
import { fetchStats, fetchStatsHistory } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Karakter" };

export default async function ProfilePage() {
  // Di Android tidak ada render server — data diambil di perangkat.
  const [stats, history] = NATIVE
    ? [undefined, undefined]
    : await Promise.all([fetchStats(), fetchStatsHistory(60)]);

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Karakter</h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Perkembanganmu sebagai sebuah karakter: level, pengalaman, dan lima dimensi kehidupan.
        </p>
      </header>

      <IdentityPanel />

      <div className="grid gap-4 lg:grid-cols-2">
        <LevelCard />
        <ProfileSummary initialHistory={history} />
      </div>

      <CharacterPanel initialStats={stats ?? undefined} initialHistory={history} showTrend />
    </div>
  );
}
