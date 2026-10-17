import type { Metadata } from "next";
import { SusunanPendamping } from "@/components/companion/companion-layout";
import { TutorialGate } from "@/components/tutorial-tour";
import { fetchAiHistory } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Pendamping" };

export default async function CompanionPage() {
  // Di Android tidak ada render server — riwayat obrolan diambil di perangkat.
  const riwayat = NATIVE ? undefined : await fetchAiHistory(12);

  return (
    <>
      {/* Judul halaman hanya muncul di layar lebar. Di ponsel, halaman ini
          langsung dibuka oleh pemilih pendamping: judul dan paragraf
          pengantarnya memakan sepertiga layar tanpa menambah apa pun, dan
          percakapanlah yang seharusnya mendapat ruang itu. */}
      <header className="anim-rise mb-5 hidden lg:block">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Pendamping</h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          The Arbiter menemanimu menyusun strategi, Soul Guard menemanimu mengelola perasaan.
          Tulis apa saja, keduanya menjawab di sini.
        </p>
      </header>

      <SusunanPendamping riwayat={riwayat} />

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #74). */}
      <TutorialGate halaman="pendamping" />
    </>
  );
}
