"use client";

import { useStats, useStatsHistory } from "@/hooks/use-stats";
import { DIMENSION_LABEL, DIMENSIONS, type CharacterStats, type StatHistoryEntry } from "@/lib/types";
import { DIMENSION_HEX, DimensionRadar } from "./dimension-radar";
import { StatTrendChart } from "./stat-trend-chart";
import { Memuat } from "./ui/memuat";

/**
 * Kartu lima dimensi.
 *
 * Radar menjawab "bagaimana bentuk profilku" (perbandingan antar dimensi),
 * sedangkan bilah di bawahnya menjawab "berapa tepatnya" (pembacaan angka).
 * Arah perubahan dari waktu ke waktu punya kartunya sendiri (PanelPerkembangan)
 * supaya kartu ini tidak menjulang jauh lebih tinggi daripada kartu lain di
 * kolomnya — di halaman Karakter kartu-kartu itu berbagi kolom tiga arah.
 *
 * Nilainya ikut berubah seketika setelah hadiah misi diklaim.
 */
export function CharacterPanel({ initialStats }: { initialStats?: CharacterStats }) {
  const stats = useStats(initialStats);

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

      <div className="mt-3 grid items-center gap-4">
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
    </section>
  );
}

/**
 * Kartu arah perkembangan lima dimensi.
 *
 * Dipisah dari CharacterPanel supaya ia bisa berdiri di kolomnya sendiri; isi
 * dan gaya grafiknya tidak berubah.
 */
export function PanelPerkembangan({ initialHistory = [] }: { initialHistory?: StatHistoryEntry[] }) {
  const history = useStatsHistory(initialHistory, true);

  return (
    <section className="panel p-4 sm:p-5" data-tour="karakter-perkembangan">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-sm font-semibold text-white">Perkembangan</h2>
        <p className="text-xs text-mist">Perubahan dari waktu ke waktu</p>
      </div>
      <div className="mt-3">
        <StatTrendChart history={history.data} />
      </div>
    </section>
  );
}
