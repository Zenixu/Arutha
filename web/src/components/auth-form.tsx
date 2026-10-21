"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useKurangGerak } from "@/hooks/use-kurang-gerak";
import { api, ApiError } from "@/lib/api-client";
import { NATIVE } from "@/lib/platform";
import { masukGoogleNative } from "@/lib/google-native";
import { GoogleButton } from "./google-button";
import { LogoArutha } from "./logo-arutha";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type Mode = "login" | "register";

interface FieldErrors {
  name?: string;
  email?: string;
  birthDate?: string;
  password?: string;
}

/** Alamat & judul dokumen tiap mode — dipakai saat berpindah tanpa muat ulang. */
const HALAMAN: Record<Mode, { jalur: string; judul: string }> = {
  login: { jalur: "/login", judul: "Masuk · Arutha" },
  register: { jalur: "/register", judul: "Daftar · Arutha" },
};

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
 *
 * Masuk dan daftar memakai satu kartu yang sama. Berpindah di antara keduanya
 * TIDAK memuat ulang halaman: yang berganti hanya bagian isinya, dengan animasi
 * masuk yang halus, lalu alamat di bilah peramban diperbarui lewat
 * `history.pushState` supaya tautan `/login` dan `/register` tetap benar dan
 * tombol kembali peramban tetap bekerja. Karena tidak ada pemuatan ulang, email
 * dan kata sandi yang sudah diketik tidak hilang saat berpindah.
 */
export function AuthForm({ awal }: { awal: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/dashboard";
  const kurangiGerak = useKurangGerak();

  const [mode, setMode] = useState<Mode>(awal);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  /**
   * Pindah antara masuk dan daftar tanpa memuat ulang halaman.
   *
   * Alamatnya diperbarui lewat `history.pushState`, bukan `router.push`, supaya
   * React tidak memasang ulang komponen ini — isian yang sudah diketik tetap ada
   * dan animasinya tidak terputus.
   */
  function pindahMode(ke: Mode) {
    if (ke === mode) return;
    setMode(ke);
    setFieldErrors({});
    setFormError(null);
    const { jalur, judul } = HALAMAN[ke];
    window.history.pushState(null, "", jalur);
    document.title = judul;
  }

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
      const target =
        nextPath.startsWith("/") && !nextPath.startsWith("//") && !nextPath.startsWith("/\\")
          ? nextPath
          : "/dashboard";
      router.replace(target);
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

  // Di Android tombol Google digambar sendiri (bukan iframe Google) dan
  // memakai Credential Manager lewat plugin native.
  async function handleGoogleNative() {
    setFormError(null);
    setGoogleLoading(true);
    try {
      await handleGoogle(await masukGoogleNative());
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Gagal masuk dengan Google. Coba lagi.",
      );
      setGoogleLoading(false);
    }
  }

  const daftar = mode === "register";

  return (
    <motion.div
      initial={kurangiGerak ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: kurangiGerak ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="panel w-full max-w-[420px] overflow-hidden p-6 sm:p-8"
    >
      {/* Lambang dan nama sebaris di tengah — sama seperti di bilah atas, supaya
          halaman masuk tidak terasa seperti halaman yang berbeda. */}
      <div className="mb-6 flex items-center justify-center gap-2.5">
        <LogoArutha className="h-9" />
        <span className="text-sm font-bold tracking-wide text-white">ARUTHA</span>
      </div>

      {/* Bagian yang berganti saat berpindah masuk ↔ daftar. Kuncinya `mode`
          supaya React memasang ulang bagian ini dan animasi berjalan sekali;
          sisa kartunya tetap, jadi tidak ada kedipan.

          `AnimatePresence mode="wait"` menahan isi lama sampai animasinya selesai
          — tanpa itu isi lama hilang seketika dan yang terasa hanya konten baru
          muncul, bukan berpindah. Isi lama turun sambil memudar, lalu isi baru
          naik; arahnya lawan dengan arah geser, jadi terasa seperti satu halaman
          digeser, bukan dua halaman bergantian. */}
      <motion.div
        layout={!kurangiGerak}
        transition={kurangiGerak ? { duration: 0 } : { layout: { type: "spring", stiffness: 300, damping: 32, mass: 0.85 } }}
        className="relative"
      >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={mode}
          initial={kurangiGerak ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={kurangiGerak ? { opacity: 0 } : { opacity: 0, y: -5 }}
          transition={kurangiGerak ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
        <h1 className="text-center text-xl font-bold text-white">
          {daftar ? "Buat Karakter Baru" : "Masuk ke Arutha"}
        </h1>
        <p className="mt-1.5 mb-6 text-center text-sm text-mist">
          {daftar
            ? "Isi datamu, lalu langsung jawab 10 pertanyaan perkenalan."
            : "Lanjutkan perjalanan pengembangan dirimu."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {daftar ? (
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
            autoComplete={daftar ? "new-password" : "current-password"}
            placeholder="minimal 6 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
          />

          {!daftar ? (
            <div className="flex justify-end pt-0.5">
              <Link
                href="/forgot-password"
                className="text-xs text-mist transition hover:text-white hover:underline decoration-line underline-offset-2"
              >
                Lupa kata sandi?
              </Link>
            </div>
          ) : null}

          {formError ? (
            <p
              role="alert"
              className="rounded-xl border border-bahaya/40 bg-bahaya/10 px-3.5 py-2.5 text-sm text-bahaya"
            >
              {formError}
            </p>
          ) : null}

          <Button type="submit" size="lg" loading={loading} className="w-full">
            {daftar ? "Daftar & mulai" : "Masuk"}
          </Button>
        </form>
        </motion.div>
      </AnimatePresence>
      </motion.div>

      {/* Google hanya ada di web: Google menolak alur masuk di dalam WebView,
          jadi di Android seluruh blok ini disembunyikan — bukan hanya tombolnya.
          Membiarkan garis "atau" dan keterangan Google tanpa tombolnya membuat
          halaman terlihat rusak. */}
      {NATIVE ? (
        <Button
          type="button"
          variant="outline"
          size="lg"
          loading={googleLoading}
          onClick={handleGoogleNative}
          className="mt-6 w-full"
        >
          Lanjutkan dengan Google
        </Button>
      ) : (
        <>
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" aria-hidden />
            <span className="text-xs text-mist">atau</span>
            <span className="h-px flex-1 bg-line" aria-hidden />
          </div>

          <GoogleButton onCredential={handleGoogle} teks={daftar ? "signup_with" : "continue_with"} />
          {googleLoading ? (
            <p className="mt-2 text-center text-xs text-mist">Menghubungkan ke Google…</p>
          ) : (
            <p className="mt-3 text-center text-xs text-mist">
              Arutha hanya menerima nama dan emailmu dari Google — bukan kata sandimu.
            </p>
          )}
        </>
      )}

      {/* Garis rambut memisahkan pintu masuk dari pintu masuk yang lain.
          Tetap di luar blok animasi: yang berpindah isi formnya, bukan pintunya. */}
      <div className="mt-6 border-t border-line pt-5 text-center text-sm text-mist">
        {daftar ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
        <button
          type="button"
          onClick={() => pindahMode(daftar ? "login" : "register")}
          className="font-semibold text-arcana transition hover:underline"
        >
          {daftar ? "Masuk di sini" : "Daftar sekarang"}
        </button>
      </div>
    </motion.div>
  );
}
