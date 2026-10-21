import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/reset-password-form";

export const metadata: Metadata = {
  title: "Atur Ulang Kata Sandi — Arutha",
  description: "Buat kata sandi baru untuk akun Arutha",
};

export default function ResetPasswordPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full min-w-0 max-w-[420px]">
        <Suspense fallback={<div className="h-[400px]" aria-hidden />}>
          <ResetPasswordForm />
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
