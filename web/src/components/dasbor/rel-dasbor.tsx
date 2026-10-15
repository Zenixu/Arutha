"use client";

import { Flame } from "lucide-react";
import { useMemo } from "react";
import { useMe } from "@/hooks/use-me";
import { useClaimStreak } from "@/hooks/use-quests";
import { ApiError } from "@/lib/api-client";
import {
  DIMENSIONS,
  DIMENSION_LABEL,
  type CharacterStats,
  type Dimension,
  type StatHistoryEntry,
  type TarotHariIni,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { DIMENSION_HEX } from "../dimension-radar";
import { TarotCard } from "../tarot-card";
import { Button } from "../ui/button";
import { Term } from "../ui/term";

/**
 * Rel kanan dashboard: kartu tarot harian, lima dimensi, lalu rentetan hari.
 *
 * Isinya sengaja hanya yang benar-benar dimiliki aplikasi. Pratinjau desain
 * memuat blok "pencapaian terakhir", tetapi aplikasi ini tidak menyimpan
 * pencapaian per pengguna — jadi blok itu tidak dibuat daripada diisi angka
 * karangan.
 *
 * Setiap blok memakai aturan yang sama: judul setinggi 38 px dengan garis
 * rambut di bawahnya, lalu isinya tanpa kotak tambahan. Tidak ada panel di
 * dalam panel.
 */

/** Judul blok rel — sama tinggi dengan kepala bagian di kolom utama. */
const JUDUL = "flex h-[38px] items-center border-b border-line text-[11px] font-semibold tracking-[.12em] text-mist uppercase";

/** Selisih nilai tiap dimensi dalam sepekan terakhir (nilai terbaru − nilai terlama). */
function selisihSepekan(history: StatHistoryEntry[]) {
  const batas = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const terbaru: Partial<Record<Dimension, number>> = {};
  const terlama: Partial<Record<Dimension, number>> = {};

  // Riwayat datang dari yang paling baru, jadi kemunculan pertama adalah nilai
  // terbaru dan kemunculan terakhir di dalam rentang adalah nilai terlama.
  for (const entri of history) {
    const waktu = new Date(entri.created_at).getTime();
    if (Number.isNaN(waktu) || waktu < batas) continue;
    if (terbaru[entri.dimension] === undefined) terbaru[entri.dimension] = entri.value;
    terlama[entri.dimension] = entri.value;
  }

  const hasil: Partial<Record<Dimension, number>> = {};
  for (const dimensi of DIMENSIONS) {
    const a = terbaru[dimensi];
    const b = terlama[dimensi];
    if (a !== undefined && b !== undefined) hasil[dimensi] = a - b;
  }
  return hasil;
}

export function RelDasbor({
  stats,
  history = [],
  tarot,
}: {
  stats: CharacterStats;
  history?: StatHistoryEntry[];
  tarot?: TarotHariIni | null;
}) {
  const me = useMe();
  const claim = useClaimStreak();

  const selisih = useMemo(() => selisihSepekan(history), [history]);

  // "Sudah diklaim hari ini" datang dari server, jadi tetap benar setelah
  // halaman dimuat ulang.
  const errorStatus = (claim.error as ApiError | null)?.status;
  const sudahKlaim = me.data.streak_claimed_today || claim.isSuccess || errorStatus === 409;

  const tertinggi = DIMENSIONS.reduce((a, b) => (stats[b] > stats[a] ? b : a), DIMENSIONS[0]);
  const terendah = DIMENSIONS.reduce((a, b) => (stats[b] < stats[a] ? b : a), DIMENSIONS[0]);

  return (
    <aside className="flex flex-col gap-5">
      <section className="anim-rise">
        <h2 className={JUDUL}>Kartu harian</h2>
        <TarotCard initial={tarot} />
      </section>

      <section className="anim-rise" data-tour="dimensi">
        <h2 className={JUDUL}>Lima dimensi</h2>
        <div>
          {DIMENSIONS.map((dimensi) => {
            const nilai = stats[dimensi];
            const ubah = selisih[dimensi];
            return (
              <div key={dimensi} className="border-b border-line py-2.5 last:border-b-0">
                <div className="mb-2.5 flex items-baseline gap-2.5">
                  <span className="flex-1 text-[11px] font-semibold tracking-[.1em] text-mist uppercase">
                    {DIMENSION_LABEL[dimensi]}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] tabular-nums",
                      ubah && ubah > 0 ? "text-karma" : "text-mist",
                    )}
                  >
                    {ubah && ubah > 0 ? `+${ubah}` : "—"}
                  </span>
                  <span className="min-w-[26px] text-right text-[13px] font-medium text-white tabular-nums">
                    {nilai}
                  </span>
                </div>

                <div className="relative h-2 overflow-hidden rounded-[4px] bg-void2">
                  {/* Jejak skala tiap 25%: membantu membaca panjang bar tanpa angka. */}
                  {[25, 50, 75].map((posisi) => (
                    <span
                      key={posisi}
                      aria-hidden
                      className="absolute inset-y-0 w-[3px] bg-void"
                      style={{ left: `calc(${posisi}% - 1.5px)` }}
                    />
                  ))}
                  <span
                    className="absolute inset-y-0 left-0 rounded-[4px] opacity-85"
                    style={{ width: `${Math.max(0, Math.min(100, nilai))}%`, background: DIMENSION_HEX[dimensi] }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <p className="border-t border-line pt-3 text-[10.5px] leading-relaxed text-mist">
          <b className="font-medium text-white">{DIMENSION_LABEL[tertinggi]}</b> paling tinggi,{" "}
          <b className="font-medium text-white">{DIMENSION_LABEL[terendah]}</b> masih paling rendah.
          Angka di kanan adalah nilainya sekarang, angka kecil di tengah adalah
          pertambahannya sepekan ini.
        </p>
      </section>

      <section className="anim-rise" data-tour="streak">
        <h2 className={JUDUL}>Rentetan hari</h2>
        <div className="flex items-center gap-3 py-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-streak/15 text-streak">
            <Flame className="h-4 w-4" />
          </span>
          <p className="min-w-0 flex-1 text-sm leading-tight font-bold text-white">
            {me.data.streak}{" "}
            <Term name="streak">
              <span className="text-xs font-medium text-mist">hari berturut-turut</span>
            </Term>
          </p>
          <Button
            size="sm"
            variant={sudahKlaim ? "outline" : "primary"}
            disabled={sudahKlaim}
            loading={claim.isPending}
            onClick={() => claim.mutate()}
          >
            {sudahKlaim ? "Sudah" : "Klaim"}
          </Button>
        </div>
      </section>
    </aside>
  );
}
