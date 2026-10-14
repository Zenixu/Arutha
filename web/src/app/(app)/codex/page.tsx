import type { Metadata } from "next";
import { CodexView } from "@/components/codex-view";
import { TutorialGate } from "@/components/tutorial-tour";
import { fetchCodex } from "@/lib/api-server";

export const metadata: Metadata = { title: "Codex" };

export default async function CodexPage({
  searchParams,
}: {
  searchParams: Promise<{ bagian?: string }>;
}) {
  // Isi Codex sama untuk semua orang, jadi sudah tersedia saat halaman dikirim
  // — tidak ada layar tunggu di peramban.
  // `?bagian=glosarium` dipakai tautan dari halaman lain (mis. Pengaturan) supaya
  // pembaca langsung sampai ke bagian yang dimaksud.
  const [{ bagian }, codex] = await Promise.all([searchParams, fetchCodex()]);
  return (
    <>
      <CodexView initial={codex} bagian={bagian} />

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #74). */}
      <TutorialGate halaman="codex" />
    </>
  );
}
