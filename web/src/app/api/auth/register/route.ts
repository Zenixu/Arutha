import type { NextRequest } from "next/server";
import { forwardAuth } from "../_shared";

export async function POST(req: NextRequest) {
  return forwardAuth("/auth/register", await req.text(), "Gagal mendaftar, coba lagi.");
}
