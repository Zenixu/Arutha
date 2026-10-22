import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  API_URL,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  cookieOptions,
} from "@/lib/session";
import type { AuthPayload } from "@/lib/types";

/**
 * Balasan saat backend Go tidak bisa dihubungi sama sekali.
 *
 * `fetch` melempar galat (bukan menjawab) ketika backend mati, dan galat itu
 * harus ditangkap di sini: tanpa `try`, Next menjawab 500 dengan badan KOSONG —
 * persis gejala "500 ()" yang muncul di konsol saat backend sedang tidak jalan.
 * Proxy `/api/[...path]` menangani hal yang sama, jadi pesan ini sengaja
 * dijadikan sama.
 */
const TAK_TERJANGKAU = {
  error: "Server Arutha sedang tidak bisa dihubungi. Coba lagi sebentar lagi.",
};

/**
 * Teruskan permintaan masuk/daftar ke backend Go.
 * Bila berhasil: simpan token di cookie httpOnly dan kirim data pengguna saja.
 * Token tidak pernah dikembalikan ke JavaScript browser.
 */
export async function forwardAuth(path: string, body: string, fallbackError: string) {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(TAK_TERJANGKAU, { status: 503 });
  }

  const data = (await res.json().catch(() => null)) as
    | (AuthPayload & { error?: string })
    | null;

  if (!res.ok || !data?.access_token) {
    return NextResponse.json(
      { error: data?.error ?? fallbackError },
      { status: res.ok ? 500 : res.status },
    );
  }

  const out = NextResponse.json({ user: data.user }, { status: res.status });
  out.cookies.set(ACCESS_COOKIE, data.access_token, cookieOptions(ACCESS_MAX_AGE));
  out.cookies.set(REFRESH_COOKIE, data.refresh_token, cookieOptions(REFRESH_MAX_AGE));
  return out;
}
