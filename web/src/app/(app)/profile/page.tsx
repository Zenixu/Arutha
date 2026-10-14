import type { Metadata } from "next";
import { CharacterPanel } from "@/components/character-panel";
import {
  CatatanPerkembangan,
  KartuAngkaKarakter,
  KartuKarakter,
} from "@/components/profile-cards";
import { IdentityPanel } from "@/components/profile-summary";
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

      {/* Kartu utama: identitas + level + rentetan hari dalam satu tampilan. */}
      <KartuKarakter />

      {/* Deretan angka ringkas. */}
      <KartuAngkaKarakter initialHistory={history} />

      <IdentityPanel />

      <CharacterPanel initialStats={stats ?? undefined} initialHistory={history} showTrend />

      <CatatanPerkembangan initialHistory={history} />
    </div>
  );
}
