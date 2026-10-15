"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import type { AdminPengajuan } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { useToast } from "../toast";
import { Button } from "../ui/button";
import { Baris, Lencana, tanggalJam } from "./bagian";

/** Kunci kueri konsol admin, dikumpulkan supaya penyegarannya tidak salah nama. */
export const pengajuanKey = ["admin-pengajuan"] as const;
export const misiKey = ["admin-misi"] as const;
export const riwayatKey = ["admin-riwayat"] as const;

/**
 * Kunci antrean pengajuan untuk satu saringan.
 *
 * Daftar disaring di server, jadi tiap saringan punya kuncinya sendiri — kalau
 * semuanya memakai satu kunci, pindah saringan akan menampilkan hasil saringan
 * sebelumnya selama data baru dimuat.
 */
export const pengajuanSaringKey = (saring: string) => [...pengajuanKey, saring] as const;

const TONE_STATUS: Record<string, "karma" | "bahaya" | "arcana" | "mist"> = {
  pending: "arcana",
  approved: "karma",
  rejected: "bahaya",
};

const LABEL_STATUS: Record<string, string> = {
  pending: "menunggu",
  approved: "disetujui",
  rejected: "ditolak",
};

/**
 * Satu pengajuan misi spesial di antrean tinjauan.
 *
 * Inilah tempat keputusan diambil, dan hanya admin yang bisa mengambilnya —
 * tidak ada jalur AI yang menyetujui. Selama statusnya masih `pending`, server
 * menolak keputusan kedua, jadi dua admin yang menekan "Setujui" bersamaan tidak
 * bisa memberi hadiah dua kali.
 */
export function BarisPengajuan({ p }: { p: AdminPengajuan }) {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);
  const [catatan, setCatatan] = useState("");

  const putus = useMutation({
    mutationFn: (status: "approved" | "rejected") =>
      api.adminPutuskanPengajuan(p.id, { status, catatan: catatan.trim() }),
    onSuccess: (hasil) => {
      // Antrean, angka "menunggu" di ringkasan, dan daftar misi semuanya ikut
      // berubah begitu satu pengajuan diputus.
      queryClient.invalidateQueries({ queryKey: pengajuanKey });
      queryClient.invalidateQueries({ queryKey: ["admin-ringkasan"] });
      queryClient.invalidateQueries({ queryKey: misiKey });
      queryClient.invalidateQueries({ queryKey: riwayatKey });
      setCatatan("");
      push({
        kind: "success",
        title: hasil.status === "approved" ? "Pengajuan disetujui" : "Pengajuan ditolak",
        desc:
          hasil.status === "approved"
            ? `${formatNumber(hasil.xp_diberikan)} XP masuk ke @${p.username}.`
            : `Keputusan ini terlihat oleh @${p.username}.`,
      });
    },
    onError: (error) => {
      push({
        kind: "error",
        title: "Gagal menyimpan keputusan",
        desc: error instanceof ApiError ? error.message : "Periksa koneksi lalu coba lagi.",
      });
    },
  });

  const menunggu = p.status === "pending";

  return (
    <Baris className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className="min-w-0 flex-1 text-sm font-semibold text-white">
          {p.judul_misi}
          <span className="ml-2 text-[11px] font-normal text-mist">
            @{p.username} · Lv {p.level_pengguna}
          </span>
        </p>
        <Lencana tone={TONE_STATUS[p.status] ?? "mist"}>{LABEL_STATUS[p.status] ?? p.status}</Lencana>
        {p.status === "approved" ? (
          <span className="text-[11px] text-mist tabular-nums">+{formatNumber(p.xp_awarded)} XP</span>
        ) : null}
      </div>

      <p className="border-l-2 border-line pl-3 text-xs leading-relaxed whitespace-pre-wrap text-mist">
        {p.bukti || "—"}
      </p>

      <p className="text-[11px] text-mist">
        Dikirim {tanggalJam(p.dikirim)}
        {p.diputus ? ` · diputus ${tanggalJam(p.diputus)}` : ""}
        {p.catatan_admin ? ` · catatan: ${p.catatan_admin}` : ""}
      </p>

      {menunggu ? (
        <div className="space-y-2.5 border-t border-line pt-3">
          <label className="block">
            <span className="mb-1.5 block text-xs text-mist">
              Catatan untuk pengguna (boleh kosong)
            </span>
            <textarea
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              rows={2}
              maxLength={1000}
              placeholder="mis. Bukti kurang jelas, kirim ulang dengan tanggal."
              className="w-full resize-y rounded-xl border border-line bg-void2/70 px-3 py-2 text-sm leading-relaxed text-white placeholder:text-mist transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              className="h-11 flex-1 sm:flex-none"
              loading={putus.isPending && putus.variables === "approved"}
              onClick={() => putus.mutate("approved")}
            >
              <Check className="h-4 w-4" />
              Setujui · {formatNumber(p.hadiah_misi)} XP
            </Button>
            <Button
              size="sm"
              variant="danger"
              className="h-11 flex-1 sm:flex-none"
              loading={putus.isPending && putus.variables === "rejected"}
              onClick={() => putus.mutate("rejected")}
            >
              <X className="h-4 w-4" />
              Tolak
            </Button>
          </div>
        </div>
      ) : null}
    </Baris>
  );
}
