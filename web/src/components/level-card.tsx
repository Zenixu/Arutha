"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useMe } from "@/hooks/use-me";
import { formatNumber, levelProgress } from "@/lib/utils";
import { Progress } from "./ui/progress";
import { Term } from "./ui/term";

/** Kartu level & XP: cincin level, bilah kemajuan, total XP. */
export function LevelCard() {
  const me = useMe();
  const { into, needed, percent } = levelProgress(me.data.xp);

  return (
    <div className="panel panel-glow relative overflow-hidden p-5 sm:p-6">
      <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-arcana/20 blur-3xl" />

      <div className="relative flex items-center gap-5">
        <div className="relative grid h-20 w-20 shrink-0 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
            <circle cx="50" cy="50" r="44" fill="none" stroke="#2e2856" strokeWidth="7" />
            <motion.circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="url(#lvlGrad)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 44}
              initial={{ strokeDashoffset: 2 * Math.PI * 44 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 44 * (1 - percent / 100) }}
              transition={{ type: "spring", stiffness: 90, damping: 20 }}
            />
            <defs>
              <linearGradient id="lvlGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" />
                <stop offset="100%" stopColor="#f2c85b" />
              </linearGradient>
            </defs>
          </svg>
          <span className="text-2xl font-black text-white">{me.data.level}</span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-mist">
            <Term name="level" />
          </p>
          <p className="text-lg font-bold text-white">
            Level {me.data.level}
            <span className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-aurum">
              <Sparkles className="h-3.5 w-3.5" />
              {formatNumber(me.data.xp)} XP
            </span>
          </p>

          <div className="mt-3">
            <div className="mb-1.5 flex justify-between text-[11px] text-mist">
              <span>
                Menuju level {me.data.level + 1}
              </span>
              <span className="font-semibold text-white">
                {formatNumber(into)}/{formatNumber(needed)} XP
              </span>
            </div>
            <Progress value={percent} label="Kemajuan menuju level berikutnya" />
            <p className="mt-2 text-[11px] leading-relaxed text-mist">
              Level 2 butuh 1.000 XP, lalu setiap level berikutnya bertambah 500 XP.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
