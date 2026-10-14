"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo } from "react";
import { useClaimQuest, useCompleteQuest, useLaporQuest, useQuests } from "@/hooks/use-quests";
import type { Quest } from "@/lib/types";
import { QuestCard } from "./quest-card";
import { Memuat } from "./ui/memuat";

/** Misi yang menunggu diklaim ditampilkan lebih dulu, lalu yang masih berjalan.
 *  Misi yang sudah terlewat (kedaluwarsa) ditaruh paling belakang. */
const ORDER: Record<Quest["status"], number> = { completed: 0, active: 1, claimed: 2, expired: 3 };

export function QuestBoard({ initial, limit = 4 }: { initial?: Quest[]; limit?: number }) {
  const { data } = useQuests(initial);
  const complete = useCompleteQuest();
  const lapor = useLaporQuest();
  const claim = useClaimQuest();

  const quests = useMemo(
    () => [...(data ?? [])].sort((a, b) => ORDER[a.status] - ORDER[b.status]).slice(0, limit),
    [data, limit],
  );

  if (!data) return <Memuat label="Menyiapkan misimu…" />;

  if (quests.length === 0) {
    return (
      <div className="panel px-6 py-10 text-center">
        <p className="text-sm font-semibold text-white">Belum ada misi untukmu</p>
        <p className="mt-1 text-sm text-mist">
          Misi baru akan segera dibuat. Selesaikan misi yang ada untuk membuka tantangan berikutnya.
        </p>
      </div>
    );
  }

  return (
    <motion.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <AnimatePresence mode="popLayout">
        {quests.map((quest) => (
          <QuestCard
            key={quest.id}
            quest={quest}
            onComplete={(id, proof, proofImageUrl) =>
              complete.mutateAsync({ id, proof, proofImageUrl })
            }
            onReport={(id, proof, proofImageUrl) => lapor.mutateAsync({ id, proof, proofImageUrl })}
            onClaim={claim.mutate}
            completing={complete.isPending && complete.variables?.id === quest.id}
            claiming={claim.isPending && claim.variables === quest.id}
          />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}
