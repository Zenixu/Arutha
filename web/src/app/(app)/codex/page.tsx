import type { Metadata } from "next";
import { CodexView } from "@/components/codex-view";
import { TutorialGate } from "@/components/tutorial-tour";
import { fetchCodex } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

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
  // Di Android tidak ada render server: Codex diambil di perangkat dan
  // `?bagian=` dibaca dari alamat halaman oleh `CodexView`.
  const codex = NATIVE ? undefined : await fetchCodex();
  const bagian = NATIVE ? undefined : (await searchParams).bagian;
  return (
    <>
      <CodexView initial={codex} bagian={bagian} />

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #74). */}
      <TutorialGate halaman="codex" />
    </>
  );
}
