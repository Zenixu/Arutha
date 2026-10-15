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
 * Rasi bintang dan arketipe duduk paling atas, tepat di bawah judul: itu yang
 * membedakan satu karakter dari karakter lain, dan di dasar halaman ia
 * terlewat. Kalimat pengantar yang dulu menemaninya dihapus — isinya cuma
 * mengulang apa yang sudah terpampang ("level, pengalaman, dan lima dimensi")
 * tanpa menambah kabar satu pun.
 *
 * Urutan selebihnya menurut kepentingan: kartu identitas dan level, ringkasan
 * angka, bakat yang dimiliki, lima dimensi beserta perkembangannya, lalu
 * riwayat perubahan sebagai rincian paling akhir.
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
      </header>

      {/* Rasi bintang dan arketipe — sengaja paling atas, bukan di bawah. */}
      <IdentityPanel />

      {/* Satu kelompok: foto, nama, bio, level, dan rentetan hari. */}
      <KartuKarakter />

      {/* Empat angka pendukung dalam satu deretan, bukan empat kartu. */}
      <RingkasanKarakter initialHistory={history} />

      {/* Bakat yang dimiliki — sengaja di atas, bukan di bawah. */}
      <BakatRingkas initial={bakat} />

      {/* Radar (bentuk), bilah (angka), grafik (arah) — satu panel. */}
      <CharacterPanel initialStats={stats ?? undefined} initialHistory={history} showTrend />

      {/* Riwayat perubahan sebagai rincian terakhir. */}
      <CatatanPerkembangan initialHistory={history} />

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #74). */}
      <TutorialGate halaman="karakter" />
    </div>
  );
}
