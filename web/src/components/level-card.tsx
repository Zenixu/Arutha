"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useMe } from "@/hooks/use-me";
import { formatNumber, levelProgress } from "@/lib/utils";
import { Progress } from "./ui/progress";
import { Term } from "./ui/term";

/**
 * Kartu level & XP.
 *
 * Angka level sengaja hanya ditulis **sekali** (di dalam cincin) dan XP hanya
 * muncul di satu baris: sebelumnya kata "Level" dan angka XP terulang di tiga
 * tempat dalam satu kartu, yang membuat kartunya tinggi tanpa menambah
 * informasi baru. Aturan kenaikan XP (1.000 XP lalu +500 per level) tetap
 * dijelaskan di Codex dan di tooltip, jadi tidak perlu ditulis di kartu ini.
 */
export function LevelCard() {
  const me = useMe();
  const level = me.data.level;
  const { into, needed, percent } = levelProgress(me.data.xp);

  return (
    <div className="panel panel-glow flex items-center gap-4 p-5 sm:p-6">
      <div
        role="img"
        aria-label={`Level ${level}`}
        className="relative grid h-16 w-16 shrink-0 place-items-center"
      >
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#2e2856" strokeWidth="8" />
          <motion.circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="url(#lvlGrad)"
            strokeWidth="8"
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
        <span className="text-xl font-black text-white">{level}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <p className="inline-flex items-center gap-1.5 text-base font-bold text-white">
            <Sparkles className="h-4 w-4 shrink-0 text-aurum" />
            <Term name="xp">{formatNumber(me.data.xp)} XP</Term>
          </p>
          <p className="text-[11px] text-mist">
            menuju level {level + 1}{" "}
            <span className="font-semibold text-white">
              {formatNumber(into)}/{formatNumber(needed)} XP
            </span>
          </p>
        </div>
        <div className="mt-2.5">
          <Progress value={percent} label={`Kemajuan menuju level ${level + 1}`} />
        </div>
      </div>
    </div>
  );
}
