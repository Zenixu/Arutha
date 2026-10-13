import type { NextRequest } from "next/server";
import { forwardAuth } from "../_shared";

export const dynamic = "force-dynamic";

/**
 * Masuk/daftar dengan Google.
 *
 * Browser mengirim ID token dari Google Identity Services; route ini
 * meneruskannya ke backend Go untuk diverifikasi ke Google. Bila sah, token
 * sesi Arutha disimpan di cookie httpOnly — sama seperti masuk dengan email.
 */
export async function POST(req: NextRequest) {
  const body = await req.text();
  return forwardAuth("/auth/google", body, "Gagal masuk dengan Google. Coba lagi.");
}
