"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Dices, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";

import { api } from "@/lib/api-client";
import type { Talent, TalentState } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Memuat } from "./ui/memuat";

/** Nama tingkat kelangkaan dalam bahasa Indonesia. */
export const NAMA_LANGKA: Record<string, string> = {
  common: "Umum",
  uncommon: "Agak langka",
  rare: "Langka",
  epic: "Epik",
  legendary: "Legendaris",
};

/**
 * Warna tiap tingkat kelangkaan.
 *
 * Semuanya tetap di dalam palet: yang membedakan hanyalah kepekatan violet dan
 * terangnya putih. Emas sengaja tidak dipakai — di aplikasi ini emas hanya
 * untuk lambang merek dan medali peringkat 1, dan bakat legendaris tidak boleh
 * mengaburkan arti itu.
 */
const NADA_LANGKA: Record<string, { lencana: string; garis: string; nama: string }> = {
  common: {
    lencana: "bg-white/5 text-mist ring-white/10",
    garis: "bg-white/25",
    nama: "text-white",
  },
  uncommon: {
    lencana: "bg-ilmu/10 text-ilmu ring-ilmu/25",
    garis: "bg-ilmu/60",
    nama: "text-white",
  },
  rare: {
    lencana: "bg-arcana/10 text-arcana ring-arcana/25",
    garis: "bg-arcana/60",
    nama: "text-white",
  },
  epic: {
    lencana: "bg-arcana/20 text-arcana ring-arcana/45",
    garis: "bg-arcana",
    nama: "text-white",
  },
  legendary: {
    lencana: "bg-white/10 text-white ring-white/35",
    garis: "bg-white",
    nama: "text-white",
  },
};

function nada(rarity: string) {
  return NADA_LANGKA[(rarity ?? "").toLowerCase()] ?? NADA_LANGKA.common;
}

function LencanaLangka({ rarity }: { rarity: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ring-1",
        nada(rarity).lencana,
      )}
    >
      {NAMA_LANGKA[(rarity ?? "").toLowerCase()] ?? rarity}
    </span>
  );
}

/** Label kecil huruf kapital berspasi — sama dengan panel lain di aplikasi. */
function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] font-semibold tracking-wide text-mist uppercase">{children}</span>
  );
}

/**
 * Satu kandidat bakat yang sedang menunggu keputusan.
 *
 * Sengaja BUKAN kotak di dalam kotak: penandanya hanya garis warna tingkat di
 * atas nama. Halaman ini sudah punya satu lapisan permukaan (panel), dan
 * menambah lapisan kedua membuat isinya terasa sesak.
 */
