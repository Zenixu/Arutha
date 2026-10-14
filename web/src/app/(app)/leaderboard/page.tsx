import type { Metadata } from "next";
import { LeaderboardView } from "@/components/leaderboard-view";
import { TutorialGate } from "@/components/tutorial-tour";
import { Term } from "@/components/ui/term";
import { fetchLeaderboard } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Papan Peringkat" };

export default async function LeaderboardPage() {
  // Di Android tidak ada render server — papan peringkat diambil di perangkat.
  const papan = NATIVE ? undefined : await fetchLeaderboard("level");

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Papan Peringkat</h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Lihat posisimu di antara seluruh peserta. Urutan bisa dilihat dari <Term name="xp" />{" "}
          (kategori Level) maupun dari tiap dimensi karakter. Selesaikan misi dan sertakan buktinya
          untuk terus naik.
        </p>
      </header>

      <LeaderboardView initial={papan} />

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #74). */}
      <TutorialGate halaman="peringkat" />
    </div>
  );
}
