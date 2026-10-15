import type { Metadata } from "next";
import { BakatRingkas } from "@/components/bakat-ringkas";
import { CharacterPanel } from "@/components/character-panel";
import { CatatanPerkembangan, KartuKarakter, RingkasanKarakter } from "@/components/profile-cards";
import { IdentityPanel } from "@/components/profile-summary";
import { TutorialGate } from "@/components/tutorial-tour";
import { fetchStats, fetchStatsHistory, fetchTalents } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Karakter" };

/**
 * Halaman Karakter.
 *
 * Urutannya menurut kepentingan: identitas dan level, ringkasan angka, lima
 * dimensi beserta perkembangannya, lalu rasi/arketipe dan riwayat perubahan
 * sebagai rincian. Judul halaman tidak lagi diikuti deskripsi panjang yang
 * mengulang isi kartu di bawahnya.
 */
export default async function ProfilePage() {
  // Di Android tidak ada render server — data diambil di perangkat.
  const [stats, history, bakat] = NATIVE
    ? [undefined, undefined, undefined]
    : await Promise.all([fetchStats(), fetchStatsHistory(60), fetchTalents()]);

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Karakter</h1>
        <p className="mt-1 text-sm text-mist">Level, pengalaman, dan lima dimensi kehidupanmu.</p>
      </header>

      {/* Satu kelompok: avatar, nama, level, dan rentetan hari. */}
      <KartuKarakter />

      {/* Empat angka pendukung dalam satu deretan, bukan empat kartu. */}
      <RingkasanKarakter initialHistory={history} />

      {/* Radar (bentuk), bilah (angka), grafik (arah) — satu panel. */}
      <CharacterPanel initialStats={stats ?? undefined} initialHistory={history} showTrend />

      {/* Rasi bintang dan arketipe, ringkas dengan penjelasan yang bisa dibuka. */}
      <IdentityPanel />

      {/* Bakat yang dimiliki — ringkas; undiannya di halaman Bakat. */}
      <BakatRingkas initial={bakat} />

      {/* Riwayat perubahan sebagai rincian terakhir. */}
      <CatatanPerkembangan initialHistory={history} />

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #74). */}
      <TutorialGate halaman="karakter" />
    </div>
  );
}
