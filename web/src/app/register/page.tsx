import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Daftar" };

export default function RegisterPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full min-w-0 max-w-[420px]">
        <Suspense fallback={<div className="h-[680px]" aria-hidden />}>
          <AuthForm awal="register" />
        </Suspense>
        <p className="mt-6 text-center text-xs text-mist">
          <Link href="/" className="transition hover:text-white">
            ← Kembali ke beranda
          </Link>
        </p>
      </div>
    </main>
  );
}
