"use client";

import { Flame } from "lucide-react";
import { useMe } from "@/hooks/use-me";
import { useClaimStreak } from "@/hooks/use-quests";
import { ApiError } from "@/lib/api-client";
import { Button } from "./ui/button";
import { Term } from "./ui/term";

/**
 * Kartu rentetan hari (streak) + tombol klaim harian.
 * Status "sudah diklaim" datang dari server (`streak_claimed_today`),
 * sehingga tetap benar setelah halaman dimuat ulang.
 */
export function StreakCard() {
  const me = useMe();
  const claim = useClaimStreak();

  const errorStatus = (claim.error as ApiError | null)?.status;
  const alreadyClaimed =
    me.data.streak_claimed_today || claim.isSuccess || errorStatus === 409;

  return (
    <div className="panel panel-glow flex items-center gap-4 p-5">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-harta/15 text-harta">
        <Flame className="h-7 w-7" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wider text-mist">
          <Term name="streak" />
        </p>
        <p className="text-2xl font-bold text-white">
          {me.data.streak}{" "}
          <span className="text-sm font-medium text-mist">hari berturut-turut</span>
        </p>
        {/* Aturan masa tenggang dijelaskan di sini supaya tidak ada kejutan. */}
        <p className="mt-1.5 text-[11px] leading-relaxed text-mist">
          Sehari tidak membuka Arutha tidak menghapus rentetanmu. Rentetan baru kembali ke 0
          setelah dua hari berturut-turut tidak aktif.
        </p>
      </div>

      <Button
        size="sm"
        variant={alreadyClaimed ? "outline" : "primary"}
        disabled={alreadyClaimed}
        loading={claim.isPending}
        onClick={() => claim.mutate()}
      >
        {alreadyClaimed ? "Sudah diklaim" : "Klaim hari ini"}
      </Button>
    </div>
  );
}
