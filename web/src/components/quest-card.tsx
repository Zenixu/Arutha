"use client";

import { motion } from "framer-motion";
import { Check, Gift, Swords } from "lucide-react";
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
  onComplete?: (id: string) => void;
  onClaim?: (id: string) => void;
  completing?: boolean;
  claiming?: boolean;
}) {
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

      <div className="mt-auto flex items-center justify-end gap-2 pt-1">
        {quest.status === "active" && onComplete ? (
          <Button size="sm" variant="outline" loading={completing} onClick={() => onComplete(quest.id)}>
            <Swords className="h-4 w-4" />
            Tandai selesai
          </Button>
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
