// Deteksi target build. TANPA `next/headers`, agar aman dipakai di server
// maupun klien.

/**
 * `true` bila bundel ini dibangun untuk aplikasi Android (Capacitor).
 * Nilai ini ditanam saat build (`NEXT_PUBLIC_BUILD_TARGET=native`), sehingga
 * halaman dapat memilih: ambil data di server (web/SSR) atau di perangkat.
 */
export const NATIVE = process.env.NEXT_PUBLIC_BUILD_TARGET === "native";

/**
 * Alamat API Go untuk mode Android. Di web, permintaan selalu lewat proksi
 * `/api/*` milik Next sehingga alamat ini tidak dipakai.
 * Contoh: `http://10.0.2.2:8080` (emulator) atau `https://api.arutha.id`.
 */
export const NATIVE_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://10.0.2.2:8080";
