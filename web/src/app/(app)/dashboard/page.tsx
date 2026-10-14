import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard-view";
import { fetchQuests, fetchStats, fetchTarotHariIni } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  // Di Android tidak ada render server — dashboard mengambil datanya sendiri
  // di perangkat (lihat `DashboardView`).
  const [quests, stats, tarot] = NATIVE
    ? [undefined, undefined, undefined]
    : await Promise.all([fetchQuests(), fetchStats(), fetchTarotHariIni()]);

  return <DashboardView quests={quests} stats={stats ?? undefined} tarot={tarot} />;
}
