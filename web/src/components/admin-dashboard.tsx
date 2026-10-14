"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  CalendarCheck,
  Flame,
  Gauge,
  Mail,
  ShieldCheck,
  Swords,
  Target,
  TrendingDown,
  UserCog,
  UserPlus,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { api } from "@/lib/api-client";
import { DIMENSION_LABEL, DIMENSIONS, type AdminDashboard, type PenggunaAdmin } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { AdminBroadcast } from "./admin-broadcast";
import { AiStatusPanel } from "./ai-status-panel";

export const adminKey = ["admin-ringkasan"] as const;

/** Satu kartu angka di dasbor admin. */
function KartuAngka({
  icon,
  label,
  value,
  hint,
  tone = "text-arcana",
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: string;
}) {
  return (
    <div className="panel flex items-start gap-3 p-4">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 ${tone}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-mist">{label}</p>
        <p className="mt-0.5 text-xl leading-none font-bold text-white">{value}</p>
        {hint ? <p className="mt-1 text-[11px] text-mist/70">{hint}</p> : null}
      </div>
    </div>
  );
}

/** Tanggal "2026-10-14T03:58:09Z" → "14 Okt 2026". */
function tanggalSingkat(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

/** Satu baris pengguna: di layar sempit cukup nama + level, dimensi muncul di layar lebar. */
function BarisPengguna({ p }: { p: PenggunaAdmin }) {
  const dimensi = DIMENSIONS.map((d) => ({ label: DIMENSION_LABEL[d], nilai: p[d] }));

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-4 py-3 first:border-t-0">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{p.nama || p.username}</p>
        <p className="truncate text-[11px] text-mist">
          @{p.username}
          {p.role === "admin" ? <span className="ml-2 text-aurum">admin</span> : null}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2 text-[11px]">
        <span className="rounded-full border border-aurum/40 bg-aurum/10 px-2 py-0.5 font-semibold text-aurum">
          Lv {p.level}
        </span>
        <span className="rounded-full border border-line px-2 py-0.5 text-mist">
          {formatNumber(p.xp)} XP
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-harta/40 bg-harta/10 px-2 py-0.5 font-semibold text-harta">
          <Flame className="h-3 w-3" />
          {p.streak}
        </span>
      </div>

      <div className="hidden shrink-0 items-center gap-2 lg:flex">
        {dimensi.map(({ label, nilai }) => (
          <span
            key={label}
            title={`${label}: ${nilai}`}
            className="rounded-lg border border-line bg-void2/60 px-2 py-1 text-[10px] text-mist"
          >
            {label.slice(0, 4)} <span className="font-bold text-white">{nilai}</span>
          </span>
        ))}
      </div>

      <div className="shrink-0 text-right text-[11px] text-mist lg:w-32">
        <p className="text-mist/60">aktif</p>
        <p>{p.terakhir_aktif || "belum pernah"}</p>
        <p className="mt-0.5 text-mist/60">gabung {tanggalSingkat(p.dibuat)}</p>
      </div>
    </li>
  );
}

/**
 * Dasbor admin.
 *
 * Hanya pemegang role admin yang bisa membukanya, dan server tetap memeriksa
 * role-nya sendiri lewat middleware — menyembunyikan menu bukan pengamanan.
 */
export function AdminDashboardView({ initial }: { initial?: AdminDashboard | null }) {
  const { data } = useQuery({
    queryKey: adminKey,
    queryFn: api.adminRingkasan,
    initialData: initial ?? undefined,
    staleTime: 60_000,
  });

  if (!data) {
    return (
      <div className="panel p-6 text-sm text-mist">
        Ringkasan admin belum bisa dimuat. Periksa koneksi lalu muat ulang halaman.
      </div>
    );
  }

  const r = data.ringkasan;

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
          <ShieldCheck className="h-6 w-6 text-aurum" />
          Dasbor admin
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Ringkasan pemakaian Arutha: jumlah peserta, aktivitas misi, dan keadaan mesin AI. Halaman
          ini hanya terbuka untuk akun admin.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KartuAngka
          icon={<Users className="h-5 w-5" />}
          label="Total pengguna"
          value={formatNumber(r.total_pengguna)}
          hint={`${r.sudah_perkenalan} sudah perkenalan · ${r.jumlah_admin} admin`}
        />
        <KartuAngka
          icon={<Activity className="h-5 w-5" />}
          label="Aktif 7 hari terakhir"
          value={formatNumber(r.aktif_7_hari)}
          hint="Pernah membuka Arutha"
          tone="text-karma"
        />
        <KartuAngka
          icon={<UserPlus className="h-5 w-5" />}
          label="Daftar 7 hari terakhir"
          value={formatNumber(r.baru_7_hari)}
          hint="Akun baru"
          tone="text-ilmu"
        />
        <KartuAngka
          icon={<Gauge className="h-5 w-5" />}
          label="Rata-rata level"
          value={formatNumber(r.rata_level)}
          hint="Dari seluruh pengguna"
          tone="text-harta"
        />
        <KartuAngka
          icon={<Swords className="h-5 w-5" />}
          label="Total misi"
          value={formatNumber(r.total_misi)}
          hint={`${r.misi_berjalan} berjalan · ${r.misi_selesai} selesai`}
        />
        <KartuAngka
          icon={<Target className="h-5 w-5" />}
          label="Misi diklaim"
          value={formatNumber(r.misi_diklaim)}
          hint="Sudah berpindah jadi XP"
          tone="text-karma"
        />
        <KartuAngka
          icon={<TrendingDown className="h-5 w-5" />}
          label="Misi terlewat"
          value={formatNumber(r.misi_terlewat)}
          hint="Misi harian yang kedaluwarsa"
          tone="text-raga"
        />
        <KartuAngka
          icon={<CalendarCheck className="h-5 w-5" />}
          label="Laporan harian"
          value={formatNumber(r.total_laporan)}
          hint={`${r.tarot_dibuka} kartu tarot dibuka`}
          tone="text-ilmu"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <KartuAngka
          icon={<UserCog className="h-5 w-5" />}
          label="Ganti nama"
          value={formatNumber(r.ganti_nama)}
          hint="Jatah 3× per 7 hari"
          tone="text-arcana"
        />
        <KartuAngka
          icon={<Mail className="h-5 w-5" />}
          label="Surat belum dibaca"
          value={formatNumber(r.surat_belum_dibaca)}
          hint="Di seluruh kotak surat"
          tone="text-aurum"
        />
      </div>

      <section className="panel anim-rise overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-white">Pengguna terbaru</h2>
            <p className="text-xs text-mist">
              {data.pengguna.length} akun terakhir mendaftar (maksimal {data.batas}).
            </p>
          </div>
        </div>
        {data.pengguna.length === 0 ? (
          <p className="border-t border-line px-4 py-6 text-sm text-mist">Belum ada pengguna.</p>
        ) : (
          <ul>
            {data.pengguna.map((p) => (
              <BarisPengguna key={p.id} p={p} />
            ))}
          </ul>
        )}
      </section>

      <AdminBroadcast />

      <AiStatusPanel />

      <p className="text-[11px] leading-relaxed text-mist/70">
        Catatan: angka di atas dihitung langsung dari database saat halaman dibuka, jadi selalu
        mengikuti keadaan terbaru. Tanggal &quot;aktif&quot; memakai tanggal terakhir pengguna
        membuka Arutha.
      </p>
    </div>
  );
}
