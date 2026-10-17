"use client";

import { motion } from "framer-motion";
import { AlertCircle, Loader2, RotateCcw, Send } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useChat } from "@/hooks/use-ai";
import { ApiError, api } from "@/lib/api-client";
import type { ChatLog, ChatTurn, CompanionMode } from "@/lib/types";
import { COMPANION_MODES } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Bubble extends ChatTurn {
  id: number;
  /**
   * Mode yang menjawab giliran ini.
   *
   * Disimpan per giliran, bukan dibaca dari mode yang sedang aktif: pengguna
   * boleh berganti pendamping kapan saja, dan riwayat lama tetap harus
   * menyebut nama yang benar-benar menjawabnya.
   */
  mode?: CompanionMode;
}

/** Percobaan yang gagal, disimpan supaya bisa dikirim ulang tanpa mengetik lagi. */
interface Gagal {
  pesan: string;
  riwayat: ChatTurn[];
  kiriman: string;
}

/** Nama tampilan tiap mode, dipakai sebagai label kecil di atas balasan. */
const LABEL = Object.fromEntries(COMPANION_MODES.map((m) => [m.value, m.label])) as Record<
  CompanionMode,
  string
>;

/** Contoh pertanyaan supaya pengguna baru langsung bisa mencoba. */
const SARAN: Record<CompanionMode, string[]> = {
  arbiter: [
    "Aku nunda tugas besar terus. Bantu pecah jadi langkah kecil.",
    "Buatkan rencana belajar 7 hari yang realistis.",
    "Tuliskan halaman profil sederhana pakai HTML dan CSS.",
  ],
  soulguard: [
    "Hari ini berat dan aku nggak tahu kenapa.",
    "Besok ada presentasi, aku cemas.",
    "Kepalaku penuh, susah tidur.",
  ],
};

/** Mode dari server berupa teks bebas; kembalikan undefined bila tidak dikenal. */
function modeDari(m?: string | null): CompanionMode | undefined {
  return m === "arbiter" || m === "soulguard" ? m : undefined;
}

function logKeGiliran(logs: ChatLog[]): Bubble[] {
  const out: Bubble[] = [];
  let id = 0;
  // logs datang terbaru-dulu; balik agar urut waktu.
  for (const log of [...logs].reverse()) {
    out.push({ id: ++id, role: "user", content: log.message });
    if (log.response) {
      out.push({
        id: ++id,
        role: "assistant",
        content: log.response,
        mode: modeDari(log.mode),
      });
    }
  }
  return out;
}

/**
 * Menerjemahkan kegagalan jaringan atau server menjadi satu kalimat yang bisa
 * dimengerti pengguna.
 *
 * "Terjadi kesalahan, coba lagi." adalah pesan bawaan klien saat server tidak
 * mengirim keterangan apa pun. Menampilkannya mentah tidak menolong siapa pun,
 * jadi kalimat itu diganti dengan penjelasan yang lebih jujur.
 */
function pesanGagal(e: unknown): string {
  if (e instanceof ApiError) {
    const m = e.message?.trim();
    if (m && m !== "Terjadi kesalahan, coba lagi.") return m;
  }
  return "Pesanmu belum sampai. Jaringan sedang tidak bersahabat, atau servernya sedang beristirahat sebentar.";
}

/** Menebalkan bagian **begini** tanpa menyisipkan HTML mentah. */
function bertebal(teks: string) {
  return teks.split(/\*\*(.+?)\*\*/g).map((bagian, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-white">
        {bagian}
      </strong>
    ) : (
      bagian
    ),
  );
}

/**
 * Isi satu balasan pendamping.
 *
 * Pendamping kadang menjawab dengan langkah bernomor, dan kadang dengan
 * potongan kode. Kode dipisahkan ke blok monospace yang bisa digeser mendatar,
 * karena kode yang dipaksa membungkus jadi tidak terbaca.
 */
