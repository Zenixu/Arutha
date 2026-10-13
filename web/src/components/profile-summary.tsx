"use client";

import { useMe } from "@/hooks/use-me";
import { useStatsHistory } from "@/hooks/use-stats";
import type { StatHistoryEntry } from "@/lib/types";
import { formatDate, formatNumber } from "@/lib/utils";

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
