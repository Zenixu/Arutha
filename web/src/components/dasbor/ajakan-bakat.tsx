"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { api } from "@/lib/api-client";
import type { TalentState } from "@/lib/types";

/**
 * Ajakan memilih bakat di beranda.
 *
 * Muncul hanya saat ada yang perlu diputuskan: roll yang belum dipakai, atau
 * kandidat yang masih menunggu. Kalau tidak ada keduanya, komponen ini tidak
 * merender apa pun — beranda tidak boleh dipenuhi pengingat yang tidak berlaku.
 *
 * Sengaja berupa satu baris ramping, bukan panel: ia pengingat, bukan bagian
 * beranda. Panel akan membuatnya setara dengan "Misi untukmu" dan "Ringkasan",
 * padahal ia hanya berlaku sesaat setelah naik level.
 */
export function AjakanBakat({ initial }: { initial?: TalentState | null }) {
  const { data } = useQuery({
    queryKey: ["talents"],
    queryFn: () => api.talents(),
    initialData: initial ?? undefined,
    staleTime: 30_000,
  });

  if (!data) return null;

  const { jatah, sesi, kandidat } = data;
  const sisa = jatah.sisa;

  if (sisa === 0 && !kandidat) return null;

  return (
    <div className="anim-rise flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line py-3">
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-arcana" aria-hidden />
      <p className="min-w-0 flex-1 text-[13px] leading-relaxed text-mist">
        {kandidat ? (
          <>
            Sebuah bakat menunggu keputusanmu —{" "}
            <span className="font-medium text-white">{kandidat.name}</span>.
          </>
        ) : (
          <>
            Kamu punya <span className="font-medium text-white">{sisa} roll bakat</span>
            {sesi ? ` dari level ${sesi.level}` : ""}. Ambil yang cocok, buang yang tidak.
          </>
        )}
      </p>
      <Link
        href="/bakat"
        className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-arcana transition-all hover:gap-2.5"
      >
        {kandidat ? "Putuskan" : "Undi bakat"} <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
