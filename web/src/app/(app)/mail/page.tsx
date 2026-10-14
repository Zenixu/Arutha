import type { Metadata } from "next";
import { MailView } from "@/components/mail-view";
import { fetchMail } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Kotak Surat" };

export default async function MailPage() {
  // Di Android tidak ada render server — kotak surat diambil di perangkat.
  const kotak = NATIVE ? undefined : await fetchMail();

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Kotak Surat</h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Tempat Arutha dan admin mengirim kabar: surat sambutan, pengingat misi, dan
          pengumuman turnamen. Surat yang belum dibaca ditandai kuning.
        </p>
      </header>

      <MailView initial={kotak} />
    </div>
  );
}
