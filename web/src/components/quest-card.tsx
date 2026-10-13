"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Gift, Send, Sparkles, Swords } from "lucide-react";
import { useState } from "react";
import type { Quest } from "@/lib/types";
import { relativeTime } from "@/lib/utils";
import { DimensionBadge, QuestTypeBadge, StatusBadge } from "./ui/badge";
import { Button } from "./ui/button";

export function QuestCard({
  quest,
  onComplete,
  onClaim,
  completing = false,
  claiming = false,
}: {
  quest: Quest;
  onComplete?: (id: string, proof?: string) => void;
  onClaim?: (id: string) => void;
  completing?: boolean;
  claiming?: boolean;
}) {
  const [buktiTerbuka, setBuktiTerbuka] = useState(false);
  const [bukti, setBukti] = useState("");

  function kirim(proof?: string) {
    onComplete?.(quest.id, proof);
    setBuktiTerbuka(false);
    setBukti("");
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      className="panel panel-glow flex flex-col gap-3 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold leading-snug text-white sm:text-base">{quest.title}</h3>
        <span className="shrink-0 rounded-lg border border-aurum/40 bg-aurum/10 px-2 py-1 text-xs font-bold text-aurum">
          +{quest.xp_reward} XP
        </span>
      </div>

      {quest.description ? (
        <p className="text-sm leading-relaxed text-mist">{quest.description}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <QuestTypeBadge type={quest.type} />
        <DimensionBadge dimension={quest.dimension} />
        <StatusBadge status={quest.status} />
        {quest.completed_at ? (
          <span className="text-[11px] text-mist/70">selesai {relativeTime(quest.completed_at)}</span>
        ) : null}
      </div>

      <AnimatePresence initial={false}>
        {buktiTerbuka && quest.status === "active" ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="space-y-2 rounded-xl border border-arcana/30 bg-arcana/5 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-arcana">
                <Sparkles className="h-3.5 w-3.5" />
                Ceritakan buktinya (opsional) — AI akan menilainya
              </p>
              <textarea
                value={bukti}
                onChange={(e) => setBukti(e.target.value)}
                rows={3}
                maxLength={1000}
                autoFocus
                placeholder="Mis. sudah jalan cepat 20 menit pagi ini, badan terasa lebih segar."
                className="w-full resize-none rounded-lg border border-line bg-surface2/60 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-mist/60 focus:border-arcana/60"
              />
              <p className="text-[11px] text-mist">
                Tanpa bukti pun misi tetap bisa diselesaikan — bukti membuat hadiah XP-mu dinilai
                lebih adil.
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="mt-auto flex flex-wrap items-center justify-end gap-2 pt-1">
        {quest.status === "active" && onComplete ? (
          buktiTerbuka ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => setBuktiTerbuka(false)}>
                Batal
              </Button>
              <Button size="sm" variant="outline" loading={completing} onClick={() => kirim()}>
                Tanpa bukti
              </Button>
              <Button size="sm" loading={completing} onClick={() => kirim(bukti.trim())}>
                <Send className="h-4 w-4" />
                Selesaikan
              </Button>
            </>
          ) : (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setBuktiTerbuka(true)}
                disabled={completing}
              >
                <Sparkles className="h-4 w-4" />
                Kirim bukti
              </Button>
              <Button size="sm" loading={completing} onClick={() => kirim()}>
                <Swords className="h-4 w-4" />
                Tandai selesai
              </Button>
            </>
          )
        ) : null}

        {quest.status === "completed" && onClaim ? (
          <Button size="sm" loading={claiming} onClick={() => onClaim(quest.id)}>
            <Gift className="h-4 w-4" />
            Klaim hadiah
          </Button>
        ) : null}

        {quest.status === "claimed" ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-karma">
            <Check className="h-4 w-4" />
            Sudah diklaim
          </span>
        ) : null}
      </div>
    </motion.article>
  );
}