function Isi({ teks }: { teks: string }) {
  const potongan = teks.split("```");
  return (
    <>
      {potongan.map((bagian, i) => {
        if (i % 2 === 1) {
          const baris = bagian.replace(/^\n/, "").replace(/\n$/, "").split("\n");
          // Baris pertama blok kode biasanya nama bahasa; tidak perlu dicetak.
          if (baris.length > 1 && /^[\w+#.-]{1,20}$/.test(baris[0].trim())) baris.shift();
          return (
            <pre
              key={i}
              className="overflow-x-auto rounded-lg border border-line bg-void2/70 p-3 text-[12.5px] leading-relaxed text-white/90"
            >
              <code>{baris.join("\n")}</code>
            </pre>
          );
        }
        const bersih = bagian.replace(/^\n+/, "").replace(/\n+$/, "");
        if (!bersih) return null;
        return (
          <p key={i} className="whitespace-pre-wrap">
            {bertebal(bersih)}
          </p>
        );
      })}
    </>
  );
}

/** Tanda bahwa pendamping sedang menyusun jawaban. */
function SedangMenyusun({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2.5" aria-live="polite">
      <span className="flex items-center gap-1" aria-hidden>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="h-1 w-1 rounded-full bg-arcana"
            animate={{ opacity: [0.25, 1, 0.25] }}
            transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.16 }}
          />
        ))}
      </span>
      <span className="text-xs text-mist">{label} sedang menyusun...</span>
    </div>
  );
}

