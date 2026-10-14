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

/**
 * Penjaga sesi untuk seluruh halaman.
 *
 * Next.js 16 menyebut berkas ini "proxy" (pada versi sebelumnya: "middleware").
 * Tiga tugasnya:
 *
 *  1. **Memperbarui access token diam-diam.** Access token hanya berumur 15
 *     menit, sedangkan refresh token 30 hari. Halaman dirender di server dengan
 *     membaca access token dari cookie, jadi begitu token itu habis halaman akan
 *     menganggap pengguna belum masuk — padahal sesinya masih sah. Penukaran
 *     token karena itu dilakukan SEBELUM halaman dirender, dan token barunya
 *     dititipkan ke permintaan yang sedang berjalan supaya halaman yang dibuka
 *     saat itu juga sudah mengenali sesinya.
 *  2. Mengalihkan halaman yang butuh login ke `/login` (tujuan asalnya disimpan
 *     di `?next=` agar pengguna kembali ke sana setelah masuk).
 *  3. Mengalihkan halaman masuk/daftar ke dasbor bila pengguna sudah masuk.
 *
 * Aturan penghapusan cookie: cookie sesi **hanya** dihapus bila server Go
 * benar-benar menolak tokennya. Kegagalan sementara (mis. API sedang mati) atau
 * penyegaran yang kalah balapan tidak boleh menghapus sesi yang masih sah.
 */

function isUnder(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** Sisa umur token yang dianggap "hampir habis" (detik). */
const TENGGANG_DETIK = 60;

interface HasilSegar {
  /** Pasangan token baru, atau `null` bila penyegaran gagal. */
  token: TokenPair | null;
  /** `true` bila server Go menolak refresh token-nya (sesi memang berakhir). */
  ditolak: boolean;
}

/** Penyegaran yang sedang berjalan, dikunci per refresh token. */
const sedangMenyegarkan = new Map<string, Promise<HasilSegar>>();

/** Baca `exp` (detik epoch) dari isi JWT. Tanda tangannya diperiksa server Go. */
function bacaExp(token: string): number | null {
  const bagian = token.split(".");
  if (bagian.length !== 3) return null;

  try {
    const dasar64 = bagian[1].replace(/-/g, "+").replace(/_/g, "/");
    const berpadu = dasar64 + "=".repeat((4 - (dasar64.length % 4)) % 4);
    const isi = JSON.parse(atob(berpadu)) as { exp?: unknown };
    return typeof isi.exp === "number" ? isi.exp : null;
  } catch {
    return null;
  }
}

/** Apakah access token perlu diperbarui (tidak ada, rusak, atau hampir/sudah habis). */
function perluDisegarkan(access: string | null): boolean {
  if (!access) return true;

  const exp = bacaExp(access);
  // Bentuk tak dikenal (rusak/terpotong): mintakan yang baru — refresh token
  // tetap penentu sah atau tidaknya sesi.
  if (exp === null) return true;

  return exp - Math.floor(Date.now() / 1000) <= TENGGANG_DETIK;
}

/**
 * Tukar refresh token dengan pasangan token baru (rotasi di server Go).
 *
 * Satu refresh token hanya berlaku sekali — server menghapusnya setelah
 * ditukar. Bila dua permintaan datang bersamaan membawa token yang sama (mis.
 * halaman dibuka sambil halaman lain dimuat di latar), keduanya memakai satu
 * permintaan jaringan yang sama sehingga tidak ada yang kalah dan sesi tidak
 * terhapus.
 */
function segarkan(refresh: string): Promise<HasilSegar> {
  const berjalan = sedangMenyegarkan.get(refresh);
  if (berjalan) return berjalan;

  const janji = (async (): Promise<HasilSegar> => {
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
        cache: "no-store",
      });

      if (!res.ok) return { token: null, ditolak: true };

      const data = (await res.json()) as Partial<TokenPair>;
      if (!data.access_token || !data.refresh_token) return { token: null, ditolak: true };

      return {
        token: { access_token: data.access_token, refresh_token: data.refresh_token },
        ditolak: false,
      };
    } catch {
      // Galat jaringan: tokennya belum tentu buruk, jadi jangan dihapus.
      return { token: null, ditolak: false };
    } finally {
      sedangMenyegarkan.delete(refresh);
    }
  })();

  sedangMenyegarkan.set(refresh, janji);
  return janji;
}

/** Titipkan token baru ke permintaan yang sedang berjalan, bukan hanya ke balasan. */
function titipkanToken(headers: Headers, cookies: NextRequest["cookies"], token: TokenPair) {
  const jar = cookies.getAll().filter((c) => c.name !== ACCESS_COOKIE && c.name !== REFRESH_COOKIE);
  jar.push({ name: ACCESS_COOKIE, value: token.access_token });
  jar.push({ name: REFRESH_COOKIE, value: token.refresh_token });
  headers.set("cookie", jar.map((c) => `${c.name}=${c.value}`).join("; "));
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const needsAuth = PROTECTED_PATHS.some((p) => isUnder(pathname, p));
  const isAuthPage = AUTH_PATHS.some((p) => isUnder(pathname, p));

  let access = req.cookies.get(ACCESS_COOKIE)?.value ?? null;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value ?? null;
  let rotated: TokenPair | null = null;
  let ditolak = false;

  // Sesi dianggap sah hanya bila tokennya masih berlaku — bukan sekadar ada.
  // Cookie yang sudah kedaluwarsa tetap terkirim browser, dan kalau dianggap
  // sah pengguna akan terlempar bolak-balik antara dasbor dan halaman masuk.
  let segar = Boolean(access) && !perluDisegarkan(access);

  if (refresh && !segar) {
    const hasil = await segarkan(refresh);
    rotated = hasil.token;
    ditolak = hasil.ditolak;
    if (rotated) {
      access = rotated.access_token;
      segar = true;
    }
  }

  const hasSession = segar;

  if (needsAuth && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    const redirect = NextResponse.redirect(url);

    // Cookie dibersihkan hanya bila sesinya memang sudah tidak bisa dipakai:
    // server menolak refresh token-nya, atau tidak ada refresh token sama sekali.
    if (ditolak || !refresh) {
      redirect.cookies.delete(ACCESS_COOKIE);
      redirect.cookies.delete(REFRESH_COOKIE);
    }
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
    titipkanToken(headers, req.cookies, rotated);

    const res = NextResponse.next({ request: { headers } });
    res.cookies.set(ACCESS_COOKIE, rotated.access_token, cookieOptions(ACCESS_MAX_AGE));
    res.cookies.set(REFRESH_COOKIE, rotated.refresh_token, cookieOptions(REFRESH_MAX_AGE));
    return res;
  }

  return NextResponse.next();
}

export const config = {
  // Seluruh halaman — termasuk beranda — supaya sesi diperbarui di mana pun
  // pengguna membuka aplikasi. Rute API punya penyegaran sendiri, dan berkas
  // statis tidak butuh sesi, jadi keduanya sengaja dilewati.
  matcher: ["/((?!api/|_next/|tarot/|.*\\.(?:svg|png|jpg|jpeg|ico|txt|xml)$).*)"],
};
