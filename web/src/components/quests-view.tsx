"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Compass, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import {
  useClaimQuest,
  useCompleteQuest,
  useLaporQuest,
  useQuests,
  useRefreshQuests,
} from "@/hooks/use-quests";
import { QUEST_TYPES, type Quest, type QuestType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { QuestCard } from "./quest-card";
import { Button } from "./ui/button";
import { Memuat } from "./ui/memuat";

type Filter = QuestType | "all";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Semua" },
  ...QUEST_TYPES.map((t) => ({ value: t.value as Filter, label: t.label })),
];

/** Daftar misi dengan tab penyaring. Di web, semua misi sudah tersedia dari
 *  render server sehingga berpindah tab terasa instan (tanpa memuat ulang).
 *  Di Android, daftar diambil di perangkat lebih dulu. */
export function QuestsView({ initial }: { initial?: Quest[] }) {
  const { data: quests } = useQuests(initial);
  const complete = useCompleteQuest();
  const lapor = useLaporQuest();
  const claim = useClaimQuest();
  const refresh = useRefreshQuests();
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const list = quests ?? [];
    const base: Record<Filter, number> = { all: list.length, daily: 0, weekly: 0, monthly: 0, special: 0 };
    for (const quest of list) base[quest.type] += 1;
    return base;
  }, [quests]);

  const filtered = useMemo(() => {
    const list = quests ?? [];
    return filter === "all" ? list : list.filter((q) => q.type === filter);
  }, [quests, filter]);

  const pendingClaim = filtered.filter((q) => q.status === "completed").length;

  if (!quests) return <Memuat label="Menyiapkan misimu…" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Saring misi">
          {FILTERS.map((item) => {
            const active = filter === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item.value)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition",
                  active
                    ? "border-arcana/60 bg-arcana/15 text-white"
                    : "border-line bg-surface2/50 text-mist hover:text-white",
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                    active ? "bg-aurum/20 text-aurum" : "bg-white/5 text-mist",
                  )}
                >
                  {counts[item.value]}
                </span>
              </button>
            );
          })}
        </div>

        <Button
          size="sm"
          variant="outline"
          loading={refresh.isPending}
          onClick={() => refresh.mutate({ count: 3, types: ["daily"] })}
        >
          <Sparkles className="h-4 w-4" />
          Buat misi dengan AI
        </Button>
      </div>

      {pendingClaim > 0 ? (
        <p className="rounded-xl border border-aurum/30 bg-aurum/5 px-4 py-2.5 text-sm text-aurum">
          Ada {pendingClaim} misi selesai yang belum diklaim hadiahnya.
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <div className="panel flex flex-col items-center gap-2 px-6 py-12 text-center">
          <Compass className="h-8 w-8 text-mist" />
          <p className="text-sm font-semibold text-white">Belum ada misi di kategori ini</p>
          <p className="max-w-sm text-sm text-mist">
            Misi baru akan dibuat untukmu. Selesaikan misi yang ada untuk membuka tantangan berikutnya.
          </p>
        </div>
      ) : (
        <motion.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={quest}
                onComplete={(id, proof, proofImageUrl) =>
                  complete.mutateAsync({ id, proof, proofImageUrl })
                }
                onReport={(id, proof, proofImageUrl) =>
                  lapor.mutateAsync({ id, proof, proofImageUrl })
                }
                onClaim={claim.mutate}
                completing={complete.isPending && complete.variables?.id === quest.id}
                claiming={claim.isPending && claim.variables === quest.id}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
