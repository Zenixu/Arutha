"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, LogOut, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { meKey, useMe } from "@/hooks/use-me";
import { api, ApiError } from "@/lib/api-client";
import { GLOSSARY } from "@/lib/terms";
import type { Me } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { AdminBroadcast } from "./admin-broadcast";
import { useToast } from "./toast";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

const GLOSSARY_ENTRIES = Object.values(GLOSSARY);

export function SettingsForm() {
  const me = useMe();
  const router = useRouter();
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);

  const [nama, setNama] = useState(me.data.name ?? "");
  const [username, setUsername] = useState(me.data.username);
  const [saving, setSaving] = useState(false);
  const [savingNama, setSavingNama] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const kuotaNama = me.data.name_change;
  const sisaGantiNama = kuotaNama?.sisa ?? 3;
  const jatahNamaHabis = sisaGantiNama <= 0;
  const namaBerubah = nama.trim() !== (me.data.name ?? "") && nama.trim().length >= 2;
  const usernameBerubah = username.trim() !== me.data.username;

  /** Ganti nama panggilan — dijatah 3 kali per minggu oleh server. */
  async function handleGantiNama(event: FormEvent) {
    event.preventDefault();
    const namaBaru = nama.trim();
    if (namaBaru.length < 2) {
      push({ kind: "error", title: "Nama terlalu pendek", desc: "Minimal 2 karakter." });
      return;
    }

    setSavingNama(true);
    try {
      const hasil = await api.gantiNama(namaBaru);
      queryClient.setQueryData<Me>(meKey, (lama) =>
        lama ? { ...lama, name: hasil.name, name_change: hasil.name_change } : lama,
      );
      queryClient.invalidateQueries({ queryKey: meKey });
      push({
        kind: "success",
        title: "Nama panggilan diperbarui",
        desc: `Sisa jatah ganti nama minggu ini: ${hasil.name_change.sisa} kali.`,
      });
    } catch (error) {
      push({
        kind: "error",
        title: "Gagal mengganti nama",
        desc: error instanceof ApiError ? error.message : "Coba lagi sebentar lagi.",
      });
    } finally {
      setSavingNama(false);
    }
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    const next = username.trim();
    if (next.length < 3) {
      push({ kind: "error", title: "Username terlalu pendek", desc: "Minimal 3 karakter." });
      return;
    }

    setSaving(true);
    try {
      await api.updateMe({ username: next });
      queryClient.invalidateQueries({ queryKey: meKey });
      push({ kind: "success", title: "Profil tersimpan", desc: "Username akunmu berhasil diperbarui." });
    } catch (error) {
      push({
        kind: "error",
        title: "Gagal menyimpan",
        desc: error instanceof ApiError ? error.message : "Coba lagi sebentar lagi.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await api.logout();
      router.replace("/login");
      router.refresh();
    } catch {
      push({ kind: "error", title: "Gagal keluar", desc: "Periksa koneksi lalu coba lagi." });
      setLoggingOut(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-white">Nama Panggilan</h2>
        <p className="mt-1 text-xs text-mist">
          Nama ini tampil di seluruh halaman Arutha. Ganti nama dibatasi{" "}
          <span className="font-semibold text-white">
            {kuotaNama?.maks ?? 3} kali per minggu
          </span>{" "}
          agar identitas karaktermu tetap konsisten.
        </p>

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-void2/50 px-3.5 py-2.5">
          <span className="text-xs text-mist">Sisa jatah minggu ini</span>
          <span
            className={`ml-auto text-sm font-bold ${jatahNamaHabis ? "text-rose-300" : "text-aurum"}`}
          >
            {sisaGantiNama} dari {kuotaNama?.maks ?? 3}
          </span>
        </div>

        <form onSubmit={handleGantiNama} className="mt-4 space-y-3">
          <Input
            label="Nama panggilan"
            value={nama}
            maxLength={60}
            onChange={(e) => setNama(e.target.value)}
            hint={
              jatahNamaHabis
                ? "Jatah ganti nama minggu ini sudah habis. Jatah kembali satu per satu mulai 7 hari setelah tiap pergantian."
                : "Minimal 2 karakter. Jatah kembali satu per satu, 7 hari setelah tiap pergantian."
            }
          />
          <Button
            type="submit"
            loading={savingNama}
            disabled={!namaBerubah || jatahNamaHabis}
          >
            <Check className="h-4 w-4" />
            Ganti nama
          </Button>
        </form>
      </section>

      <section className="panel p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-white">Pegangan Akun</h2>
        <p className="mt-1 text-xs text-mist">
          Username dipakai untuk mengenali akunmu. Bagian ini tidak dibatasi.
        </p>

        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <Input
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            hint="Pegangan unik akunmu, 3–30 karakter."
          />
          <Button type="submit" loading={saving} disabled={!usernameBerubah}>
            <Check className="h-4 w-4" />
            Simpan
          </Button>
        </form>
      </section>

      <section className="panel p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-white">Informasi Akun</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wider text-mist">Email</dt>
            <dd className="mt-1 truncate text-sm font-medium text-white">{me.data.email}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-mist">Peran</dt>
            <dd className="mt-1 text-sm font-medium text-white">
              {me.data.role === "admin" ? "Administrator" : "Pengguna"}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-mist">Level & XP</dt>
            <dd className="mt-1 text-sm font-medium text-white">
              Level {me.data.level} · {formatNumber(me.data.xp)} XP
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-mist">Streak</dt>
            <dd className="mt-1 text-sm font-medium text-white">{me.data.streak} hari</dd>
          </div>
        </dl>
      </section>

      {/* Keadaan mesin AI sengaja tidak ditampilkan di antarmuka: pengguna tidak
          perlu melihat daftar penyedia, kunci, dan cache. Datanya tetap bisa
          diperiksa lewat `GET /ai/status` bila diperlukan. */}
      {me.data.role === "admin" ? <AdminBroadcast /> : null}

      <section className="panel p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <ShieldCheck className="h-4 w-4 text-karma" />
          Keamanan
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-mist">
          <li>• Kata sandi disimpan dalam bentuk hash (bcrypt) — tidak pernah dalam bentuk asli.</li>
          <li>• Sesi memakai token yang tersimpan di cookie httpOnly, tidak bisa dibaca JavaScript.</li>
          <li>• Token akses diperbarui otomatis di latar belakang, jadi kamu tidak sering diminta masuk ulang.</li>
        </ul>
        <Button variant="danger" className="mt-4" loading={loggingOut} onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          Keluar dari akun
        </Button>
      </section>

      <section className="panel p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-white">Kamus Istilah</h2>
        <p className="mt-1 text-xs text-mist">
          Arutha memakai istilah bernuansa game. Berikut artinya dalam bahasa sehari-hari.
        </p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {GLOSSARY_ENTRIES.map((entry) => (
            <div key={entry.term} className="rounded-xl border border-line bg-void2/50 p-3.5">
              <dt className="text-xs font-bold text-aurum">
                {entry.term} <span className="font-medium text-mist">· {entry.label}</span>
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-mist">{entry.desc}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
