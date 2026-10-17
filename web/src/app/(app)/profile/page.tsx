import type { Metadata } from "next";
import { BakatRingkas } from "@/components/profile/bakat-ringkas";
import { CharacterPanel, PanelPerkembangan } from "@/components/profile/character-panel";
import { CatatanPerkembangan, KartuKarakter, RingkasanKarakter } from "@/components/profile/profile-cards";
import { IdentityPanel } from "@/components/profile/profile-summary";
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

      {/* Tiga kolom seperti referensi. Tiap kolom menumpuk kartunya sendiri
          (bukan kisi yang memaksa semua kartu di satu baris sama tinggi), jadi
          tidak ada rongga kosong di dalam kartu. Kartunya dibagi supaya tinggi
          ketiga kolom berimbang. Identitas tetap paling atas supaya masih
          terbaca tepat di bawah judul (#77). */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <IdentityPanel />
          <KartuKarakter />
          <BakatRingkas initial={bakat} />
        </div>

        <div className="space-y-4">
          <RingkasanKarakter initialHistory={history} />
          <CharacterPanel initialStats={stats ?? undefined} />
        </div>

        <div className="space-y-4">
          <CatatanPerkembangan initialHistory={history} />
          <PanelPerkembangan initialHistory={history} />
        </div>
      </div>

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #74). */}
      <TutorialGate halaman="karakter" />
    </div>
  );
}
