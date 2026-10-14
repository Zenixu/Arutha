// Konstanta sesi & konfigurasi — TANPA impor `next/headers`,
// agar bisa dipakai juga oleh middleware dan route handler.

/** URL API Go. Hanya dipakai di sisi server (SSR / route handler). */
export const API_URL = process.env.API_URL ?? "http://localhost:8080";

/** Cookie httpOnly untuk access token (umur pendek). */
export const ACCESS_COOKIE = "arutha_at";
/** Cookie httpOnly untuk refresh token (umur panjang). */
export const REFRESH_COOKIE = "arutha_rt";

export const ACCESS_MAX_AGE = 60 * 15; // 15 menit — sama dengan JWT_ACCESS_TTL
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 30; // 30 hari — sama dengan JWT_REFRESH_TTL

export interface TokenPair {
  access_token: string;
  refresh_token: string;
}

/** Opsi cookie yang aman: tidak bisa dibaca JavaScript, hanya dikirim ke server. */
export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

/**
 * Halaman yang butuh login. Daftar ini dipakai penjaga sesi (`src/proxy.ts`)
 * untuk mengalihkan tamu ke halaman masuk sekaligus menyimpan tujuan asalnya.
 */
export const PROTECTED_PATHS = [
  "/onboarding",
  "/dashboard",
  "/quests",
  "/companion",
  "/profile",
  "/settings",
  "/codex",
  "/leaderboard",
  "/mail",
  "/admin",
];

/** Halaman login/daftar — dialihkan ke dashboard bila sudah masuk. */
export const AUTH_PATHS = ["/login", "/register"];
