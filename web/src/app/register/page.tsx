import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Daftar" };

export default function RegisterPage() {
  return (
    <main className="aurora grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <Suspense fallback={<div className="h-[520px]" aria-hidden />}>
          <AuthForm mode="register" />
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
