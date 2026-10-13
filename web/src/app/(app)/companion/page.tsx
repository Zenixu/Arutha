import type { Metadata } from "next";
import { AiStatusPanel } from "@/components/ai-status-panel";
import { CompanionChat } from "@/components/companion-chat";
import { MentalCheck } from "@/components/mental-check";
import { fetchAiHistory, fetchAiStatus } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Pendamping" };

export default async function CompanionPage() {
  // Di Android tidak ada render server — riwayat dan keadaan mesin AI
  // diambil di perangkat oleh masing-masing komponen.
  const [riwayat, status] = NATIVE
    ? [undefined, undefined]
    : await Promise.all([fetchAiHistory(12), fetchAiStatus()]);

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Pendamping</h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          The Arbiter menemanimu menyusun strategi, Soul Guard menemanimu mengelola perasaan.
          Keduanya berjalan di server — kunci AI tidak pernah menyentuh perambanmu.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <CompanionChat initial={riwayat} status={status} />

        <div className="space-y-5">
          <MentalCheck />
          <AiStatusPanel status={status} />
        </div>
      </div>
    </div>
  );
}
