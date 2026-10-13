"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/** Bilah kemajuan beranimasi (mis. kemajuan XP menuju level berikutnya). */
export function Progress({
  value,
  className,
  barClassName,
  label,
}: {
  /** Nilai 0–100. */
  value: number;
  className?: string;
  barClassName?: string;
  label?: string;
}) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(safe)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("relative h-2.5 w-full overflow-hidden rounded-full bg-void2", className)}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${safe}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 22 }}
        className={cn(
          "relative h-full rounded-full bg-gradient-to-r from-arcana2 via-arcana to-aurum",
          barClassName,
        )}
      />
    </div>
  );
}
