"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Send, XCircle } from "lucide-react";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { DIMENSION_LABEL, type MisiSpesialPengguna } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { useToast } from "../toast";
import { Button } from "../ui/button";

export const misiSpesialKey = ["misi-spesial"] as const;

const TONE: Record<string, string> = {
  approved: "border-karma/40 bg-karma/10 text-karma",
  rejected: "border-bahaya/40 bg-bahaya/10 text-bahaya",
  pending: "border-arcana/40 bg-arcana/10 text-arcana",
};

/**
 * Misi spesial buatan admin.
 *
 * Bedanya dengan misi lain: penyelesaiannya TIDAK dinilai AI. Bukti yang kamu
 * kirim masuk ke antrean tinjauan, dan admin yang memutuskan. Karena itu
 * halaman ini tidak menjanjikan "selesai otomatis" — yang dijanjikan hanya
 * "menunggu tinjauan".
 */
export function MisiSpesialPengguna() {
  const { data } = useQuery({
    queryKey: misiSpesialKey,
    queryFn: api.misiSpesialSaya,
    staleTime: 30_000,
  });

  const misi = data?.misi ?? [];
  if (misi.length === 0) return null;

  return (
    <section className="panel overflow-hidden">
      <header className="px-5 py-4 sm:px-6">
        <h2 className="text-sm font-semibold text-white">Misi spesial dari admin</h2>
        <p className="mt-1 text-xs leading-relaxed text-mist">
          Misi ini dibuat langsung oleh admin, dan buktinya juga diperiksa admin — bukan AI.
          Kirim bukti sejelas mungkin supaya tinjauannya cepat.
        </p>
      </header>

      <ul className="divide-y divide-line border-t border-line">
        {misi.map((m) => (
          <li key={m.id}>
            <BarisMisiSpesial m={m} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function BarisMisiSpesial({ m }: { m: MisiSpesialPengguna }) {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);
  const [bukti, setBukti] = useState("");

  const kirim = useMutation({
    mutationFn: () => api.ajukanMisiSpesial(m.id, bukti.trim()),
    onSuccess: () => {
      setBukti("");
      queryClient.invalidateQueries({ queryKey: misiSpesialKey });
      push({
        kind: "success",
        title: "Pengajuan terkirim",
        desc: "Menunggu tinjauan admin. Hasilnya akan muncul di sini.",
      });
    },
    onError: (error) =>
      push({
        kind: "error",
        title: "Gagal mengirim pengajuan",
        desc: error instanceof ApiError ? error.message : "Periksa koneksi lalu coba lagi.",
      }),
  });

  const status = m.status_pengajuan;
  const menunggu = status === "pending";
  // Misi yang sudah disetujui sudah dibayar hadiahnya — tidak ada lagi yang
  // perlu diajukan. Yang ditolak justru boleh mencoba lagi dengan bukti lebih
  // baik, karena indeks unik di server hanya mengunci satu pengajuan `pending`.
  const bolehKirim = status === "" || status === "rejected";

  return (
    <div className="space-y-3 px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <p className="text-sm font-semibold text-white">{m.judul}</p>
        <p className="text-xs text-mist">
          {formatNumber(m.xp_reward)} XP
          {m.dimension
            ? ` · ${DIMENSION_LABEL[m.dimension as keyof typeof DIMENSION_LABEL] ?? m.dimension}`
            : ""}
          {m.min_level > 1 ? ` · minimal tingkat ${m.min_level}` : ""}
        </p>

        {status ? (
          <span
            className={`ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${TONE[status] ?? "border-line text-mist"}`}
          >
            {menunggu ? <Clock className="h-3 w-3" /> : null}
            {status === "approved" ? <CheckCircle2 className="h-3 w-3" /> : null}
            {status === "rejected" ? <XCircle className="h-3 w-3" /> : null}
            {menunggu ? "menunggu tinjauan" : status === "approved" ? "disetujui" : "ditolak"}
          </span>
        ) : null}
      </div>

      {m.deskripsi ? (
        <p className="text-xs leading-relaxed whitespace-pre-wrap text-mist">{m.deskripsi}</p>
      ) : null}

      {m.catatan_admin ? (
        <p className="border-l-2 border-line pl-3 text-xs leading-relaxed text-mist">
          <span className="font-semibold text-white">Catatan admin:</span> {m.catatan_admin}
        </p>
      ) : null}

      {menunggu ? (
        <p className="text-[11px] text-mist">
          Bukti kamu sudah masuk dan sedang menunggu keputusan admin.
        </p>
      ) : null}

      {status === "approved" ? (
        <p className="text-[11px] text-mist">
          Misi ini sudah selesai — hadiahnya sudah masuk ke akunmu.
        </p>
      ) : null}

      {bolehKirim ? (
        <div className="space-y-2">
          {status === "rejected" ? (
            <p className="text-[11px] text-mist">
              Kamu boleh mengirim ulang dengan bukti yang lebih jelas.
            </p>
          ) : null}
          <label className="block">
            <span className="mb-1.5 block text-xs text-mist">
              Bukti penyelesaian (minimal 10 huruf)
            </span>
            <textarea
              value={bukti}
              onChange={(e) => setBukti(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Ceritakan apa yang kamu kerjakan, kapan, dan bagaimana. Sebut angka bila ada."
              className="w-full resize-y rounded-xl border border-line bg-void2/70 px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-mist transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30"
            />
          </label>
          <Button
            size="sm"
            className="h-11 w-full sm:w-auto"
            loading={kirim.isPending}
            disabled={bukti.trim().length < 10}
            onClick={() => kirim.mutate()}
          >
            <Send className="h-4 w-4" />
            Kirim untuk ditinjau
          </Button>
        </div>
      ) : null}
    </div>
  );
}
