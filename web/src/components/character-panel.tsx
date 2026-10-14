"use client";

import { useStats, useStatsHistory } from "@/hooks/use-stats";
import { DIMENSION_LABEL, DIMENSIONS, type CharacterStats, type StatHistoryEntry } from "@/lib/types";
import { DIMENSION_HEX, DimensionRadar } from "./dimension-radar";
import { StatTrendChart } from "./stat-trend-chart";
import { Memuat } from "./ui/memuat";

/**
 * Panel lima dimensi.
 *
 * Radar menjawab "bagaimana bentuk profilku" (perbandingan antar dimensi),
 * bilah tipis di sebelahnya menjawab "berapa tepatnya" (pembacaan angka), dan
 * grafik perkembangan menjawab "ke mana arahnya".
 *
 * Proporsinya dijaga: radar tetap sekitar 260 px sebagai penambat visual di
 * kiri, sedangkan daftar nilai di sebelahnya menaruh angka tepat di samping
 * label — jadi kelima nilai sejajar dan mudah dibandingkan, dan bilahnya
 * mengisi sisa lebar tanpa menyisakan ruang kosong di kanan panel.
 *
 * Nilainya ikut berubah seketika setelah hadiah misi diklaim.
 */
export function CharacterPanel({
  initialStats,
  initialHistory = [],
  showTrend = false,
}: {
  initialStats?: CharacterStats;
  initialHistory?: StatHistoryEntry[];
  showTrend?: boolean;
}) {
  const stats = useStats(initialStats);
  const history = useStatsHistory(initialHistory, showTrend);

  if (!stats.data) return <Memuat label="Menghitung dimensimu…" />;

  const values = DIMENSIONS.map((dimension) => stats.data[dimension]);
  const average = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  const strongest = DIMENSIONS.reduce((best, dimension) =>
    stats.data[dimension] > stats.data[best] ? dimension : best,
  );

  return (
    <section className="panel p-4 sm:p-5" data-tour="karakter-dimensi">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-sm font-semibold text-white">Lima Dimensi</h2>
        <p className="text-xs text-mist">
          rata-rata <span className="font-semibold text-white">{average}</span>/100 · terkuat{" "}
          <span className="font-semibold" style={{ color: DIMENSION_HEX[strongest] }}>
            {DIMENSION_LABEL[strongest]}
          </span>
        </p>
      </div>

      <div className="mt-3 grid items-center gap-4 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <DimensionRadar stats={stats.data} />

        <ul className="space-y-2.5">
          {DIMENSIONS.map((dimension) => {
            const value = stats.data[dimension];
            return (
              <li key={dimension} className="flex items-center gap-3">
                <span
                  className="w-14 shrink-0 text-[11px] font-semibold"
                  style={{ color: DIMENSION_HEX[dimension] }}
                >
                  {DIMENSION_LABEL[dimension]}
                </span>
                {/* Angka diletakkan tepat di sebelah label, bukan di ujung kanan
                    bilah: dengan begitu kelima nilai sejajar dan mudah
                    dibandingkan sekali lihat, sementara bilahnya mengisi sisa
                    lebar sebagai penanda besarnya nilai. */}
                <span className="w-16 shrink-0 text-xs tabular-nums text-mist">
                  <span className="font-semibold text-white">{value}</span>/100
                </span>
                <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-void2">
                  <span
                    className="block h-full rounded-full transition-[width] duration-500 ease-out"
                    style={{ width: `${value}%`, backgroundColor: DIMENSION_HEX[dimension] }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {showTrend ? (
        <div className="mt-4 border-t border-line pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-sm font-semibold text-white">Perkembangan</h3>
            <p className="text-xs text-mist">Perubahan dari waktu ke waktu</p>
          </div>
          <div className="mt-3">
            <StatTrendChart history={history.data} />
          </div>
        </div>
      ) : null}
    </section>
  );
}
