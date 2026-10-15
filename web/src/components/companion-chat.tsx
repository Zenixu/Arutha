"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CornerDownLeft, Send, Sparkles, User } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useChat } from "@/hooks/use-ai";
import { api } from "@/lib/api-client";
import type { ChatLog, ChatTurn, CompanionMode } from "@/lib/types";
import { COMPANION_MODES } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

interface Bubble extends ChatTurn {
  id: number;
  provider?: string;
  model?: string;
  fallback?: boolean;
}

/** Contoh pertanyaan supaya pengguna baru langsung bisa mencoba. */
const SARAN: Record<CompanionMode, string[]> = {
  arbiter: [
    "Buatkan aku rencana belajar 7 hari yang realistis.",
    "Aku menunda tugas besar. Bantu pecah jadi langkah kecil.",
    "Tuliskan kode HTML sederhana untuk halaman profil.",
  ],
  soulguard: [
    "Aku cemas besok ada presentasi.",
    "Hari ini berat, aku butuh ditenangkan.",
    "Bantu aku menenangkan pikiran sebelum tidur.",
  ],
};

function logKeGiliran(logs: ChatLog[]): Bubble[] {
  const out: Bubble[] = [];
  let id = 0;
  // logs datang terbaru-dulu; balik agar urut waktu.
  for (const log of [...logs].reverse()) {
    out.push({ id: ++id, role: "user", content: log.message });
    if (log.response) {
      out.push({ id: ++id, role: "assistant", content: log.response });
    }
  }
  return out;
}

function TitikMengetik() {
  return (
    <span className="inline-flex items-center gap-1" aria-label="Pendamping sedang menyusun jawaban">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-arcana"
          animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}

export function CompanionChat({ initial = [] }: { initial?: ChatLog[] }) {
  const [mode, setMode] = useState<CompanionMode>("arbiter");
  const [pesan, setPesan] = useState("");
  const [bubbles, setBubbles] = useState<Bubble[]>(() => logKeGiliran(initial));
  const chat = useChat();
  const ujung = useRef<HTMLDivElement>(null);

  // Di web riwayat sudah datang dari render server; di Android diambil di sini.
  const { data: riwayat } = useQuery({
    queryKey: ["ai-history"],
    queryFn: async () => (await api.aiHistory(12)).history ?? [],
    initialData: initial.length > 0 ? initial : undefined,
  });

  const terisi = useRef(false);
  useEffect(() => {
    if (terisi.current || !riwayat || riwayat.length === 0) return;
    terisi.current = true;
    setBubbles(logKeGiliran(riwayat));
  }, [riwayat]);

  const aktif = useMemo(() => COMPANION_MODES.find((m) => m.value === mode)!, [mode]);

  useEffect(() => {
    ujung.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [bubbles.length, chat.isPending]);

  function kirim(teks: string) {
    const isi = teks.trim();
    if (!isi || chat.isPending) return;

    const riwayat: ChatTurn[] = bubbles.map((b) => ({ role: b.role, content: b.content }));
    setBubbles((prev) => [...prev, { id: Date.now(), role: "user", content: isi }]);
    setPesan("");

    chat.mutate(
      { mode, message: isi, history: riwayat },
      {
        onSuccess: (data) => {
          setBubbles((prev) => [
            ...prev,
            {
              id: Date.now() + 1,
              role: "assistant",
              content: data.reply,
            },
          ]);
        },
      },
    );
  }

  const kosong = bubbles.length === 0;

  return (
    <div className="panel flex flex-col overflow-hidden" data-tour="pendamping-chat">
      {/* Pemilih mode: satu baris, label saja. Keterangan hanya dicetak sekali
          untuk mode yang sedang aktif — kalau ketiganya membawa keterangan,
          bagian atas percakapan jadi lebih tinggi daripada isinya. */}
      <div className="border-b border-line p-3 sm:px-4" data-tour="pendamping-mode">
        <div className="flex gap-1.5 rounded-xl border border-line bg-void2/40 p-1" role="tablist">
          {COMPANION_MODES.map((m) => {
            const dipilih = m.value === mode;
            return (
              <button
                key={m.value}
                type="button"
                role="tab"
                aria-selected={dipilih}
                data-tour={`pendamping-${m.value}`}
                onClick={() => setMode(m.value)}
                className={cn(
                  "flex-1 rounded-lg px-3 py-2 text-sm font-medium transition",
                  dipilih ? "bg-arcana text-white" : "text-mist hover:bg-white/5 hover:text-white",
                )}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] leading-snug text-mist">{aktif.tagline}</p>
      </div>

      {/* Ruang percakapan */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5" style={{ maxHeight: "52vh" }}>
        {kosong ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-arcana">
              <Sparkles className="h-6 w-6 text-white" />
            </span>
            <p className="text-sm font-semibold text-white">{aktif.label} siap membantumu</p>
            <p className="max-w-md text-sm text-mist">
              Tanyakan apa saja — termasuk hal di luar Arutha. Pendamping ini berpihak padamu dan
              menjelaskan alasannya bila perlu.
            </p>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              {SARAN[mode].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => kirim(s)}
                  className="rounded-full border border-line bg-surface2/60 px-3 py-1.5 text-xs text-mist transition hover:border-arcana/50 hover:text-white"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <AnimatePresence initial={false}>
          {bubbles.map((b) => {
            const pengguna = b.role === "user";
            return (
              <motion.div
                key={b.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 30 }}
                className={cn("flex gap-2.5", pengguna ? "justify-end" : "justify-start")}
              >
                {!pengguna ? (
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-arcana/25 text-arcana">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                ) : null}

                <div className={cn("max-w-[85%] space-y-1", pengguna && "items-end text-right")}>
                  <div
                    className={cn(
                      "whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                      pengguna
                        ? "bg-arcana font-medium text-white"
                        : "border border-line bg-surface2/70 text-white",
                    )}
                  >
                    {b.content}
                  </div>
                </div>

                {pengguna ? (
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface2 text-mist">
                    <User className="h-3.5 w-3.5" />
                  </span>
                ) : null}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {chat.isPending ? (
          <div className="flex items-center gap-2.5">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-arcana/25 text-arcana">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="rounded-2xl border border-line bg-surface2/70 px-3.5 py-3">
              <TitikMengetik />
            </span>
          </div>
        ) : null}

        <div ref={ujung} />
      </div>

      {/* Kotak pesan */}
      <div className="border-t border-line p-3 sm:p-4">
        <div className="flex items-end gap-2">
          <textarea
            value={pesan}
            onChange={(e) => setPesan(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                kirim(pesan);
              }
            }}
            rows={2}
            maxLength={4000}
            placeholder={`Tulis pesan untuk ${aktif.label}… (Enter kirim, Shift+Enter baris baru)`}
            className="min-h-[52px] flex-1 resize-none rounded-xl border border-line bg-surface2/60 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-mist focus:border-arcana/60"
          />
          <Button
            onClick={() => kirim(pesan)}
            loading={chat.isPending}
            disabled={!pesan.trim()}
            aria-label="Kirim pesan"
            className="h-[52px] w-[52px] shrink-0 p-0"
          >
            {chat.isPending ? null : <Send className="h-4 w-4" />}
          </Button>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-mist">
          <span className="inline-flex items-center gap-1.5">
            <CornerDownLeft className="h-3 w-3" />
            {pesan.length}/4000
          </span>
          <span>Tekan Enter untuk mengirim, Shift+Enter untuk baris baru.</span>
        </div>
      </div>
    </div>
  );
}
