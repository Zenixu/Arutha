import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard-view";
import { fetchQuests, fetchStats } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  // Di Android tidak ada render server — dashboard mengambil datanya sendiri
  // di perangkat (lihat `DashboardView`).
  const [quests, stats] = NATIVE
    ? [undefined, undefined]
    : await Promise.all([fetchQuests(), fetchStats()]);

  return <DashboardView quests={quests} stats={stats ?? undefined} />;
}
