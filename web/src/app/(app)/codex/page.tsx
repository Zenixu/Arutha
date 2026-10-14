import type { Metadata } from "next";
import { CodexView } from "@/components/codex-view";
import { TutorialGate } from "@/components/tutorial-tour";
import { fetchCodex } from "@/lib/api-server";

export const metadata: Metadata = { title: "Codex" };

export default async function CodexPage() {
  // Isi Codex sama untuk semua orang, jadi sudah tersedia saat halaman dikirim
  // — tidak ada layar tunggu di peramban.
  const codex = await fetchCodex();
  return (
    <>
      <CodexView initial={codex} />

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #74). */}
      <TutorialGate halaman="codex" />
    </>
  );
}
