import type { NextRequest } from "next/server";
import { forwardAuth } from "../_shared";

export async function POST(req: NextRequest) {
  return forwardAuth("/auth/login", await req.text(), "Gagal masuk, coba lagi.");
}
