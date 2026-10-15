"use client";

import { AnimatePresence, motion } from "framer-motion";
import { HeartHandshake, Lightbulb } from "lucide-react";
import { useState } from "react";
import { useMentalCheck } from "@/hooks/use-ai";
import { MOODS } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

/** Cek kondisi emosi: pilih suasana hati, AI memberi refleksi + satu langkah kecil. */
export function MentalCheck() {
  const [mood, setMood] = useState<string>("");
  const [note, setNote] = useState("");
  const check = useMentalCheck();

  return (
    <div className="panel panel-glow space-y-4 p-4 sm:p-5" data-tour="pendamping-cek">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-jiwa/20 text-jiwa">
          <HeartHandshake className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-white">Cek kondisi emosi</h2>
          <p className="mt-0.5 text-xs text-mist">
            Ceritakan perasaanmu hari ini. Soul Guard akan menanggapinya dengan tenang.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {MOODS.map((m) => {
          const dipilih = m === mood;
          return (
            <button
              key={m}
              type="button"
              aria-pressed={dipilih}
              onClick={() => setMood(m)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                dipilih
                  ? "border-jiwa/60 bg-jiwa/15 text-white"
                  : "border-line bg-surface2/50 text-mist hover:text-white",
              )}
            >
              {m}
            </button>
          );
        })}
      </div>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
        maxLength={1000}
        placeholder="Opsional: apa yang membuatmu merasa begitu? (mis. banyak tugas menumpuk)"
        className="w-full resize-none rounded-xl border border-line bg-surface2/60 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-mist focus:border-jiwa/60"
      />

      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] text-mist">{note.length}/1000</span>
        <Button
          size="sm"
          variant="outline"
          loading={check.isPending}
          disabled={!mood}
          onClick={() => check.mutate({ mood, note })}
        >
          <HeartHandshake className="h-4 w-4" />
          Minta tanggapan
        </Button>
      </div>

      <AnimatePresence mode="wait">
        {check.data ? (
          <motion.div
            key={`${check.data.reflection}-${check.data.tone}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="space-y-3 rounded-2xl border border-jiwa/30 bg-jiwa/5 p-4"
          >
            <p className="text-sm leading-relaxed text-white">{check.data.reflection}</p>
            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface2/50 p-3">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-arcana" />
              <div>
                <p className="text-xs font-semibold text-arcana">Satu langkah kecil</p>
                <p className="mt-0.5 text-sm leading-relaxed text-mist">{check.data.suggestion}</p>
              </div>
            </div>
            <p className="text-[10px] text-mist">
              {check.data.fallback ? "tanggapan cadangan" : `ditanggapi ${check.data.provider}`}
              {check.data.model ? ` · ${check.data.model}` : ""}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
