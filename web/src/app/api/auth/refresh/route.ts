import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  API_URL,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  cookieOptions,
  type TokenPair,
} from "@/lib/session";

/** Tukar refresh token dengan pasangan token baru (rotasi). */
export async function POST(req: NextRequest) {
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  if (!refresh) {
    return NextResponse.json({ error: "Sesi tidak ditemukan" }, { status: 401 });
  }

  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh }),
    cache: "no-store",
  });

  if (!res.ok) {
    const out = NextResponse.json({ error: "Sesi berakhir" }, { status: 401 });
    out.cookies.delete(ACCESS_COOKIE);
    out.cookies.delete(REFRESH_COOKIE);
    return out;
  }

  const tokens = (await res.json()) as TokenPair;
  const out = NextResponse.json({ ok: true });
  out.cookies.set(ACCESS_COOKIE, tokens.access_token, cookieOptions(ACCESS_MAX_AGE));
  out.cookies.set(REFRESH_COOKIE, tokens.refresh_token, cookieOptions(REFRESH_MAX_AGE));
  return out;
}
