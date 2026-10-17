"use client";

import { Gift } from "lucide-react";
import { useMemo, useState } from "react";
import { useQuests } from "@/hooks/use-quests";
import { QUEST_TYPES, type Quest, type QuestType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BuatMisiAI } from "./buat-misi-ai";
import { QuestBoard } from "./quest-board";
import { Memuat } from "../ui/memuat";

type Filter = QuestType | "all";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Semua" },
  ...QUEST_TYPES.map((t) => ({ value: t.value as Filter, label: t.label })),
];

/** Daftar misi dengan tab penyaring. Di web, semua misi sudah tersedia dari
 *  render server sehingga berpindah tab terasa instan (tanpa memuat ulang).
 *  Di Android, daftar diambil di perangkat lebih dulu.
 *
 *  Pengelompokannya sama dengan dashboard (perlu dikerjakan · menunggu hadiah ·
 *  riwayat) — lihat `QuestBoard`. */
export function QuestsView({ initial }: { initial?: Quest[] }) {
  const { data: quests } = useQuests(initial);
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const list = quests ?? [];
    const base: Record<Filter, number> = {
      all: list.length,
      daily: 0,
      weekly: 0,
      monthly: 0,
      special: 0,
    };
    for (const quest of list) base[quest.type] += 1;
    return base;
  }, [quests]);

  const pendingClaim = useMemo(
    () =>
      (quests ?? []).filter(
        (q) => q.status === "completed" && (filter === "all" || q.type === filter),
      ).length,
    [quests, filter],
  );

  if (!quests) return <Memuat label="Menyiapkan misimu…" />;

  return (
    <div className="space-y-3">
      {/* Satu baris saringan saja, juga di ponsel. Di layar ponsel stripnya
          memakai lebar penuh dan bisa digeser ke samping (ujung kanannya
          memudar sebagai tanda masih ada saringan lain); tombol misi AI
          dipindah ke baris judul halaman. Di layar lebar keduanya muat
          berdampingan, jadi tombolnya kembali ke baris ini. */}
      <div className="flex items-center gap-3">
        <div
          role="tablist"
          aria-label="Saring misi"
          data-tour="misi-saring"
          className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,#000_calc(100%-34px),transparent)]"
        >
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
                  "inline-flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition sm:px-3 sm:text-sm",
                  active
                    ? "border-arcana/60 bg-arcana/15 text-white"
                    : "border-line bg-surface2/50 text-mist hover:text-white",
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                    active ? "bg-arcana/20 text-arcana" : "bg-white/5 text-mist",
                  )}
                >
                  {counts[item.value]}
                </span>
              </button>
            );
          })}
        </div>

        <BuatMisiAI className="hidden sm:inline-flex" tour="misi-ai" />
      </div>

      {pendingClaim > 0 ? (
        <p className="flex items-center gap-2 rounded-xl border border-arcana/30 bg-arcana/5 px-3.5 py-2 text-[13px] text-arcana">
          <Gift className="h-4 w-4 shrink-0" />
          Ada {pendingClaim} misi selesai yang belum diklaim hadiahnya.
        </p>
      ) : null}

      <QuestBoard initial={initial} filter={filter} />
    </div>
  );
}
