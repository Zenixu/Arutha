"use client";

import { useStats, useStatsHistory } from "@/hooks/use-stats";
import { DIMENSION_LABEL, DIMENSIONS, type CharacterStats, type StatHistoryEntry } from "@/lib/types";
import { DIMENSION_HEX, DimensionRadar } from "./dimension-radar";
import { StatTrendChart } from "./stat-trend-chart";
import { Memuat } from "./ui/memuat";

/**
 * Panel lima dimensi: radar + bilah nilai, dan (opsional) grafik perkembangan.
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
    <div className="space-y-5">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_1fr]">
        <div className="panel p-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Peta Dimensi</h2>
            <span className="text-xs text-mist">
              Rata-rata <span className="font-semibold text-white">{average}</span>/100
            </span>
          </div>
          <DimensionRadar stats={stats.data} />
          <p className="mt-2 text-center text-xs text-mist">
            Terkuat saat ini:{" "}
            <span className="font-semibold" style={{ color: DIMENSION_HEX[strongest] }}>
              {DIMENSION_LABEL[strongest]}
            </span>
          </p>
        </div>

        <div className="panel p-5">
          <h2 className="mb-4 text-sm font-semibold text-white">Nilai Tiap Dimensi</h2>
          <ul className="space-y-4">
            {DIMENSIONS.map((dimension) => {
              const value = stats.data[dimension];
              return (
                <li key={dimension} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold" style={{ color: DIMENSION_HEX[dimension] }}>
                      {DIMENSION_LABEL[dimension]}
                    </span>
                    <span className="text-mist">
                      <span className="font-semibold text-white">{value}</span>/100
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-void2">
                    <div
                      className="h-full rounded-full transition-[width] duration-500 ease-out"
                      style={{ width: `${value}%`, backgroundColor: DIMENSION_HEX[dimension] }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {showTrend ? (
        <div className="panel p-5">
          <h2 className="mb-1 text-sm font-semibold text-white">Perkembangan Dimensi</h2>
          <p className="mb-4 text-xs text-mist">
            Perubahan nilai lima dimensi dari waktu ke waktu.
          </p>
          <StatTrendChart history={history.data} />
        </div>
      ) : null}
    </div>
  );
}
