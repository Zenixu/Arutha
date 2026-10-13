"use client";

import { useMe } from "@/hooks/use-me";
import { useStatsHistory } from "@/hooks/use-stats";
import { gayaArketipe } from "@/lib/archetype-style";
import { DIMENSION_LABEL, type StatHistoryEntry } from "@/lib/types";
import { cn, formatDate, formatNumber } from "@/lib/utils";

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

/** Ringkasan profil: identitas, pengalaman, dan catatan perkembangan terakhir. */
export function ProfileSummary({ initialHistory = [] }: { initialHistory?: StatHistoryEntry[] }) {
  const { data: me } = useMe();
  const { data: history } = useStatsHistory(initialHistory);

  if (!me) return null;

  const catatan = history ?? initialHistory;

  return (
    <div className="panel p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-white">Ringkasan</h2>
      <dl className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <dt className="text-xs uppercase tracking-wider text-mist">Username</dt>
          <dd className="mt-1 truncate text-sm font-medium text-white">{me.username}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-mist">Nama panggilan</dt>
          <dd className="mt-1 truncate text-sm font-medium text-white">{me.name || "—"}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-mist">Total XP</dt>
          <dd className="mt-1 text-sm font-medium text-white">{formatNumber(me.xp)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-mist">Level</dt>
          <dd className="mt-1 text-sm font-medium text-white">{me.level}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-mist">Streak</dt>
          <dd className="mt-1 text-sm font-medium text-white">{me.streak} hari</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-mist">Tanggal lahir</dt>
          <dd className="mt-1 text-sm font-medium text-white">{me.birth_date || "—"}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs uppercase tracking-wider text-mist">Catatan perkembangan</dt>
          <dd className="mt-1 text-sm font-medium text-white">
            {catatan.length > 0
              ? `${catatan.length} titik data · terbaru ${formatDate(catatan[0].created_at)}`
              : "Belum ada perubahan tercatat"}
          </dd>
        </div>
      </dl>
    </div>
  );
}
