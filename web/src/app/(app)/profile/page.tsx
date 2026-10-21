import type { Metadata } from "next";
import { ProfileView } from "@/components/profile/profile-view";
import { TutorialGate } from "@/components/tutorial-tour";
import { fetchStats, fetchStatsHistory, fetchTalents } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Karakter" };

/**
 * Halaman Karakter.
 *
 * Menggunakan tata letak Character Sheet modern yang terpadu:
 * - Hero Card: Avatar beraksen level, nama, arketipe & rasi, bilah XP, serta ringkasan angka kunci.
 * - Navigasi Tab bersih: Status & Dimensi vs Riwayat & Tren agar tidak membebani layar (terutama di mobile/tablet).
 * - Tetap terhubung 100% dengan TutorialGate (data-tour target).
 */
export default async function ProfilePage() {
  // Di Android tidak ada render server — data diambil di perangkat.
  const [stats, history, bakat] = NATIVE
    ? [undefined, undefined, undefined]
    : await Promise.all([fetchStats(), fetchStatsHistory(60), fetchTalents()]);

  return (
    <div className="space-y-6">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Karakter</h1>
        <p className="mt-1 text-xs text-mist sm:text-sm">Lembar status, potensi, dan perkembangan jiwamu</p>
      </header>

      <ProfileView
        initialStats={stats ?? undefined}
        initialHistory={history}
        initialTalents={bakat}
      />

      {/* Perkenalan halaman ini, muncul sekali saja */}
      <TutorialGate halaman="karakter" />
    </div>
  );
}

