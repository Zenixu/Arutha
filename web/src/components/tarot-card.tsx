"use client";

import { Moon, Sparkles } from "lucide-react";
import Image from "next/image";
import { useBukaTarot, useTarotHariIni } from "@/hooks/use-codex";
import type { TarotHariIni } from "@/lib/types";

/**
 * Kartu tarot harian — ramalan singkat untuk menemani misi hari ini.
 *
 * Kartunya TIDAK terbuka sendiri: pengguna yang menekan tombolnya. Server baru
 * mengirim isi kartunya setelah dibuka, jadi hasilnya tidak bisa diketahui
 * lebih dulu. Undiannya acak dan disimpan server, sehingga setiap orang
 * mendapat kartu yang berbeda dan kartu itu tetap sama sepanjang hari.
 *
 * Kartu ini hanya penghias: ia tidak menambah XP, tidak mengubah misi, dan
 * tidak menyentuh statistik.
 */
export function TarotCard({ initial }: { initial?: TarotHariIni | null }) {
  const { data } = useTarotHariIni(initial);
  const buka = useBukaTarot();

  // Tanpa data, panel ini tidak ditampilkan sama sekali — tidak ada layar tunggu.
  if (!data) return null;

  const kartu = data.terbuka ? data.kartu : undefined;

  return (
    <section className="panel anim-rise overflow-hidden p-5" data-tour="tarot">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Moon className="h-4 w-4 text-arcana" />
          Kartu tarot hari ini
        </h2>
        {kartu ? (
          <span className="text-[11px] font-medium text-mist">
            Kartu ke-{data.nomor} dari 22
          </span>
        ) : null}
      </div>

      {kartu ? (
        <div className="anim-rise mt-4 flex items-center gap-4">
          <Image
            src={kartu.image}
            alt={kartu.name}
            width={72}
            height={96}
            className="h-24 w-[4.5rem] shrink-0 rounded-xl object-cover ring-1 ring-white/10"
          />
          <div className="min-w-0">
            <p className="gold-text text-lg font-bold">{kartu.name}</p>
            <p className="mt-1 text-sm leading-relaxed text-mist">{kartu.meaning}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-mist/70">
              <Sparkles className="h-3 w-3" />
              Kartu ini berganti esok hari
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => buka.mutate()}
            disabled={buka.isPending}
            aria-label="Buka kartu tarot hari ini"
            className="group flex w-full items-center gap-4 rounded-2xl border border-arcana/30 bg-arcana/5 p-4 text-left transition hover:border-arcana/60 hover:bg-arcana/10 disabled:opacity-70"
          >
            {/* Punggung kartu — sekadar penghias, isinya tidak diungkap. */}
            <span className="relative grid h-24 w-[4.5rem] shrink-0 place-items-center overflow-hidden rounded-xl border border-arcana/40 bg-surface2">
              <span className="shimmer absolute inset-0 opacity-40" aria-hidden />
              <span className="absolute inset-[3px] rounded-lg border border-aurum/25" aria-hidden />
              <span className="relative text-2xl text-aurum/90" aria-hidden>
                ✦
              </span>
            </span>

            <span className="min-w-0">
              <span className="block text-sm font-semibold text-white">
                {buka.isPending ? "Mengundi kartumu…" : "Buka kartu hari ini"}
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-mist">
                Setiap orang mendapat kartu yang berbeda, dan hasilnya baru
                ditentukan saat kamu membukanya.
              </span>
              <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-aurum/90">
                <Sparkles className="h-3 w-3" />
                Kartunya berganti esok hari
              </span>
            </span>
          </button>

          {buka.isError ? (
            <p className="mt-2 text-[11px] text-raga">
              Kartunya gagal dibuka. Periksa koneksi lalu coba lagi.
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}
