"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { useKurangGerak } from "@/hooks/use-kurang-gerak";
import { DIMENSION_LABEL, DIMENSIONS, type Dimension, type StatHistoryEntry } from "@/lib/types";
import { DIMENSION_HEX } from "./dimension-radar";

/**
 * Ukuran kanvas grafik.
 *
 * Sengaja dipilih 360×200 (dulu 660×240) supaya saat ditampilkan selebar ±290 px
 * di ponsel, gambarnya menyusut hanya sedikit — teks sumbu ikut menyusut bersama
 * gambar, jadi label tetap terbaca alih-alih mengecil jadi 5 px. Di layar lebar
 * lebarnya dibatasi 440 px agar garis tidak ikut membengkak.
 */
const W = 360;
const H = 200;
const PAD = { left: 34, right: 10, top: 12, bottom: 26 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

interface Row {
  /** Penanda waktu perubahan (sampai detik). */
  at: string;
  values: Partial<Record<Dimension, number>>;
}

/** Setiap perubahan nilai menjadi satu titik pada grafik. */
function buildRows(history: StatHistoryEntry[]): Row[] {
  const map = new Map<string, Row>();
  for (const entry of history) {
    const at = entry.created_at.slice(0, 19);
    const row = map.get(at) ?? { at, values: {} };
    row.values[entry.dimension] = entry.value;
    map.set(at, row);
  }
  return [...map.values()].sort((a, b) => a.at.localeCompare(b.at));
}

function shortStamp(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Grafik garis perkembangan lima dimensi — SVG murni.
 * Nilai yang belum tercatat pada suatu titik mengikuti nilai terakhir
 * (carry-forward), sehingga garis tetap utuh dan mudah dibaca.
 *
 * Saat masuk layar tiap garis **tergambar** dari kiri ke kanan (`pathLength`),
 * lalu titik ujungnya menyusul. Yang dianimasikan hanya `stroke-dashoffset` dan
 * `opacity` — bukan geometri SVG — jadi tidak ada perhitungan ulang tata letak
 * tiap frame. Pemicunya satu `useInView` untuk seluruh gambar supaya kelima
 * garis mulai bersamaan; jeda antargaris dibuat dari indeksnya.
 */
export function StatTrendChart({ history }: { history: StatHistoryEntry[] }) {
  const rows = buildRows(history);
  const kurangGerak = useKurangGerak();
  const wadah = useRef<SVGSVGElement>(null);
  const terlihat = useInView(wadah, { once: true, amount: 0.3 });

  if (rows.length < 2) {
    return (
      <div className="grid h-[150px] place-items-center rounded-xl border border-dashed border-line px-5 text-center text-xs text-mist">
        Grafik muncul setelah ada dua perubahan atau lebih. Selesaikan lalu klaim misi berikutnya
        untuk melihat garisnya terbentuk.
      </div>
    );
  }

  const xFor = (index: number) => PAD.left + (index / (rows.length - 1)) * PLOT_W;
  const yFor = (value: number) => PAD.top + PLOT_H - (Math.min(100, Math.max(0, value)) / 100) * PLOT_H;

  const series = DIMENSIONS.map((dimension) => {
    const points: string[] = [];
    let last: number | null = null;
    rows.forEach((row, index) => {
      const value = row.values[dimension];
      if (typeof value === "number") last = value;
      if (last !== null) points.push(`${xFor(index)},${yFor(last)}`);
    });
    return { dimension, points: points.join(" ") };
  });

  return (
    <div className="space-y-2.5">
      <svg
        ref={wadah}
        viewBox={`0 0 ${W} ${H}`}
        className="anim-rise h-auto w-full max-w-[440px]"
        role="img"
        aria-label="Grafik perkembangan lima dimensi"
      >
        {[0, 25, 50, 75, 100].map((value) => (
          <g key={value}>
            <line
              x1={PAD.left}
              y1={yFor(value)}
              x2={W - PAD.right}
              y2={yFor(value)}
              stroke="var(--color-line)"
              strokeWidth={1}
              strokeDasharray={value === 0 ? undefined : "3 5"}
            />
            <text
              x={PAD.left - 7}
              y={yFor(value)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={13}
              fill="var(--color-mist)"
            >
              {value}
            </text>
          </g>
        ))}

        {series.map(({ dimension, points }, index) =>
          !points ? null : kurangGerak ? (
            <polyline
              key={dimension}
              points={points}
              fill="none"
              stroke={DIMENSION_HEX[dimension]}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <motion.polyline
              key={dimension}
              points={points}
              fill="none"
              stroke={DIMENSION_HEX[dimension]}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.2 }}
              animate={terlihat ? { pathLength: 1, opacity: 1 } : undefined}
              transition={{
                pathLength: { duration: 1.1, ease: "easeInOut", delay: index * 0.1 },
                opacity: { duration: 0.3, delay: index * 0.1 },
              }}
            />
          ),
        )}

        {series.map(({ dimension }, index) => {
          const lastIndex = rows.reduce(
            (acc, row, i) => (row.values[dimension] !== undefined ? i : acc),
            -1,
          );
          if (lastIndex < 0) return null;
          const value = rows[lastIndex].values[dimension] as number;
          const bentuk = {
            cx: xFor(lastIndex),
            cy: yFor(value),
            r: 3.5,
            fill: DIMENSION_HEX[dimension],
          };
          return kurangGerak ? (
            <circle key={`${dimension}-dot`} {...bentuk} />
          ) : (
            <motion.circle
              key={`${dimension}-dot`}
              {...bentuk}
              initial={{ opacity: 0 }}
              animate={terlihat ? { opacity: 1 } : undefined}
              transition={{ duration: 0.3, delay: 1 + index * 0.1 }}
            />
          );
        })}

        <text x={PAD.left} y={H - 8} fontSize={13} fill="var(--color-mist)">
          {shortStamp(rows[0].at)}
        </text>
        <text x={W - PAD.right} y={H - 8} textAnchor="end" fontSize={13} fill="var(--color-mist)">
          {shortStamp(rows[rows.length - 1].at)}
        </text>
      </svg>

      <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
        {DIMENSIONS.map((dimension) => (
          <li key={dimension} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-mist">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: DIMENSION_HEX[dimension] }}
            />
            {DIMENSION_LABEL[dimension]}
          </li>
        ))}
      </ul>

      <p className="text-[11px] text-mist">
        Skala tetap 0–100, jadi perubahan beberapa poin saja terlihat landai.
      </p>
    </div>
  );
}
