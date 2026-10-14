import { DIMENSION_LABEL, DIMENSIONS, type CharacterStats, type Dimension } from "@/lib/types";

export const DIMENSION_HEX: Record<Dimension, string> = {
  jiwa: "#a78bfa",
  raga: "#fb7185",
  harta: "#fbbf24",
  ilmu: "#38bdf8",
  karma: "#34d399",
};

/**
 * Kanvas radar.
 *
 * Digambar pada kanvas 300 px, bukan 260 px seperti sebelumnya, supaya label
 * dimensi di kiri dan kanan (JIWA dan HARTA) tidak lagi terpotong oleh tepi
 * gambar — dulu titik tengah label terjauh ada di 15,8 px dari tepi, sedangkan
 * lebarnya sekitar 34 px.
 */
const SIZE = 300;
const CX = SIZE / 2;
const CY = SIZE / 2;
const RADIUS = 100;
/** Jarak label dari ujung jari-jari terluar. */
const JARAK_LABEL = 1.16;

function point(index: number, ratio: number) {
  const angle = (Math.PI * 2 * index) / DIMENSIONS.length - Math.PI / 2;
  return [CX + RADIUS * ratio * Math.cos(angle), CY + RADIUS * ratio * Math.sin(angle)] as const;
}

function ring(ratio: number) {
  return DIMENSIONS.map((_, i) => point(i, ratio).join(",")).join(" ");
}

/**
 * Radar lima dimensi — SVG murni (tanpa pustaka chart),
 * sehingga tergambar langsung saat halaman dirender server.
 */
export function DimensionRadar({ stats }: { stats: CharacterStats }) {
  const valuePoints = DIMENSIONS.map((d, i) =>
    point(i, Math.min(100, Math.max(0, stats[d])) / 100).join(","),
  ).join(" ");

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="anim-rise mx-auto h-auto w-full max-w-[330px]"
      role="img"
      aria-label="Radar lima dimensi karakter"
    >
      {[0.25, 0.5, 0.75, 1].map((ratio) => (
        <polygon key={ratio} points={ring(ratio)} fill="none" stroke="#2e2856" strokeWidth={1} />
      ))}

      {DIMENSIONS.map((d, i) => {
        const [x, y] = point(i, 1);
        return <line key={d} x1={CX} y1={CY} x2={x} y2={y} stroke="#2e2856" strokeWidth={1} />;
      })}

      <polygon points={valuePoints} fill="rgba(139,92,246,0.32)" stroke="#8b5cf6" strokeWidth={2} />

      {DIMENSIONS.map((d, i) => {
        const [x, y] = point(i, Math.min(100, Math.max(0, stats[d])) / 100);
        return <circle key={d} cx={x} cy={y} r={3.5} fill={DIMENSION_HEX[d]} />;
      })}

      {DIMENSIONS.map((d, i) => {
        const [x, y] = point(i, JARAK_LABEL);
        return (
          <text
            key={d}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={11}
            fontWeight={700}
            fill={DIMENSION_HEX[d]}
          >
            {DIMENSION_LABEL[d]}
          </text>
        );
      })}
    </svg>
  );
}
