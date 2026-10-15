import type { Metadata } from "next";

import { TalentView } from "@/components/talent-gacha";
import { fetchTalents } from "@/lib/api-server";

export const metadata: Metadata = { title: "Bakat" };

export default async function BakatPage() {
  // Keadaan undian diambil di server supaya halaman langsung terisi saat
  // dikirim — tidak ada layar tunggu di peramban.
  const talents = await fetchTalents();

  return <TalentView initial={talents} />;
}
