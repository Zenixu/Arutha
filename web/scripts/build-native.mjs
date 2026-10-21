#!/usr/bin/env node
/**
 * Build untuk aplikasi Android.
 *
 * Halaman Next diekspor menjadi berkas statis di `out/`, lalu Capacitor
 * membungkusnya menjadi APK. Karena tidak ada server di dalam aplikasi:
 *
 * 1. Rute API (`src/app/api`) dipindahkan sementara menjadi folder privat
 *    `src/app/_api` — awalan garis bawah berarti tidak ikut dirutekan, sehingga
 *    ekspor statis tidak gagal. (Klien Android memanggil API Go langsung.)
 * 2. Middleware (`src/proxy.ts`) juga disingkirkan sementara karena ekspor
 *    statis tidak memilikinya — penjagaan sesi di Android ditangani
 *    `NativeGate` di perangkat.
 *
 * Keduanya dikembalikan lagi setelah build selesai, apa pun hasilnya.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, renameSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const akar = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Halaman pratinjau: alat pemeriksaan tampilan saat pengembangan saja —
 *  tidak ada gunanya di dalam APK, dan sebagian membaca `searchParams` yang
 *  tidak didukung ekspor statis. */
const pratinjau = readdirSync(join(akar, "src/app"))
  .filter((nama) => nama.startsWith("pratinjau-"))
  .map((nama) => [
    join(akar, "src/app", nama),
    join(akar, "src/app", `_${nama}`),
  ]);

/** @type {Array<[string, string]>} */
const dipindah = [
  [join(akar, "src/app/api"), join(akar, "src/app/_api")],
  [join(akar, "src/proxy.ts"), join(akar, "src/_proxy.ts")],
  ...pratinjau,
];

function pindahkan(arah) {
  for (const [dari, ke] of dipindah) {
    const sumber = arah === "sembunyikan" ? dari : ke;
    const tujuan = arah === "sembunyikan" ? ke : dari;
    if (existsSync(sumber)) renameSync(sumber, tujuan);
  }
}

pindahkan("sembunyikan");

let kode = 1;
try {
  const hasil = spawnSync("pnpm", ["exec", "next", "build"], {
    cwd: akar,
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_BUILD_TARGET: "native",
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "http://10.0.2.2:8080",
    },
  });
  kode = hasil.status ?? 1;
} finally {
  pindahkan("kembalikan");
}

process.exit(kode);
