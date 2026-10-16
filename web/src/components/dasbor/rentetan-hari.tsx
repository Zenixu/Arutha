"use client";

import { Flame } from "lucide-react";
import { useMe } from "@/hooks/use-me";
import { useClaimStreak } from "@/hooks/use-quests";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Term } from "../ui/term";

/**
 * Rentetan hari, duduk di sebelah hari & tanggal di kepala dashboard.
 *
 * Dulu blok ini berdiri sendiri di rel kanan sebagai satu bagian berjudul
 * "Rentetan hari" — padahal isinya cuma satu angka dan satu tombol, sehingga
 * memakan tinggi rel hanya untuk dua hal yang pendek. Pemilik produk memintanya
 * pindah ke sebelah tanggal saja, jadi bentuknya kini pil ramping: api, jumlah
 * hari, lalu tombol klaim selama hari ini belum diklaim.
 *
 * "Sudah diklaim hari ini" datang dari server (`streak_claimed_today`), jadi
 * tetap benar setelah halaman dimuat ulang — bukan hanya mengandalkan hasil
 * permintaan yang baru saja dikirim di peramban ini.
 */
export function RentetanHari({ className }: { className?: string }) {
  const me = useMe();
  const claim = useClaimStreak();

  const errorStatus = (claim.error as ApiError | null)?.status;
  const sudahKlaim = me.data.streak_claimed_today || claim.isSuccess || errorStatus === 409;

  return (
    <span
      data-tour="streak"
      className={cn("flex flex-wrap items-center gap-x-2 gap-y-1.5", className)}
    >
      <span
        title={`Rentetan hari: ${me.data.streak}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-streak/40 bg-streak/10 px-2.5 py-1 text-[11px] font-semibold text-streak"
      >
        <Flame className="h-3.5 w-3.5" aria-hidden />
        <span className="tabular-nums">{me.data.streak}</span>
        <Term name="streak">
          <span className="font-medium">hari</span>
        </Term>
      </span>

      <Button
        size="sm"
        variant={sudahKlaim ? "ghost" : "primary"}
        disabled={sudahKlaim}
        loading={claim.isPending}
        onClick={() => claim.mutate()}
      >
        {sudahKlaim ? "Sudah diklaim" : "Klaim hari ini"}
      </Button>
    </span>
  );
}
