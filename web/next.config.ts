import os from "node:os";
import type { NextConfig } from "next";

/**
 * Dua target build dari satu kode:
 *
 * - **Web** (bawaan): halaman dirender di server, data sudah siap saat dibuka.
 * - **Android** (`NEXT_PUBLIC_BUILD_TARGET=native`): halaman diekspor menjadi
 *   berkas statis (`out/`) lalu dibundel ke dalam APK oleh Capacitor. Pada
 *   target ini tidak ada server, jadi data diambil langsung di perangkat.
 */
const NATIVE = process.env.NEXT_PUBLIC_BUILD_TARGET === "native";

/**
 * Alamat IPv4 mesin ini di jaringan lokal, misalnya 192.168.18.88.
 *
 * Dipakai untuk `allowedDevOrigins`. Next 16 menolak permintaan ke sumber daya
 * pengembangan (HMR dan bundel klien) yang datang dari asal yang berbeda.
 * Akibatnya, saat halaman dibuka dari ponsel lewat alamat LAN, halaman memang
 * tampil tetapi tidak hidup sama sekali: tidak ada satu pun tombol yang
 * berfungsi, karena JavaScript-nya tidak pernah dimuat. Gejalanya menyesatkan
 * karena halaman terlihat normal, hanya diam.
 *
 * Daftarnya dibaca dari antarmuka jaringan mesin, bukan ditulis tetap, supaya
 * tetap benar ketika alamat LAN berubah.
 */
function alamatLokal(): string[] {
  return Object.values(os.networkInterfaces())
    .flatMap((daftar) => daftar ?? [])
    .filter((n) => n.family === "IPv4" && !n.internal)
    .map((n) => n.address);
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: alamatLokal(),
  // API Go dipanggil dari server (SSR / route handler), bukan dari browser.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  ...(NATIVE
    ? {
        output: "export" as const,
        // Berkas statis disajikan dari sistem berkas lokal (WebView), jadi
        // setiap rute perlu berkas `index.html` sendiri.
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        async rewrites() {
          return [
            {
              source: "/uploads/:path*",
              destination: "/api/uploads/:path*",
            },
          ];
        },
      }),
};

export default nextConfig;
