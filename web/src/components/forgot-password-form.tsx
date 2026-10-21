"use client";

import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [terkirim, setTerkirim] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const bersih = email.trim();
    if (!bersih || !bersih.includes("@")) {
      setError("Masukkan alamat email yang valid");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await api.forgotPassword(bersih);
      setTerkirim(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal mengirim permintaan, coba lagi nanti.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel p-6 sm:p-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-arcana/30 bg-arcana/10 text-arcana">
          <Mail className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white">Lupa Kata Sandi</h1>
        <p className="mt-1.5 text-sm text-mist">
          Masukkan email terdaftarmu untuk menerima tautan pemulihan kata sandi.
        </p>
      </div>

      {terkirim ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <p className="font-semibold text-white">Instruksi Terkirim!</p>
                <p className="mt-1 leading-relaxed text-emerald-200/90">
                  Jika alamat email <span className="font-medium text-white">{email}</span> terdaftar,
                  kami telah mengirimkan tautan reset kata sandi. Periksa juga folder <em>Spam</em> bila
                  belum muncul.
                </p>
              </div>
            </div>
          </div>

          <Link href="/login" className="block w-full">
            <Button variant="outline" className="w-full">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke halaman masuk
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Alamat Email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error ?? undefined}
          />

          <Button type="submit" size="lg" loading={loading} className="w-full">
            Kirim tautan pemulihan
          </Button>

          <div className="pt-2 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs text-mist transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke halaman masuk
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
