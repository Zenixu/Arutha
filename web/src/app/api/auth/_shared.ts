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
 * Teruskan permintaan masuk/daftar ke backend Go.
 * Bila berhasil: simpan token di cookie httpOnly dan kirim data pengguna saja.
 * Token tidak pernah dikembalikan ke JavaScript browser.
 */
export async function forwardAuth(path: string, body: string, fallbackError: string) {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    cache: "no-store",
  });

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
