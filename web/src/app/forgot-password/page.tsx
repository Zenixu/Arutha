import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi — Arutha",
  description: "Pemulihan kata sandi akun Arutha",
};

export default function ForgotPasswordPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full min-w-0 max-w-[420px]">
        <Suspense fallback={<div className="h-[360px]" aria-hidden />}>
          <ForgotPasswordForm />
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
