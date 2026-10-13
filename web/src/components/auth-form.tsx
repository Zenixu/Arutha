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
  username?: string;
  email?: string;
  password?: string;
}

/** Formulir masuk & daftar. Token disimpan di cookie httpOnly oleh server. */
export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/dashboard";

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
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
    if (mode === "register" && username.trim().length < 3) {
      errors.username = "Username minimal 3 karakter.";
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
          ? await api.register({ username: username.trim(), email: email.trim(), password })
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
            : "Mulai perjalananmu sebagai sebuah permainan."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {mode === "register" ? (
          <Input
            label="Username"
            name="username"
            autoComplete="username"
            placeholder="mis. aruthtale"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            error={fieldErrors.username}
          />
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