function Kandidat({
  bakat,
  posisi,
  total,
  sibuk,
  onAmbil,
  onBuang,
}: {
  bakat: Talent;
  posisi: number;
  total: number;
  sibuk: boolean;
  onAmbil: () => void;
  onBuang: () => void;
}) {
  const n = nada(bakat.rarity);
  const terakhir = posisi >= total;

  return (
    <motion.div
      key={bakat.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      aria-live="polite"
    >
      <span className={cn("block h-0.5 w-16 rounded-full", n.garis)} aria-hidden />

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <LencanaLangka rarity={bakat.rarity} />
        <span className="text-[11px] font-medium tracking-wide text-mist uppercase">
          Roll {posisi} dari {total}
        </span>
      </div>

      <h3 className={cn("mt-3 text-2xl font-bold tracking-tight sm:text-3xl", n.nama)}>
        {bakat.name}
      </h3>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-mist">{bakat.desc}</p>

      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <Button onClick={onAmbil} disabled={sibuk} data-tour="bakat-ambil">
          <Check className="h-4 w-4" />
          Ambil bakat ini
        </Button>
        <Button variant="outline" onClick={onBuang} disabled={sibuk} data-tour="bakat-buang">
          <Trash2 className="h-4 w-4" />
          Buang
        </Button>
      </div>

      <p className="mt-3 max-w-xl text-xs leading-relaxed text-mist">
        {terakhir
          ? "Ini roll terakhirmu di level ini. Kalau dibuang, kamu belum mendapat bakat dari level ini — jatahnya tidak kembali."
          : "Yang dibuang tidak muncul lagi pada roll berikutnya di sesi ini. Setelah naik level, ia bisa terundi lagi."}
      </p>
    </motion.div>
  );
}

/**
 * Halaman Bakat: undian (gacha) dan daftar bakat yang sudah dimiliki.
 *
 * Aturan mainnya ada di server (handlers/bakat.go) — halaman ini hanya
 * menampilkan keadaannya. Hasil undian disimpan server, jadi menutup lalu
 * membuka kembali halaman tidak menghasilkan kandidat baru.
 */
export function TalentView({ initial }: { initial?: TalentState | null }) {
  const qc = useQueryClient();
  const [galat, setGalat] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["talents"],
    queryFn: () => api.talents(),
    initialData: initial ?? undefined,
  });

  const aksi = useMutation({
    mutationFn: (jenis: "roll" | "select" | "discard") => {
      if (jenis === "roll") return api.rollTalent();
      if (jenis === "select") return api.selectTalent();
      return api.discardTalent();
    },
    onSuccess: (hasil) => {
      setGalat(null);
      qc.setQueryData(["talents"], hasil);
    },
    onError: (e) => {
      setGalat(e instanceof Error ? e.message : "Gagal menghubungi server.");
    },
  });

  if (isLoading || !data) return <Memuat label="Menyiapkan bakat…" />;

  const { jatah, sesi, kandidat, dimiliki, bobot } = data;
  const sibuk = aksi.isPending;
  const adaKandidat = kandidat !== null;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Bakat</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-mist">
          Setiap naik level kamu mendapat {jatah.per_level} roll. Tiap roll menampilkan satu bakat
          yang belum kamu miliki — ambil kalau cocok, buang kalau tidak.
        </p>
      </header>

      {/* ── Undian ─────────────────────────────────────────────── */}
      <section className="panel overflow-hidden" data-tour="bakat-undian">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5 lg:px-6">
          <Label>Undian bakat</Label>
          <span className="text-xs text-mist">
            {jatah.sisa > 0 ? (
              <>
                <span className="font-semibold text-white">{jatah.sisa} roll</span> tersisa
                {sesi ? ` · dari level ${sesi.level}` : ""}
              </>
            ) : jatah.total > 0 ? (
              <>{jatah.total} roll terpakai</>
            ) : (
              <>belum ada jatah</>
            )}
          </span>
        </div>

        <div className="px-5 py-6 lg:px-6">
          <AnimatePresence mode="wait" initial={false}>
            {adaKandidat ? (
              <Kandidat
                key={kandidat.id}
                bakat={kandidat}
                posisi={sesi?.urutan_kandidat ?? 1}
                total={jatah.per_level}
                sibuk={sibuk}
                onAmbil={() => aksi.mutate("select")}
                onBuang={() => aksi.mutate("discard")}
              />
            ) : jatah.sisa > 0 ? (
              <motion.div
                key="siap"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <span className="block h-0.5 w-16 rounded-full bg-arcana/60" aria-hidden />
                <p className="mt-4 text-sm leading-relaxed text-mist">
                  Belum ada undian yang menunggu. Kamu punya{" "}
                  <span className="font-semibold text-white">{jatah.sisa} roll</span> dari level{" "}
                  {sesi?.level}.
                </p>
                <Button
                  className="mt-5"
                  onClick={() => aksi.mutate("roll")}
                  disabled={sibuk}
                  data-tour="bakat-undi"
                >
                  <Dices className="h-4 w-4" />
                  Undi sekarang
                </Button>
              </motion.div>
            ) : (
              <motion.div
                key="habis"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <span className="block h-0.5 w-16 rounded-full bg-white/20" aria-hidden />
                <p className="mt-4 flex items-start gap-2.5 text-sm leading-relaxed text-mist">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-arcana" />
                  <span>
                    {jatah.total === 0
                      ? "Bakat pertama terbuka saat kamu naik ke level 2."
                      : `Jatah undianmu sudah habis. Naik satu level lagi untuk membuka ${jatah.per_level} roll baru.`}
                  </span>
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {galat ? (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-bahaya/40 bg-bahaya/10 px-3.5 py-2.5 text-xs text-bahaya"
            >
              {galat}
            </p>
          ) : null}
        </div>
      </section>

      {/* ── Bakat yang dimiliki ────────────────────────────────── */}
      <section className="panel overflow-hidden" data-tour="bakat-dimiliki">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5 lg:px-6">
          <Label>Bakatmu</Label>
          <span className="text-xs text-mist">
            {dimiliki.length > 0 ? `${dimiliki.length} bakat` : "belum ada"}
          </span>
        </div>

        {dimiliki.length === 0 ? (
          <p className="px-5 py-6 text-sm leading-relaxed text-mist lg:px-6">
            Belum ada bakat yang kamu miliki. Bakat memberi bonus tetap — bonus XP, atau laju
            kenaikan satu dimensi.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {dimiliki.map((t) => (
              <li
                key={t.id}
                className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5 px-5 py-3.5 lg:px-6"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">{t.name}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-mist">{t.desc}</p>
                </div>
                <LencanaLangka rarity={t.rarity} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── Peluang ────────────────────────────────────────────── */}
      <section className="panel overflow-hidden">
        <div className="border-b border-line px-5 py-3.5 lg:px-6">
          <Label>Peluang undian</Label>
        </div>
        <ul className="divide-y divide-line">
          {[...bobot].reverse().map((b) => (
            <li key={b.rarity} className="flex items-center gap-4 px-5 py-3.5 lg:px-6">
              <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", nada(b.rarity).garis)} />
              <span className="flex-1 text-sm text-white">
                {NAMA_LANGKA[b.rarity.toLowerCase()] ?? b.rarity}
              </span>
              <span className="w-12 text-right text-sm font-semibold text-white tabular-nums">
                {b.persen}%
              </span>
              <span className="w-20 text-right text-xs text-mist tabular-nums">
                {b.jumlah} bakat
              </span>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-5 py-3 text-xs leading-relaxed text-mist lg:px-6">
          Peluang dihitung per tingkat: tingkat yang bakatnya sudah kamu miliki semua otomatis
          dilewati, dan peluangnya dibagi ke tingkat yang tersisa.
        </p>
      </section>
    </div>
  );
}
