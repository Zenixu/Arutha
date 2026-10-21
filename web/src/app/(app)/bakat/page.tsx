import type { Metadata } from "next";

import { TalentView } from "@/components/profile/talent-gacha";
import { TutorialGate } from "@/components/tutorial-tour";
import { fetchTalents } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Bakat" };

export default async function BakatPage() {
  // Keadaan undian diambil di server supaya halaman langsung terisi saat
  // dikirim — tidak ada layar tunggu di peramban. Di Android tidak ada render
  // server, jadi undiannya diambil di perangkat.
  const talents = NATIVE ? undefined : await fetchTalents();

  return (
    <>
      <TalentView initial={talents} />

      {/* Perkenalan halaman ini, muncul sekali saja (keputusan #74).
          Halaman Bakat pertama kali dibuka justru tepat setelah naik level —
          di situlah undiannya terbuka — jadi penjelasan tiga kartu dan satu
          kali tukar datang persis saat aturannya mulai berlaku. */}
      <TutorialGate halaman="bakat" />
    </>
  );
}
