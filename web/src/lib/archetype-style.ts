import type { Archetype } from "./types";

/**
 * Warna tampilan tiap arketipe, menurut golongannya.
 *
 * Kelas Tailwind ditulis lengkap di berkas ini — bukan dibaca dari data dunia
 * Arutha di paket backend — karena Tailwind hanya memindai berkas di dalam
 * proyek web. Berkas data berada di luar proyek, sehingga kelas yang hanya
 * muncul di sana tidak akan pernah dihasilkan saat build.
 *
 * Nilainya sengaja disamakan dengan kolom `color`/`bg`/`border` pada data
 * arketipe supaya tampilan di web, di Android, dan di data tetap satu wajah.
 */
const GAYA_GOLONGAN: Record<string, { teks: string; latar: string; garis: string }> = {
  Analysts: { teks: "text-purple-400", latar: "bg-purple-500/10", garis: "border-purple-500/20" },
  Diplomats: { teks: "text-green-400", latar: "bg-green-500/10", garis: "border-green-500/20" },
  Sentinels: { teks: "text-blue-400", latar: "bg-blue-500/10", garis: "border-blue-500/20" },
  Explorers: { teks: "text-amber-400", latar: "bg-amber-500/10", garis: "border-amber-500/20" },
};

/** Warna netral bila arketipe belum ada atau golongannya belum dikenal. */
const GAYA_BAWAAN = { teks: "text-arcana", latar: "bg-surface2/60", garis: "border-line" };

/** Kelas warna untuk satu arketipe. */
export function gayaArketipe(arketipe?: Archetype | null) {
  if (!arketipe) return GAYA_BAWAAN;
  return GAYA_GOLONGAN[arketipe.group] ?? GAYA_BAWAAN;
}
