"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, LogOut, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { meKey, useMe } from "@/hooks/use-me";
import { api, ApiError } from "@/lib/api-client";
import { GLOSSARY } from "@/lib/terms";
import { formatNumber } from "@/lib/utils";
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
  const [loggingOut, setLoggingOut] = useState(false);

  const dirty =
    nama.trim() !== (me.data.name ?? "") || username.trim() !== me.data.username;

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    const namaBaru = nama.trim();
    const next = username.trim();
    if (namaBaru.length < 2) {
      push({ kind: "error", title: "Nama terlalu pendek", desc: "Minimal 2 karakter." });
      return;
    }
    if (next.length < 3) {
      push({ kind: "error", title: "Username terlalu pendek", desc: "Minimal 3 karakter." });
      return;
    }

    setSaving(true);
    try {
      await api.updateMe({ name: namaBaru, username: next });
      queryClient.invalidateQueries({ queryKey: meKey });
      push({ kind: "success", title: "Profil tersimpan", desc: "Nama karaktermu berhasil diperbarui." });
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
        <h2 className="text-sm font-semibold text-white">Profil Karakter</h2>
        <p className="mt-1 text-xs text-mist">Nama ini tampil di seluruh halaman Arutha.</p>

        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <Input
            label="Nama panggilan"
            value={nama}
            maxLength={60}
            onChange={(e) => setNama(e.target.value)}
            hint="Nama ini yang tampil di seluruh halaman Arutha."
          />
          <Input
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            hint="Pegangan unik akunmu, minimal 3 karakter."
          />
          <Button type="submit" loading={saving} disabled={!dirty}>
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
