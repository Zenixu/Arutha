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

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

/**
 * Proxy terautentikasi: meneruskan permintaan browser ke backend Go
 * dengan menyisipkan access token dari cookie httpOnly.
 * Bila backend menjawab 401, token diperbarui sekali lalu permintaan diulang —
 * sehingga pengguna tidak terlempar keluar saat token berumur pendek habis.
 */
async function handle(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  const target = `${API_URL}/${path.join("/")}${req.nextUrl.search}`;
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.text();

  const send = (token?: string) =>
    fetch(target, {
      method: req.method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body,
      cache: "no-store",
    });

  let res = await send(req.cookies.get(ACCESS_COOKIE)?.value);
  let rotated: TokenPair | null = null;

  if (res.status === 401) {
    const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
    if (refresh) {
      const refreshed = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
        cache: "no-store",
      }).catch(() => null);

      if (refreshed?.ok) {
        rotated = (await refreshed.json()) as TokenPair;
        res = await send(rotated.access_token);
      }
    }
  }

  const payload = res.status === 204 ? null : await res.json().catch(() => null);
  const out =
    res.status === 204
      ? new NextResponse(null, { status: 204 })
      : NextResponse.json(payload, { status: res.status });

  if (rotated) {
    out.cookies.set(ACCESS_COOKIE, rotated.access_token, cookieOptions(ACCESS_MAX_AGE));
    out.cookies.set(REFRESH_COOKIE, rotated.refresh_token, cookieOptions(REFRESH_MAX_AGE));
  } else if (res.status === 401) {
    out.cookies.delete(ACCESS_COOKIE);
    out.cookies.delete(REFRESH_COOKIE);
  }

  return out;
}

export async function GET(req: NextRequest, ctx: Ctx) {
  return handle(req, ctx);
}
export async function POST(req: NextRequest, ctx: Ctx) {
  return handle(req, ctx);
}
export async function PATCH(req: NextRequest, ctx: Ctx) {
  return handle(req, ctx);
}
export async function PUT(req: NextRequest, ctx: Ctx) {
  return handle(req, ctx);
}
export async function DELETE(req: NextRequest, ctx: Ctx) {
  return handle(req, ctx);
}
