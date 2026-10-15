"use client";

import { Check, ChevronDown, Gift, Sparkles } from "lucide-react";
import { useId, useState } from "react";
import { NATIVE, NATIVE_API_URL } from "@/lib/platform";
import { DIMENSION_LABEL, type Quest } from "@/lib/types";
import { cn, relativeTime } from "@/lib/utils";
import { DIMENSION_HEX } from "./dimension-radar";
import { Button } from "./ui/button";

/** Alamat gambar bukti yang bisa dibuka peramban. */
function alamatGambar(path: string) {
  return NATIVE ? `${NATIVE_API_URL}${path}` : `/api${path}`;
}

/** Keterangan singkat status misi yang sudah tidak dikerjakan. */
const KETERANGAN: Record<string, string> = {
  completed: "menunggu hadiah",
  claimed: "sudah diklaim",
  expired: "terlewat",
};

/**
 * Baris ringkas untuk misi yang sudah selesai, diklaim, atau terlewat.
 *
 * Misi seperti ini tidak perlu memakai kartu penuh setinggi misi aktif: yang
 * dibutuhkan hanya nama misi, XP, dimensi, waktu, dan statusnya. Bukti yang
 * pernah dikirim tetap utuh — cukup dibuka lewat tombol rincian.
 *
 * Misi yang menunggu hadiah tetap punya tombol klaim, karena itu satu-satunya
 * tindakan yang tersisa untuknya.
 */
export function QuestRow({
  quest,
  onClaim,
  claiming = false,
}: {
  quest: Quest;
  onClaim?: (id: string) => void;
  claiming?: boolean;
}) {
  const [buka, setBuka] = useState(false);
  const idRincian = useId();

  const adaRincian = Boolean(
    quest.proof || quest.proof_feedback || quest.proof_image_url || quest.status === "expired",
  );

  return (
    <li className="py-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          aria-hidden
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: quest.dimension ? DIMENSION_HEX[quest.dimension] : "var(--color-line)" }}
        />

        <div className="min-w-[9rem] flex-1">
          <p className="truncate text-sm font-medium text-white">{quest.title}</p>
          <p className="truncate text-[11px] text-mist">
            {quest.dimension ? DIMENSION_LABEL[quest.dimension] : "Umum"}
            {quest.completed_at ? ` · ${relativeTime(quest.completed_at)}` : ""}
            {` · ${KETERANGAN[quest.status] ?? quest.status}`}
          </p>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="shrink-0 text-xs font-semibold text-arcana">+{quest.xp_reward} XP</span>

          {quest.status === "completed" && onClaim ? (
            <Button size="sm" loading={claiming} onClick={() => onClaim(quest.id)}>
              <Gift className="h-4 w-4" />
              Klaim
            </Button>
          ) : null}

          {quest.status === "claimed" ? (
            <span className="hidden shrink-0 items-center gap-1 text-[11px] font-semibold text-karma sm:inline-flex">
              <Check className="h-3.5 w-3.5" />
              Diklaim
            </span>
          ) : null}

          {adaRincian ? (
            <button
              type="button"
              onClick={() => setBuka((v) => !v)}
              aria-expanded={buka}
              aria-controls={idRincian}
              className="shrink-0 rounded-lg p-1.5 text-mist transition hover:bg-white/5 hover:text-white"
            >
              <ChevronDown className={cn("h-4 w-4 transition-transform", buka && "rotate-180")} />
              <span className="sr-only">{buka ? "Tutup rincian misi" : "Lihat rincian misi"}</span>
            </button>
          ) : null}
        </div>
      </div>

      {buka ? (
        <div id={idRincian} className="mt-2 space-y-2 border-l border-line pl-3">
          {quest.proof ? (
            <div>
              <p className="text-[11px] font-semibold text-white">Bukti yang kamu kirim</p>
              <p className="mt-0.5 text-xs leading-relaxed text-mist">{quest.proof}</p>
            </div>
          ) : null}

          {quest.proof_image_url && !NATIVE ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={alamatGambar(quest.proof_image_url)}
              alt="Gambar bukti pengerjaan"
              className="max-h-40 rounded-lg border border-line object-cover"
            />
          ) : null}

          {quest.proof_feedback ? (
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-arcana">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {quest.proof_feedback}
            </p>
          ) : null}

          {quest.status === "expired" ? (
            <p className="text-[11px] leading-relaxed text-mist">
              Misi harian ini terlewat, jadi misi ini sudah ditutup dan nilai dimensi{" "}
              <span className="font-semibold text-white">
                {quest.dimension ? DIMENSION_LABEL[quest.dimension] : "terkait"}
              </span>{" "}
              turun sedikit. Tidak apa-apa — mulai lagi dari misi hari ini.
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
