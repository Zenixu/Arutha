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
 * Balasan saat backend Go tidak bisa dihubungi sama sekali.
 *
 * Tanpa ini, `fetch` yang gagal melempar galat tak tertangani dan Next menjawab
 * 500 dengan badan KOSONG — persis yang dulu terlihat di halaman Pendamping
 * sebagai "500 (Internal Server Error)" tanpa keterangan apa pun. Penyebab
 * terseringnya sepele: backend sedang dijalankan ulang. Pengguna berhak tahu
 * bahwa yang salah bukan pesannya.
 */
const TAK_TERJANGKAU = {
  error: "Server Arutha sedang tidak bisa dihubungi. Coba lagi sebentar lagi.",
};

/** Balasan saat backend hidup tetapi menjawab galat tanpa keterangan. */
const SERVER_BERMASALAH = {
  error: "Server Arutha sedang bermasalah. Coba lagi sebentar lagi.",
};

/**
 * Proxy terautentikasi: meneruskan permintaan browser ke backend Go
 * dengan menyisipkan access token dari cookie httpOnly.
 * Bila backend menjawab 401, token diperbarui sekali lalu permintaan diulang —
 * sehingga pengguna tidak terlempar keluar saat token berumur pendek habis.
 *
 * Badan permintaan dan balasan diteruskan sesuai jenisnya: JSON sebagai teks,
 * unggahan gambar sebagai data biner, dan balasan gambar apa adanya. Tanpa ini
 * gambar bukti misi akan rusak saat melewati proxy.
 *
 * Setiap kegagalan disajikan sebagai JSON berisi `error`, tidak pernah sebagai
 * 500 kosong: klien selalu punya sesuatu untuk ditampilkan kepada pengguna.
 */
async function handle(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  const target = `${API_URL}/${path.join("/")}${req.nextUrl.search}`;

  const tipeMasuk = req.headers.get("content-type") ?? "";
  const adaBadan = req.method !== "GET" && req.method !== "HEAD";
  let body: BodyInit | undefined;
  try {
    body = !adaBadan
      ? undefined
      : tipeMasuk.includes("multipart/form-data")
        ? await req.arrayBuffer()
        : await req.text();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak terbaca." }, { status: 400 });
  }

  const send = (token?: string) =>
    fetch(target, {
      method: req.method,
      headers: {
        ...(tipeMasuk ? { "Content-Type": tipeMasuk } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body,
      cache: "no-store",
    });

  let res: Response;
  try {
    res = await send(req.cookies.get(ACCESS_COOKIE)?.value);
  } catch {
    return NextResponse.json(TAK_TERJANGKAU, { status: 503 });
  }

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
        rotated = (await refreshed.json().catch(() => null)) as TokenPair | null;
        if (rotated?.access_token) {
          try {
            res = await send(rotated.access_token);
          } catch {
            return NextResponse.json(TAK_TERJANGKAU, { status: 503 });
          }
        }
      }
    }
  }

  const tipeBalasan = res.headers.get("content-type") ?? "";
  let out: NextResponse;
  try {
    if (res.status === 204) {
      out = new NextResponse(null, { status: 204 });
    } else if (tipeBalasan.includes("text/event-stream")) {
      out = new NextResponse(res.body, {
        status: res.status,
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    } else if (tipeBalasan.includes("application/json")) {
      const payload = await res.json().catch(() => null);
      out = NextResponse.json(payload, { status: res.status });
    } else if (res.status >= 500) {
      // Backend menjawab galat tanpa JSON (mis. panic): jangan teruskan badan
      // kosong ke klien, karena UI tidak punya apa pun untuk ditampilkan.
      out = NextResponse.json(SERVER_BERMASALAH, { status: res.status });
    } else {
      out = new NextResponse(await res.arrayBuffer(), {
        status: res.status,
        headers: { "Content-Type": tipeBalasan || "application/octet-stream" },
      });
    }
  } catch {
    return NextResponse.json(SERVER_BERMASALAH, { status: 502 });
  }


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
