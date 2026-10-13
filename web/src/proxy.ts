import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  API_URL,
  AUTH_PATHS,
  PROTECTED_PATHS,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  cookieOptions,
  type TokenPair,
} from "@/lib/session";

function isUnder(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Proxy sesi (dulu bernama "middleware" pada Next.js versi sebelumnya):
 *  - melindungi halaman yang butuh login,
 *  - memperbarui access token secara diam-diam bila sudah kedaluwarsa
 *    (memakai refresh token) sehingga SSR selalu punya sesi yang sah,
 *  - mengalihkan halaman login bila pengguna sudah masuk.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const needsAuth = PROTECTED_PATHS.some((p) => isUnder(pathname, p));
  const isAuthPage = AUTH_PATHS.some((p) => isUnder(pathname, p));

  let access = req.cookies.get(ACCESS_COOKIE)?.value ?? null;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value ?? null;
  let rotated: TokenPair | null = null;

  if (!access && refresh) {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
      cache: "no-store",
    }).catch(() => null);

    if (res?.ok) {
      rotated = (await res.json()) as TokenPair;
      access = rotated.access_token;
    }
  }

  const hasSession = Boolean(access);

  if (needsAuth && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    const redirect = NextResponse.redirect(url);
    redirect.cookies.delete(ACCESS_COOKIE);
    redirect.cookies.delete(REFRESH_COOKIE);
    return redirect;
  }

  if (isAuthPage && hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (rotated) {
    // Suntikkan cookie baru ke request agar Server Component ikut membacanya.
    const headers = new Headers(req.headers);
    const jar = req.cookies
      .getAll()
      .filter((c) => c.name !== ACCESS_COOKIE && c.name !== REFRESH_COOKIE);
    jar.push({ name: ACCESS_COOKIE, value: rotated.access_token });
    jar.push({ name: REFRESH_COOKIE, value: rotated.refresh_token });
    headers.set("cookie", jar.map((c) => `${c.name}=${c.value}`).join("; "));

    const res = NextResponse.next({ request: { headers } });
    res.cookies.set(ACCESS_COOKIE, rotated.access_token, cookieOptions(ACCESS_MAX_AGE));
    res.cookies.set(REFRESH_COOKIE, rotated.refresh_token, cookieOptions(REFRESH_MAX_AGE));
    return res;
  }

  if (!hasSession && refresh) {
    const res = NextResponse.next();
    res.cookies.delete(ACCESS_COOKIE);
    res.cookies.delete(REFRESH_COOKIE);
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/onboarding/:path*",
    "/dashboard/:path*",
    "/quests/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/login",
    "/register",
  ],
};
