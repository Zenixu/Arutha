import type { Metadata } from "next";
import { CompanionChat } from "@/components/companion-chat";
import { MentalCheck } from "@/components/mental-check";
import { TutorialGate } from "@/components/tutorial-tour";
import { fetchAiHistory } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Pendamping" };

export default async function CompanionPage() {
  // Di Android tidak ada render server — riwayat obrolan diambil di perangkat.
  const riwayat = NATIVE ? undefined : await fetchAiHistory(12);

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Pendamping</h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          The Arbiter menemanimu menyusun strategi, Soul Guard menemanimu mengelola perasaan.
          Tulis apa saja — keduanya menjawab di sini.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <CompanionChat initial={riwayat} />

        <div className="space-y-5">
          <MentalCheck />
        </div>
      </div>

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #73). */}
      <TutorialGate halaman="pendamping" />
    </div>
  );
}
