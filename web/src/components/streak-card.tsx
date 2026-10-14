"use client";

import { Flame } from "lucide-react";
import { useMe } from "@/hooks/use-me";
import { useClaimStreak } from "@/hooks/use-quests";
import { ApiError } from "@/lib/api-client";
import { Button } from "./ui/button";

/**
 * Kartu rentetan hari (streak) + tombol klaim harian.
 *
 * Label "STREAK" di atas angka dihapus karena ikon api dan tulisan "hari
 * berturut-turut" sudah menyebut hal yang sama; penjelasan masa tenggangnya
 * dipadatkan jadi satu baris.
 *
 * Di layar ponsel tombol klaim turun ke barisnya sendiri: kalau tombolnya
 * dipaksa sebaris, kolom teks tinggal selebar ~100 px sehingga
 * "hari berturut-turut" pecah tiga baris.
 *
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
    <div className="panel panel-glow p-5 sm:flex sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-harta/15 text-harta">
          <Flame className="h-5 w-5" />
        </span>

        <div className="min-w-0">
          <p className="text-xl leading-tight font-bold text-white">
            {me.data.streak}{" "}
            <span className="text-sm font-medium text-mist">hari berturut-turut</span>
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-mist">
            Sehari bolong aman — baru kembali ke 0 setelah dua hari tidak aktif.
          </p>
        </div>
      </div>

      <Button
        size="sm"
        variant={alreadyClaimed ? "outline" : "primary"}
        disabled={alreadyClaimed}
        loading={claim.isPending}
        className="mt-3 w-full shrink-0 sm:mt-0 sm:w-auto"
        onClick={() => claim.mutate()}
      >
        {alreadyClaimed ? "Sudah diklaim" : "Klaim hari ini"}
      </Button>
    </div>
  );
}
