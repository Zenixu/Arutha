import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Konfigurasi aplikasi Android Arutha.
 *
 * `webDir` menunjuk ke hasil ekspor statis Next (`out/`) yang dibuat oleh
 * `pnpm android:build`. Aplikasi memanggil API Go langsung dari perangkat
 * (lihat `src/lib/platform.ts`), jadi tidak memerlukan server di dalam APK.
 */
const config: CapacitorConfig = {
  appId: "id.arutha.app",
  appName: "Arutha",
  webDir: "out",
  android: {
    // Saat pengembangan, API Go berjalan di http://10.0.2.2:8080 (emulator)
    // sementara WebView memakai skema https — tanpa ini permintaannya diblokir.
    allowMixedContent: true,
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
