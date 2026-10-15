"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  CalendarCheck,
  Flame,
  Gauge,
  Mail,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  UserCog,
  UserPlus,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { api } from "@/lib/api-client";
import { DIMENSION_LABEL, DIMENSIONS, type AdminDashboard, type PenggunaAdmin } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { AdminBroadcast } from "./admin-broadcast";
import { Progress } from "./ui/progress";

export const adminKey = ["admin-ringkasan"] as const;

/**
 * Kartu angka utama (bagian "Peserta").
 *
 * Susunannya tetap sama di semua kartu: ikon + label, angka besar, keterangan,
 * lalu bilah rasio bila pembaginya memang diketahui. Rasio inilah yang membuat
 * angkanya berguna — "10 pengguna aktif" baru berarti setelah terbaca "dari 11".
 */
function KartuUtama({
  icon,
  label,
  value,
  hint,
  bar,
  tone = "text-arcana",
  barClass = "bg-arcana",
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  bar?: { nilai: number; dari: number; teks: string };
  tone?: string;
  barClass?: string;
}) {
  const persen = bar && bar.dari > 0 ? Math.round((bar.nilai / bar.dari) * 100) : 0;

  return (
    <div className="panel flex flex-col gap-1.5 p-3.5 sm:p-4">
      <div className="flex items-center gap-2">
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 ${tone}`}>
          {icon}
        </span>
        <p className="min-w-0 text-xs leading-tight text-mist">{label}</p>
      </div>
      <p className="text-2xl leading-none font-bold text-white">{value}</p>
      {hint ? <p className="text-[11px] text-mist">{hint}</p> : null}
      {bar ? (
        <div className="mt-0.5">
          <Progress value={persen} className="h-1.5" barClassName={barClass} label={bar.teks} />
          <p className="mt-1 text-[11px] text-mist">{bar.teks}</p>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Satu keadaan misi di dalam panel "Misi".
 *
 * Titik warnanya sama dengan potongan bilah bertumpuk di atasnya, jadi mata bisa
 * mencocokkan potongan dengan angkanya tanpa membaca ulang labelnya.
 */
function AngkaMisi({ warna, label, nilai }: { warna: string; label: string; nilai: number }) {
  return (
    <div className="flex items-baseline gap-2 sm:flex-col sm:items-start sm:gap-0.5">
      <span className="flex items-center gap-1.5 text-[11px] text-mist">
        <span className={`h-2 w-2 shrink-0 rounded-full ${warna}`} />
        {label}
      </span>
      <span className="text-lg leading-none font-bold text-white">{formatNumber(nilai)}</span>
    </div>
  );
}

/** Satu keterangan ringkas di bagian "Aktivitas lain" — satu baris, bukan satu kartu. */
function Keterangan({
  icon,
  label,
  nilai,
  hint,
  tone = "text-mist",
}: {
  icon: ReactNode;
  label: string;
  nilai: string;
  hint?: string;
  tone?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-void2/40 px-3 py-2">
      <span className="flex min-w-0 items-center gap-2">
        <span className={`shrink-0 ${tone}`}>{icon}</span>
        <span className="min-w-0">
          <span className="block truncate text-[11px] leading-tight text-mist">{label}</span>
          {hint ? <span className="block truncate text-[10px] leading-tight text-mist/70">{hint}</span> : null}
        </span>
      </span>
      <span className="shrink-0 text-base leading-none font-bold text-white">{nilai}</span>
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

/**
 * Satu baris pengguna.
 *
 * Di layar sempit baris ini menjadi tiga tingkat saja — nama (dengan lencana dan
 * angka pokoknya), nama pengguna, lalu tanggal — sedangkan lima dimensi baru
 * muncul di layar lebar. Urutannya diatur lewat `order-*` supaya susunan desktop
 * tetap satu baris tanpa menyusun ulang DOM.
 */
function BarisPengguna({ p }: { p: PenggunaAdmin }) {
  const dimensi = DIMENSIONS.map((d) => ({ label: DIMENSION_LABEL[d], nilai: p[d] }));

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 first:border-t-0">
      <div className="order-1 min-w-0 flex-1">
        <p className="text-sm leading-tight font-semibold break-words text-white">
          {p.nama || p.username}
          {p.role === "admin" ? (
            <span className="ml-2 rounded-full border border-arcana/40 bg-arcana/10 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-arcana">
              admin
            </span>
          ) : null}
        </p>
        <p className="truncate text-[11px] text-mist">@{p.username}</p>
      </div>

      <div className="order-2 flex shrink-0 items-center gap-2 text-[11px]">
        <span className="rounded-full border border-arcana/40 bg-arcana/10 px-2 py-0.5 font-semibold text-arcana">
          Lv {p.level}
        </span>
        <span className="rounded-full border border-line px-2 py-0.5 text-mist">
          {formatNumber(p.xp)} XP
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-streak/40 bg-streak/10 px-2 py-0.5 font-semibold text-streak">
          <Flame className="h-3 w-3" />
          {p.streak}
        </span>
      </div>

      <div className="order-4 hidden shrink-0 items-center gap-2 lg:order-3 lg:flex">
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

      <p className="order-3 w-full text-[11px] text-mist lg:order-4 lg:w-44 lg:shrink-0 lg:text-right">
        aktif {p.terakhir_aktif || "belum pernah"} · gabung {tanggalSingkat(p.dibuat)}
      </p>
    </li>
  );
}

/** Judul bagian di dasbor admin. */
function JudulBagian({ icon, judul }: { icon: ReactNode; judul: string }) {
  return (
    <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
      {icon}
      {judul}
    </h2>
  );
}

/**
 * Dasbor admin.
 *
 * Hanya pemegang role admin yang bisa membukanya, dan server tetap memeriksa
 * role-nya sendiri lewat middleware — menyembunyikan menu bukan pengamanan.
 *
 * Susunan halaman ini sengaja berkelompok: empat angka pokok tentang peserta,
 * satu panel misi yang keadaannya harus bisa dijumlahkan sendiri oleh pembaca,
 * lalu aktivitas lain yang cukup ditulis sebagai satu baris keterangan.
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

  // Empat keadaan misi. Jumlahnya sama dengan total misi, jadi bilah bertumpuk
  // di bawah ini bisa dibaca sebagai satu kesatuan — bukan empat angka lepas.
  const segmen = [
    { label: "Berjalan", nilai: r.misi_berjalan, warna: "bg-ilmu" },
    { label: "Menunggu klaim", nilai: r.misi_selesai, warna: "bg-arcana" },
    { label: "Diklaim", nilai: r.misi_diklaim, warna: "bg-karma" },
    { label: "Terlewat", nilai: r.misi_terlewat, warna: "bg-bahaya" },
  ];
  const jumlahSegmen = segmen.reduce((n, s) => n + s.nilai, 0);

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
          <ShieldCheck className="h-6 w-6 text-arcana" />
          Dasbor admin
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Keadaan Arutha hari ini: peserta, perjalanan misi, dan aktivitas lain. Halaman ini hanya
          terbuka untuk akun admin.
        </p>
      </header>

      <section className="space-y-2.5">
        <JudulBagian icon={<Users className="h-4 w-4 text-arcana" />} judul="Peserta" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KartuUtama
            icon={<Users className="h-4 w-4" />}
            label="Total pengguna"
            value={formatNumber(r.total_pengguna)}
            hint={r.jumlah_admin > 0 ? `${formatNumber(r.jumlah_admin)} akun admin` : "tanpa akun admin"}
            bar={{
              nilai: r.sudah_perkenalan,
              dari: r.total_pengguna,
              teks: `${formatNumber(r.sudah_perkenalan)} dari ${formatNumber(r.total_pengguna)} sudah perkenalan`,
            }}
          />
          <KartuUtama
            icon={<Activity className="h-4 w-4" />}
            label="Aktif 7 hari"
            value={formatNumber(r.aktif_7_hari)}
            tone="text-karma"
            barClass="bg-karma"
            bar={{
              nilai: r.aktif_7_hari,
              dari: r.total_pengguna,
              teks: `dari ${formatNumber(r.total_pengguna)} pengguna`,
            }}
          />
          <KartuUtama
            icon={<UserPlus className="h-4 w-4" />}
            label="Daftar 7 hari"
            value={formatNumber(r.baru_7_hari)}
            hint="Akun baru masuk"
            tone="text-ilmu"
          />
          <KartuUtama
            icon={<Gauge className="h-4 w-4" />}
            label="Rata-rata level"
            value={formatNumber(r.rata_level)}
            hint="Dari seluruh pengguna"
            tone="text-arcana"
          />
        </div>
      </section>

      <section className="panel anim-rise p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <JudulBagian icon={<Swords className="h-4 w-4 text-arcana" />} judul="Misi" />
          <p className="text-xs text-mist">
            <span className="font-bold text-white">{formatNumber(r.total_misi)}</span> misi dibuat
            sejauh ini
          </p>
        </div>

        {/* Bilah bertumpuk: satu pandangan untuk proporsi keempat keadaan misi. */}
        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-void2" aria-hidden="true">
          {segmen.map((s) =>
            s.nilai > 0 ? (
              <span
                key={s.label}
                style={{ width: `${(s.nilai / (jumlahSegmen || 1)) * 100}%` }}
                className={s.warna}
              />
            ) : null,
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-4">
          {segmen.map((s) => (
            <AngkaMisi key={s.label} warna={s.warna} label={s.label} nilai={s.nilai} />
          ))}
        </div>

        <p className="mt-3.5 flex items-start gap-2 border-t border-line pt-3 text-[11px] leading-relaxed text-mist">
          <CalendarCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ilmu" />
          <span>
            <span className="font-bold text-white">{formatNumber(r.total_laporan)}</span> laporan
            harian tercatat — catatan kemajuan yang jadi syarat membuka misi mingguan dan bulanan.
          </span>
        </p>
      </section>

      <section className="space-y-2.5">
        <JudulBagian icon={<Sparkles className="h-4 w-4 text-arcana" />} judul="Aktivitas lain" />
        <div className="grid gap-2 sm:grid-cols-3">
          <Keterangan
            icon={<Target className="h-4 w-4" />}
            label="Kartu tarot dibuka"
            hint="Tarik kartu harian"
            nilai={formatNumber(r.tarot_dibuka)}
            tone="text-arcana"
          />
          <Keterangan
            icon={<UserCog className="h-4 w-4" />}
            label="Ganti nama"
            hint="Jatah 3× per 7 hari"
            nilai={formatNumber(r.ganti_nama)}
            tone="text-ilmu"
          />
          <Keterangan
            icon={<Mail className="h-4 w-4" />}
            label="Surat belum dibaca"
            hint="Di seluruh kotak surat"
            nilai={formatNumber(r.surat_belum_dibaca)}
            tone="text-arcana"
          />
        </div>
      </section>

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

      <p className="text-[11px] leading-relaxed text-mist">
        Catatan: angka di atas dihitung langsung dari database saat halaman dibuka, jadi selalu
        mengikuti keadaan terbaru. Tanggal &quot;aktif&quot; memakai tanggal terakhir pengguna
        membuka Arutha.
      </p>
    </div>
  );
}
