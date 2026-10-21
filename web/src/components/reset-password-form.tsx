"use client";

import { ArrowLeft, CheckCircle2, KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [sukses, setSukses] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return (
      <div className="panel p-6 text-center sm:p-8">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-bahaya/30 bg-bahaya/10 text-bahaya">
          <KeyRound className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white">Tautan Tidak Valid</h1>
        <p className="mt-2 text-sm leading-relaxed text-mist">
          Tautan pemulihan ini tidak memuat token yang sah atau sudah tidak lengkap. Silakan minta tautan baru.
        </p>
        <Link href="/forgot-password" className="mt-6 block w-full">
          <Button variant="outline" className="w-full">
            Minta Tautan Baru
          </Button>
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await api.resetPassword({
        token,
        new_password: password,
      });
      setSukses(true);
      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Gagal mengatur ulang kata sandi. Tautan mungkin telah kedaluwarsa.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel p-6 sm:p-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-arcana/30 bg-arcana/10 text-arcana">
          <KeyRound className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white">Kata Sandi Baru</h1>
        <p className="mt-1.5 text-sm text-mist">
          Buat kata sandi baru untuk mengamankan akun Arutha milikmu.
        </p>
      </div>

      {sukses ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <p className="font-semibold text-white">Kata Sandi Berhasil Diperbarui!</p>
                <p className="mt-1 leading-relaxed text-emerald-200/90">
                  Kamu akan dialihkan ke halaman masuk dalam beberapa detik...
                </p>
              </div>
            </div>
          </div>

          <Link href="/login" className="block w-full">
            <Button className="w-full">
              Masuk Sekarang
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Kata Sandi Baru"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="Minimal 6 karakter."
          />

          <Input
            label="Konfirmasi Kata Sandi Baru"
            type="password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-bahaya/40 bg-bahaya/10 px-3.5 py-2.5 text-sm text-bahaya"
            >
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            loading={loading}
            disabled={!password || password.length < 6 || password !== confirmPassword}
            className="w-full"
          >
            Simpan kata sandi baru
          </Button>

          <div className="pt-2 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs text-mist transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Batal dan kembali ke halaman masuk
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
