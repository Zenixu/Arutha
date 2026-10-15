import { cn } from "@/lib/utils";
import {
  DIMENSION_LABEL,
  QUEST_STATUS_LABEL,
  QUEST_TYPES,
  type Dimension,
  type QuestStatus,
  type QuestType,
} from "@/lib/types";

export function Badge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Warna khas tiap dimensi. */
export const DIMENSION_TONE: Record<Dimension, { chip: string; text: string; bg: string }> = {
  jiwa: { chip: "border-jiwa/40 bg-jiwa/10 text-jiwa", text: "text-jiwa", bg: "bg-jiwa" },
  raga: { chip: "border-raga/40 bg-raga/10 text-raga", text: "text-raga", bg: "bg-raga" },
  harta: { chip: "border-harta/40 bg-harta/10 text-harta", text: "text-harta", bg: "bg-harta" },
  ilmu: { chip: "border-ilmu/40 bg-ilmu/10 text-ilmu", text: "text-ilmu", bg: "bg-ilmu" },
  karma: { chip: "border-karma/40 bg-karma/10 text-karma", text: "text-karma", bg: "bg-karma" },
};

export function DimensionBadge({ dimension }: { dimension: Dimension | null }) {
  if (!dimension) return null;
  return <Badge className={DIMENSION_TONE[dimension].chip}>{DIMENSION_LABEL[dimension]}</Badge>;
}

const TYPE_TONE: Record<QuestType, string> = {
  daily: "border-arcana/40 bg-arcana/10 text-arcana",
  weekly: "border-ilmu/40 bg-ilmu/10 text-ilmu",
  monthly: "border-harta/40 bg-harta/10 text-harta",
  special: "border-arcana/50 bg-arcana/10 text-arcana",
};

export function QuestTypeBadge({ type }: { type: QuestType }) {
  const label = QUEST_TYPES.find((t) => t.value === type)?.label ?? type;
  return <Badge className={TYPE_TONE[type]}>{label}</Badge>;
}

const STATUS_TONE: Record<QuestStatus, string> = {
  active: "border-line bg-white/5 text-mist",
  completed: "border-ilmu/40 bg-ilmu/10 text-ilmu",
  claimed: "border-karma/40 bg-karma/10 text-karma",
  expired: "border-bahaya/40 bg-bahaya/10 text-bahaya",
};

export function StatusBadge({ status }: { status: QuestStatus }) {
  return <Badge className={STATUS_TONE[status]}>{QUEST_STATUS_LABEL[status]}</Badge>;
}
