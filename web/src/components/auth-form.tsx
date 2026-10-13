"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api-client";
import { GoogleButton } from "./google-button";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type Mode = "login" | "register";

interface FieldErrors {
  name?: string;
  email?: string;
  birthDate?: string;
  password?: string;
}

/** Batas tanggal pada pemilih tanggal lahir: hari ini. */
function hariIni() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Formulir masuk & daftar. Token disimpan di cookie httpOnly oleh server.
 *
 * Saat mendaftar, nama panggilan dan tanggal lahir diminta sekaligus supaya
 * pengguna yang tidak memakai Google bisa langsung dibawa ke 10 pertanyaan
 * perkenalan tanpa menanyakan dua data itu lagi.
 */
export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/dashboard";

  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  /**
   * Antar pengguna ke tempat yang tepat setelah masuk.
   *
   * Pengguna yang belum melewati alur perkenalan (belum mengisi nama, tanggal
   * lahir, dan 10 pertanyaan) selalu diantar ke `/onboarding` lebih dulu.
   */
  function arahkanSetelahMasuk(user: { onboarded?: boolean }) {
    if (user.onboarded === false) {
      router.replace("/onboarding");
    } else {
      router.replace(nextPath.startsWith("/") ? nextPath : "/dashboard");
    }
    router.refresh();
  }

  function validate(): boolean {
    const errors: FieldErrors = {};
    if (mode === "register") {
      const bersih = nama.trim();
      if (bersih.length < 2) {
        errors.name = "Nama minimal 2 karakter.";
      } else if (bersih.length > 60) {
        errors.name = "Nama maksimal 60 karakter.";
      }
      if (!birthDate) {
        errors.birthDate = "Tanggal lahir wajib diisi untuk membaca rasi bintangmu.";
      } else if (birthDate > hariIni()) {
        errors.birthDate = "Tanggal lahir tidak boleh melewati hari ini.";
      }
    }
    if (!email.includes("@") || email.trim().length < 5) {
      errors.email = "Masukkan alamat email yang valid.";
    }
    if (password.length < 6) {
      errors.password = "Password minimal 6 karakter.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const hasil =
        mode === "register"
          ? await api.register({
              name: nama.trim(),
              email: email.trim(),
              password,
              birth_date: birthDate,
            })
          : await api.login({ email: email.trim(), password });
      arahkanSetelahMasuk(hasil.user);
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : "Terjadi kesalahan. Coba lagi sebentar lagi.",
      );
      setLoading(false);
    }
  }

  /** Dipanggil Google Identity Services setelah pengguna memilih akunnya. */
  async function handleGoogle(credential: string) {
    setFormError(null);
    setGoogleLoading(true);
    try {
      const hasil = await api.googleLogin(credential);
      arahkanSetelahMasuk(hasil.user);
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : "Gagal masuk dengan Google. Coba lagi.",
      );
      setGoogleLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="panel panel-glow w-full max-w-md p-6 sm:p-8"
    >
      <div className="mb-6 text-center">
        <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-aurum to-aurum2 text-xl font-black text-void">
          A
        </span>
        <h1 className="text-xl font-bold text-white">
          {mode === "login" ? "Masuk ke Arutha" : "Buat Karakter Baru"}
        </h1>
        <p className="mt-1 text-sm text-mist">
          {mode === "login"
            ? "Lanjutkan perjalanan pengembangan dirimu."
            : "Isi datamu, lalu langsung jawab 10 pertanyaan perkenalan."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {mode === "register" ? (
          <>
            <Input
              label="Nama panggilan"
              name="name"
              autoComplete="name"
              placeholder="mis. Rangga"
              maxLength={60}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              error={fieldErrors.name}
            />
            <Input
              type="date"
              label="Tanggal lahir"
              name="birth_date"
              max={hariIni()}
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              error={fieldErrors.birthDate}
            />
          </>
        ) : null}

        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nama@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
        />

        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder="minimal 6 karakter"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
        />

        {formError ? (
          <p
            role="alert"
            className="rounded-xl border border-raga/40 bg-raga/10 px-3.5 py-2.5 text-sm text-raga"
          >
            {formError}
          </p>
        ) : null}

        <Button type="submit" size="lg" loading={loading} className="w-full">
          {mode === "login" ? "Masuk" : "Daftar & mulai"}
        </Button>

        {mode === "register" ? (
          <p className="text-center text-xs text-mist/80">
            Setelah mendaftar, kamu langsung masuk ke 10 pertanyaan perkenalan untuk membaca
            rasi bintangmu.
          </p>
        ) : null}
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" aria-hidden />
        <span className="text-xs uppercase tracking-wider text-mist">atau</span>
        <span className="h-px flex-1 bg-line" aria-hidden />
      </div>

      <GoogleButton
        onCredential={handleGoogle}
        teks={mode === "register" ? "signup_with" : "continue_with"}
      />
      {googleLoading ? (
        <p className="mt-2 text-center text-xs text-mist">Menghubungkan ke Google…</p>
      ) : null}
      <p className="mt-3 text-center text-xs text-mist/70">
        Masuk dengan Google tidak memerlukan kata sandi — Arutha hanya menerima nama dan emailmu.
      </p>

      <p className="mt-6 text-center text-sm text-mist">
        {mode === "login" ? (
          <>
            Belum punya akun?{" "}
            <Link href="/register" className="font-semibold text-aurum hover:underline">
              Daftar sekarang
            </Link>
          </>
        ) : (
          <>
            Sudah punya akun?{" "}
            <Link href="/login" className="font-semibold text-aurum hover:underline">
              Masuk di sini
            </Link>
          </>
        )}
      </p>
    </motion.div>
  );
}
