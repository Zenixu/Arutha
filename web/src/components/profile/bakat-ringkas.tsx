"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { api } from "@/lib/api-client";
import type { TalentState } from "@/lib/types";

/** Nama tingkat kelangkaan dalam bahasa Indonesia. */
const NAMA_LANGKA: Record<string, string> = {
  common: "Umum",
  uncommon: "Agak langka",
  rare: "Langka",
  epic: "Epik",
  legendary: "Legendaris",
};

/**
 * Ringkasan bakat di halaman Karakter.
 *
 * Hanya menampilkan nama, tingkat, dan satu baris keterangan — rincian penuh
 * beserta undiannya ada di halaman Bakat. Halaman Karakter sudah panjang, jadi
 * bagian ini sengaja dibuat seringkas mungkin dan hanya menautkan ke sana.
 */
export function BakatRingkas({ initial }: { initial?: TalentState | null }) {
  const { data } = useQuery({
    queryKey: ["talents"],
    queryFn: () => api.talents(),
    initialData: initial ?? undefined,
    staleTime: 30_000,
  });

  if (!data) return null;

  const { dimiliki, jatah, kartu, batas } = data;
  const adaKartu = (kartu?.length ?? 0) > 0;
  const adaUndian = jatah.sisa > 0 || adaKartu;

  return (
    <section className="panel anim-rise overflow-hidden" data-tour="karakter-bakat">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5 lg:px-6">
        <span className="text-[11px] font-semibold tracking-wide text-mist uppercase">Bakat</span>
        <span className="text-xs text-mist">
          {dimiliki.length > 0 ? `${dimiliki.length} dari ${batas} dimiliki` : "belum ada"}
          {adaKartu ? " · 3 kartu menunggu" : adaUndian ? ` · ${jatah.sisa} undian menunggu` : ""}
        </span>
      </div>

      {dimiliki.length === 0 ? (
        <p className="px-5 py-5 text-sm leading-relaxed text-mist lg:px-6">
          Belum ada bakat. Bakat pertama bisa diundi saat kamu naik ke level 2.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {dimiliki.slice(0, 4).map((t) => (
            <li
              key={t.id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3 lg:px-6"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-white">{t.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-mist">{t.desc}</p>
              </div>
              <span className="text-[11px] tracking-wide text-mist uppercase">
                {NAMA_LANGKA[(t.rarity ?? "").toLowerCase()] ?? t.rarity}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t border-line px-5 py-3 lg:px-6">
        <Link
          href="/bakat"
          className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-arcana transition-all hover:gap-2.5"
        >
          {adaUndian ? "Undi bakat" : "Lihat semua bakat"} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
