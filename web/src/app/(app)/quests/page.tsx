import type { Metadata } from "next";
import { BuatMisiAI } from "@/components/quests/buat-misi-ai";
import { MisiSpesialPengguna } from "@/components/quests/misi-spesial-pengguna";
import { QuestsView } from "@/components/quests/quests-view";
import { TutorialGate } from "@/components/tutorial-tour";
import { Term } from "@/components/ui/term";
import { fetchQuests } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Misi" };

export default async function QuestsPage() {
  // Di Android tidak ada render server — daftar misi diambil di perangkat.
  const quests = NATIVE ? undefined : await fetchQuests();

  return (
    <div className="space-y-4">
      <header className="anim-rise">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Misi</h1>
          {/* Di ponsel aksi sekunder ini berdiri di baris judul supaya baris
              saringan bisa memakai lebar penuh; di layar lebar ia kembali ke
              baris saringan (lihat `QuestsView`). Deskripsi di bawahnya tetap
              selebar halaman. */}
          <BuatMisiAI className="sm:hidden" tour="misi-ai" />
        </div>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Setiap misi memberi <Term name="xp" /> dan menaikkan satu dimensimu — selesaikan, lalu
          klaim hadiahnya.
        </p>
      </header>

      <QuestsView initial={quests} />

      {/* Misi buatan admin — alur terpisah dari misi harian/mingguan karena
          penyelesaiannya diputus manusia, bukan AI. Komponen menyembunyikan
          dirinya sendiri kalau tidak ada misi spesial yang aktif. */}
      <MisiSpesialPengguna />

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #74). */}
      <TutorialGate halaman="misi" />
    </div>
  );
}
