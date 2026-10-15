"use client";

import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api-client";
import type { AdminDashboard } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { AdminBroadcast } from "./admin-broadcast";
import { KelolaMisi } from "./admin/kelola-misi";
import { KelolaPengguna } from "./admin/kelola-pengguna";
import { RingkasanAdmin } from "./admin/ringkasan-admin";
import { RiwayatAdmin } from "./admin/riwayat-admin";

export const adminKey = ["admin-ringkasan"] as const;

/**
 * Bagian konsol admin.
 *
 * Dibagi jadi tab, bukan satu halaman panjang, karena pekerjaan admin berbeda
 * jenis: melihat keadaan, mengurus satu akun, mengurus misi, menelusuri jejak,
 * dan menyiarkan surat. Menggabungkan semuanya jadi satu gulungan membuat
 * tombol berbahaya (hapus akun) hanya satu gulir dari tombol sehari-hari.
 */
const TAB = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "pengguna", label: "Pengguna" },
  { id: "misi", label: "Misi spesial" },
  { id: "riwayat", label: "Riwayat" },
  { id: "siaran", label: "Siaran" },
] as const;

type TabId = (typeof TAB)[number]["id"];

/**
 * Konsol admin.
 *
 * Hanya pemegang role admin yang bisa membukanya, dan server tetap memeriksa
 * role-nya sendiri lewat `middleware.RequireAdmin` di setiap jalur `/admin` —
 * menyembunyikan menu bukan pengamanan.
 */
export function AdminDashboardView({ initial }: { initial?: AdminDashboard | null }) {
  const [tab, setTab] = useState<TabId>("ringkasan");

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
        <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
          <ShieldCheck className="h-6 w-6 shrink-0 text-arcana" aria-hidden />
          Konsol admin
        </h1>
        <p className="mt-1.5 text-sm text-mist">
          <span className="text-white tabular-nums">{formatNumber(r.total_pengguna)}</span> pengguna ·{" "}
          <span className="text-white tabular-nums">{formatNumber(r.aktif_7_hari)}</span> aktif 7 hari
          {r.menunggu_tinjauan > 0 ? (
            <>
              {" · "}
              <span className="font-semibold text-arcana tabular-nums">
                {formatNumber(r.menunggu_tinjauan)} pengajuan menunggu
              </span>
            </>
          ) : (
            " · antrean pengajuan bersih"
          )}
        </p>
      </header>

      <nav
        className="flex flex-wrap gap-x-5 gap-y-1 border-b border-line"
        aria-label="Bagian konsol admin"
      >
        {TAB.map((t) => {
          const aktif = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={aktif ? "page" : undefined}
              className={cn(
                "-mb-px flex items-center gap-1.5 border-b-2 px-0.5 pt-1 pb-2.5 text-sm transition",
                aktif
                  ? "border-arcana font-semibold text-white"
                  : "border-transparent text-mist hover:text-white",
              )}
            >
              {t.label}
              {t.id === "misi" && r.menunggu_tinjauan > 0 ? (
                <span className="rounded-full border border-arcana/40 bg-arcana/10 px-1.5 text-[10px] font-semibold text-arcana tabular-nums">
                  {formatNumber(r.menunggu_tinjauan)}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {tab === "ringkasan" ? (
        <RingkasanAdmin data={data} keMisi={() => setTab("misi")} />
      ) : tab === "pengguna" ? (
        <KelolaPengguna />
      ) : tab === "misi" ? (
        <KelolaMisi />
      ) : tab === "riwayat" ? (
        <RiwayatAdmin />
      ) : (
        <AdminBroadcast />
      )}
    </div>
  );
}
