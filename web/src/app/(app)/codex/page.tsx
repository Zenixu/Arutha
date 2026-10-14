import type { Metadata } from "next";
import { CodexView } from "@/components/codex-view";
import { fetchCodex } from "@/lib/api-server";

export const metadata: Metadata = { title: "Codex" };

export default async function CodexPage() {
  // Isi Codex sama untuk semua orang, jadi sudah tersedia saat halaman dikirim
  // — tidak ada layar tunggu di peramban.
  const codex = await fetchCodex();
  return <CodexView initial={codex} />;
}
