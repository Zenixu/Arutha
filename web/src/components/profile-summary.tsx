"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { useMe } from "@/hooks/use-me";
import { gayaArketipe } from "@/lib/archetype-style";
import { DIMENSION_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Penjelasan panjang yang bisa dibuka-tutup.
 *
 * Memakai elemen <details> asli: tetap bisa dipakai lewat keyboard dan
 * sentuhan, punya status terbuka/buka yang dibacakan pembaca layar, dan tidak
 * butuh JavaScript tambahan.
 */
function Penjelasan({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group mt-2.5">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-md text-xs font-semibold text-arcana transition hover:text-arcana focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arcana [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-mist">{children}</div>
    </details>
  );
}

/**
 * Identitas karakter: rasi bintang dan arketipe yang ditentukan saat perkenalan.
 *
 * Ditulis padat: satu panel, dua kolom di layar lebar, tanpa kartu di dalam
 * kartu. Yang selalu terlihat hanya nama, unsur/golongan, dan angka yang paling
 * sering dibutuhkan; penjelasan panjangnya pindah ke balik tombol penjelasan —
 * jadi tidak ada informasi yang hilang, hanya tidak lagi berebut perhatian.
 */
export function IdentityPanel() {
  const { data: me } = useMe();
  if (!me) return null;

  const { zodiac, archetype } = me;
  if (!zodiac && !archetype) {
    return (
      <section className="panel p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-white">Identitas</h2>
        <p className="mt-2 text-sm text-mist">
          Rasi bintang dan arketipe belum terbaca. Selesaikan perkenalan untuk menemukannya.
        </p>
      </section>
    );
  }

  const gaya = archetype ? gayaArketipe(archetype) : null;

  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-white">Identitas</h2>

      <div className="mt-4 grid gap-5 sm:grid-cols-2 sm:gap-6">
        {zodiac ? (
          <div className="min-w-0">
            <p className="text-[11px] tracking-wider text-mist uppercase">Rasi bintang</p>
            <p className="mt-1.5 flex items-center gap-2 text-base font-bold text-white">
              <span className="text-xl leading-none" aria-hidden>
                {zodiac.icon}
              </span>
              {zodiac.name}
            </p>
            <p className="mt-1 text-xs text-mist">
              Unsur {zodiac.element} · bonus +{Math.round(zodiac.xpBoost * 100)}% XP{" "}
              {DIMENSION_LABEL[zodiac.dimension]}
            </p>
            <Penjelasan label="Penjelasan rasi">
              <p>{zodiac.buff}</p>
              <p>{zodiac.rpgEffect}</p>
            </Penjelasan>
          </div>
        ) : null}

        {archetype && gaya ? (
          <div className="min-w-0 sm:border-l sm:border-line sm:pl-6">
            <p className="text-[11px] tracking-wider text-mist uppercase">Arketipe</p>
            <p className={cn("mt-1.5 text-base font-bold", gaya.teks)}>{archetype.title}</p>
            <p className="mt-1 text-xs text-mist">Golongan {archetype.group}</p>
            <Penjelasan label="Penjelasan arketipe">
              <p>{archetype.desc}</p>
            </Penjelasan>
          </div>
        ) : null}
      </div>
    </section>
  );
}
