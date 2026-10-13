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

const nextConfig: NextConfig = {
  reactStrictMode: true,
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
    : {}),
};

export default nextConfig;
