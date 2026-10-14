"use client";

import { useMe } from "@/hooks/use-me";
import { gayaArketipe } from "@/lib/archetype-style";
import { DIMENSION_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Identitas karakter: rasi bintang dan arketipe yang ditentukan saat
 * perkenalan, lengkap dengan buff XP yang dibawanya.
 */
export function IdentityPanel() {
  const { data: me } = useMe();
  if (!me) return null;

  const { zodiac, archetype } = me;
  if (!zodiac && !archetype) {
    return (
      <div className="panel p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-white">Identitas</h2>
        <p className="mt-2 text-sm text-mist">
          Rasi bintang dan arketipe belum terbaca. Selesaikan perkenalan untuk menemukannya.
        </p>
      </div>
    );
  }

  return (
    <div className="panel p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-white">Identitas</h2>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {zodiac ? (
          <div className="rounded-xl border border-line bg-surface2/60 p-4">
            <p className="text-xs uppercase tracking-wider text-mist">Rasi bintang</p>
            <p className="mt-2 flex items-center gap-2 text-lg font-bold text-white">
              <span className="text-2xl leading-none" aria-hidden>
                {zodiac.icon}
              </span>
              {zodiac.name}
            </p>
            <p className="mt-1 text-xs text-mist">
              Unsur {zodiac.element} · +{Math.round(zodiac.xpBoost * 100)}% XP{" "}
              {DIMENSION_LABEL[zodiac.dimension]}
            </p>
            <p className="mt-3 text-xs text-mist">{zodiac.buff}</p>
            <p className="mt-1 text-xs text-mist/70">{zodiac.rpgEffect}</p>
          </div>
        ) : null}

        {archetype ? (
          <div
            className={cn(
              "rounded-xl border p-4",
              gayaArketipe(archetype).garis,
              gayaArketipe(archetype).latar,
            )}
          >
            <p className="text-xs uppercase tracking-wider text-mist">Arketipe</p>
            <p className={cn("mt-2 text-lg font-bold", gayaArketipe(archetype).teks)}>
              {archetype.title}
            </p>
            <p className="mt-1 text-xs text-mist">Golongan {archetype.group}</p>
            <p className="mt-3 text-xs text-mist">{archetype.desc}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
