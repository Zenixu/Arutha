import type { Metadata } from "next";

import { DashboardView } from "@/components/dasbor/dashboard-view";
import {
  fetchLeaderboard,
  fetchQuests,
  fetchStats,
  fetchStatsHistory,
  fetchTalents,
  fetchTarotHariIni,
} from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  // Di Android tidak ada render server — dashboard mengambil datanya sendiri
  // di perangkat (lihat `DashboardView`).
  //
  // Keadaan bakat ikut diambil supaya ajakan memilih bakat muncul bersama
  // halaman, bukan menyusul sesaat setelahnya (yang membuat isi beranda
  // bergeser ke bawah).
  const [quests, stats, history, tarot, bakat, peringkat] = NATIVE
    ? [undefined, undefined, undefined, undefined, undefined, undefined]
    : await Promise.all([
        fetchQuests(),
        fetchStats(),
        fetchStatsHistory(60),
        fetchTarotHariIni(),
        fetchTalents(),
        fetchLeaderboard("level"),
      ]);

  return (
    <DashboardView
      quests={quests}
      stats={stats ?? undefined}
      history={history}
      tarot={tarot}
      bakat={bakat}
      peringkat={peringkat}
    />
  );
}
