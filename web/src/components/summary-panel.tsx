"use client";

import { CalendarClock, CheckCircle2, Flame, Sparkles } from "lucide-react";
import { useMe } from "@/hooks/use-me";
import { useClaimStreak } from "@/hooks/use-quests";
import { ApiError } from "@/lib/api-client";
import type { Quest } from "@/lib/types";
import { formatNumber, levelProgress } from "@/lib/utils";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Term } from "./ui/term";

/**
 * Satu panel ringkasan: level & XP, rentetan hari, dan tiga angka misi.
 *
 * Sebelumnya ketiganya tiga panel terpisah dengan bentuk dan tinggi berbeda —
 * lima angka kecil memakan hampir satu layar ponsel. Sekarang semuanya duduk
 * di satu permukaan: angka besar jadi fokus, labelnya kecil di bawah angka,
 * dan pemisahnya cukup garis tipis (bukan kartu di dalam kartu).
 *
 * Penjelasan aturan rentetan hari tidak lagi ditulis permanen di kartu; ia
 * pindah ke tooltip istilah `streak` yang bisa dibuka saat diperlukan.
 *
 * Isi panel ini murni tampilan: perhitungan level, XP, rentetan, dan status
 * misi tetap dihitung server seperti sebelumnya.
 */
export function SummaryPanel({ quests }: { quests?: Quest[] }) {
  const me = useMe();
  const claim = useClaimStreak();

  const level = me.data.level;
  const { into, needed, percent } = levelProgress(me.data.xp);

  // "Sudah diklaim hari ini" datang dari server, jadi tetap benar setelah
  // halaman dimuat ulang.
  const errorStatus = (claim.error as ApiError | null)?.status;
  const sudahKlaim = me.data.streak_claimed_today || claim.isSuccess || errorStatus === 409;

  const daftar = quests ?? [];
  const angka = [
    {
      label: "Misi berjalan",
      value: daftar.filter((q) => q.status === "active").length,
      icon: CalendarClock,
      tone: "text-arcana",
    },
    {
      label: "Menunggu hadiah",
      value: daftar.filter((q) => q.status === "completed").length,
      icon: CheckCircle2,
      tone: "text-ilmu",
    },
    {
      label: "Misi diklaim",
      value: daftar.filter((q) => q.status === "claimed").length,
      icon: Flame,
      tone: "text-karma",
    },
  ];

  return (
    <section className="panel anim-rise p-4 sm:p-5" data-tour="ringkasan">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
        {/* Level & XP — progres utama, jadi bagian paling lebar. */}
        <div data-tour="level" className="flex min-w-0 flex-1 items-center gap-3.5">
          <div
            role="img"
            aria-label={`Level ${level}`}
            className="relative grid h-14 w-14 shrink-0 place-items-center"
          >
            <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
              <circle cx="50" cy="50" r="44" fill="none" stroke="#2e2856" strokeWidth="8" />
              {/* Lingkaran kemajuan digambar langsung pada nilai akhirnya —
                  tanpa animasi, supaya angkanya benar sejak gambar pertama. */}
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="url(#lvlGrad)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 44}
                strokeDashoffset={2 * Math.PI * 44 * (1 - percent / 100)}
              />
              <defs>
                <linearGradient id="lvlGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#f2c85b" />
                </linearGradient>
              </defs>
            </svg>
            <span className="text-lg font-black text-white">{level}</span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-aurum" />
                <Term name="xp">{formatNumber(me.data.xp)} XP</Term>
              </p>
              <p className="text-[11px] text-mist">
                menuju level {level + 1}{" "}
                <span className="font-semibold text-white">
                  {formatNumber(into)}/{formatNumber(needed)}
                </span>
              </p>
            </div>
            <div className="mt-2">
              <Progress
                value={percent}
                label={`Kemajuan menuju level ${level + 1}`}
                className="h-2"
              />
            </div>
          </div>
        </div>

        {/* Rentetan hari — cukup satu baris: angka, keterangan, dan tombolnya. */}
        <div
          data-tour="streak"
          className="flex items-center gap-3 lg:w-72 lg:shrink-0 lg:border-l lg:border-line lg:pl-6"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-streak/15 text-streak">
            <Flame className="h-4 w-4" />
          </span>
          <p className="min-w-0 flex-1 text-sm leading-tight font-bold text-white">
            {me.data.streak}{" "}
            <Term name="streak">
              <span className="text-xs font-medium text-mist">hari berturut-turut</span>
            </Term>
          </p>
          <Button
            size="sm"
            variant={sudahKlaim ? "outline" : "primary"}
            disabled={sudahKlaim}
            loading={claim.isPending}
            onClick={() => claim.mutate()}
          >
            {sudahKlaim ? "Sudah" : "Klaim"}
          </Button>
        </div>
      </div>

      {/* Tiga angka misi: satu baris, angka dulu, label kecil di bawahnya. */}
      <dl className="mt-4 grid grid-cols-3 divide-x divide-line border-t border-line pt-3.5">
        {angka.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="min-w-0 px-2 first:pl-0 last:pr-0">
              <dt className="flex items-center gap-1.5 text-[11px] leading-tight text-mist">
                <Icon className={`h-3.5 w-3.5 shrink-0 ${item.tone}`} />
                <span className="truncate">{item.label}</span>
              </dt>
              <dd className="mt-1 text-lg leading-none font-bold text-white">
                {quests ? item.value : "—"}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