export function CompanionChat({ initial = [] }: { initial?: ChatLog[] }) {
  const [mode, setMode] = useState<CompanionMode>("arbiter");
  const [pesan, setPesan] = useState("");
  const [bubbles, setBubbles] = useState<Bubble[]>(() => logKeGiliran(initial));
  const [gagal, setGagal] = useState<Gagal | null>(null);
  const chat = useChat();
  const ruang = useRef<HTMLDivElement>(null);
  const kotak = useRef<HTMLTextAreaElement>(null);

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

  // Gulirkan HANYA ruang percakapan, bukan seluruh halaman. Memakai
  // `scrollIntoView` di ponsel ikut menggeser halaman, sehingga bilah atas dan
  // kotak pesan terlihat melompat setiap kali ada balasan baru.
  useEffect(() => {
    const el = ruang.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [bubbles.length, chat.isPending, gagal]);

  // Kotak pesan tumbuh mengikuti isinya, sampai batas tinggi tertentu.
  useEffect(() => {
    const el = kotak.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [pesan]);

  function kirim(teks: string, ulang?: Gagal) {
    const kiriman = ulang ? ulang.kiriman : teks.trim();
    if (!kiriman || chat.isPending) return;

    // Riwayat yang dikirim tidak boleh memuat pesan yang sedang dikirim.
    // Pada percobaan ulang, pesan itu sudah ada di dalam gelembung, jadi
    // riwayat aslinya disimpan pada `Gagal` dan dipakai kembali apa adanya.
    const riwayatKirim: ChatTurn[] = ulang
      ? ulang.riwayat
      : bubbles.map((b) => ({ role: b.role, content: b.content }));

    if (!ulang) {
      setBubbles((prev) => [...prev, { id: Date.now(), role: "user", content: kiriman }]);
      setPesan("");
    }
    setGagal(null);

    chat.mutate(
      { mode, message: kiriman, history: riwayatKirim },
      {
        onSuccess: (data) => {
          setBubbles((prev) => [
            ...prev,
            { id: Date.now() + 1, role: "assistant", content: data.reply, mode },
          ]);
        },
        onError: (e) => setGagal({ pesan: pesanGagal(e), riwayat: riwayatKirim, kiriman }),
      },
    );
  }

  const kosong = bubbles.length === 0;

  return (
    // Di ponsel panel ini mengisi tinggi layar yang tersisa dan HANYA percakapan
    // yang bergeser. Sebelumnya tingginya dipatok 52vh, sehingga halaman dan
    // percakapan sama-sama punya bilah geser sendiri — itulah yang membuat
    // tampilannya membingungkan.
    //
    // Angka 8.0625rem berasal dari tinggi tetap di atas panel: 57px kepala
    // halaman + 20px jarak atas isi + 40px baris "Cek suasana hati" + 12px
    // jaraknya ke panel. Dengan begitu tepi bawah panel pas di tepi bawah layar.
    <div
      className="panel flex h-[calc(100dvh-8.0625rem)] min-h-[24rem] flex-col overflow-hidden lg:h-[44rem]"
      data-tour="pendamping-chat"
    >
      {/* Pemilih mode: satu baris, label saja. Keterangannya hanya dicetak di
          layar lebar — di ponsel ruangnya lebih berguna untuk percakapan. */}
      <div className="shrink-0 border-b border-line px-3 py-2.5" data-tour="pendamping-mode">
        <div className="flex gap-1 rounded-[10px] border border-line bg-void2/40 p-1" role="tablist">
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
                  "h-8 flex-1 rounded-lg px-3 text-[13px] font-medium transition",
                  dipilih ? "bg-arcana text-white" : "text-mist hover:bg-white/5 hover:text-white",
                )}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 hidden text-[11px] leading-snug text-mist sm:block">{aktif.tagline}</p>
      </div>

      {/* Ruang percakapan: satu-satunya bagian yang bergeser. */}
      <div
        ref={ruang}
        className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4"
      >
        {kosong ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-mist">
              {aktif.label} siap menemani. Tulis apa saja, termasuk hal di luar Arutha.
            </p>
            <ul className="divide-y divide-line border-y border-line">
              {SARAN[mode].map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => kirim(s)}
                    className="w-full py-2.5 text-left text-[13px] text-mist transition hover:text-white"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {bubbles.map((b, i) => {
          const pengguna = b.role === "user";
          return (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 340, damping: 32 }}
              // Pemisah antar giliran: garis rambut, bukan gelembung yang
              // ditumpuk di atas gelembung.
              className={cn(i > 0 && "border-t border-line pt-4", pengguna && "flex justify-end")}
            >
              {pengguna ? (
                <div className="max-w-[82%] whitespace-pre-wrap rounded-[10px] bg-arcana px-3.5 py-2.5 text-[15px] leading-relaxed text-white">
                  {b.content}
                </div>
              ) : (
                <div className="w-full">
                  <p className="mb-1.5 text-[10px] font-semibold tracking-[0.14em] text-mist uppercase">
                    {b.mode ? LABEL[b.mode] : aktif.label}
                  </p>
                  <div className="space-y-2 text-[15px] leading-[1.7] text-white/95">
                    <Isi teks={b.content} />
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}

        {gagal ? (
          <div className="rounded-[10px] border border-bahaya/35 px-3.5 py-3">
            <div className="flex gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-bahaya" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] leading-relaxed text-white/90">{gagal.pesan}</p>
                <button
                  type="button"
                  onClick={() => kirim("", gagal)}
                  className="mt-2.5 inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[12.5px] font-medium text-mist transition hover:border-arcana/60 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  Coba lagi
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {chat.isPending ? <SedangMenyusun label={aktif.label} /> : null}
      </div>

      {/* Kotak pesan. Jarak bawahnya mengikuti safe-area perangkat supaya tidak
          tertutup bilah gestur di ponsel yang tidak punya tombol. */}
      <div className="shrink-0 border-t border-line px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-end gap-2">
          <textarea
            ref={kotak}
            value={pesan}
            onChange={(e) => setPesan(e.target.value)}
            onKeyDown={(e) => {
              // `isComposing` mencegah Enter ikut mengirim saat pengguna masih
              // memilih kata di papan ketik ponsel.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                kirim(pesan);
              }
            }}
            rows={1}
            maxLength={4000}
            placeholder="Tulis apa saja..."
            className="max-h-[132px] min-h-[44px] flex-1 resize-none rounded-[10px] border border-line bg-void2/60 px-3.5 py-3 text-[15px] leading-snug text-white outline-none transition placeholder:text-mist focus:border-arcana/60"
          />
          <button
            type="button"
            onClick={() => kirim(pesan)}
            disabled={!pesan.trim() || chat.isPending}
            aria-label="Kirim pesan"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] bg-arcana text-white transition hover:bg-arcana2 disabled:opacity-40"
          >
            {chat.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Send className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
        <p className="mt-2 hidden text-[11px] text-mist sm:block">
          Enter mengirim, Shift+Enter membuat baris baru.
        </p>
      </div>
    </div>
  );
}
