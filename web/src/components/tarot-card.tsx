"use client";

import { Moon, Sparkles } from "lucide-react";
import Image from "next/image";
import { useTarotHariIni } from "@/hooks/use-codex";
import type { TarotHariIni } from "@/lib/types";

/**
 * Kartu tarot harian — sekadar ramalan singkat untuk menemani misi hari ini.
 *
 * Kartunya ditentukan server dari nama pengguna dan tanggal (zona waktu Arutha),
 * jadi semua orang mendapat kartu berbeda tetapi kartunya tidak berubah-ubah
 * sepanjang hari. Tidak ada permintaan database untuk ini.
 */
export function TarotCard({ initial }: { initial?: TarotHariIni | null }) {
  const { data } = useTarotHariIni(initial);

  // Tanpa data, panel ini tidak ditampilkan sama sekali — tidak ada layar tunggu.
  if (!data) return null;

  const { kartu, nomor } = data;

  return (
    <section className="panel anim-rise overflow-hidden p-5" data-tour="tarot">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Moon className="h-4 w-4 text-arcana" />
          Kartu tarot hari ini
        </h2>
        <span className="text-[11px] font-medium text-mist">Kartu ke-{nomor} dari 22</span>
      </div>

      <div className="mt-4 flex items-center gap-4">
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
    </section>
  );
}
