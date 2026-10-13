import type { Metadata } from "next";
import { QuestsView } from "@/components/quests-view";
import { Term } from "@/components/ui/term";
import { fetchQuests } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Misi" };

export default async function QuestsPage() {
  // Di Android tidak ada render server — daftar misi diambil di perangkat.
  const quests = NATIVE ? undefined : await fetchQuests();

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Misi</h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Setiap misi memberi <Term name="xp" /> dan menaikkan salah satu dimensimu. Selesaikan misi,
          lalu tekan <span className="font-medium text-white">Klaim hadiah</span> untuk mengumpulkan
          poinnya.
        </p>
      </header>

      <QuestsView initial={quests} />
    </div>
  );
}
