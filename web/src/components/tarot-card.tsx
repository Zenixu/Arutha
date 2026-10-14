"use client";

import { Moon } from "lucide-react";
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
 * Bentuknya sengaja satu baris pendek (gambar kecil + teks): ia penghias
 * harian, bukan isi utama halaman, jadi tidak perlu memakai panel setinggi
 * kartu misi. Kartu ini tidak menambah XP dan tidak menyentuh statistik.
 */
export function TarotCard({ initial }: { initial?: TarotHariIni | null }) {
  const { data } = useTarotHariIni(initial);
  const buka = useBukaTarot();

  // Tanpa data, panel ini tidak ditampilkan sama sekali — tidak ada layar tunggu.
  if (!data) return null;

  const kartu = data.terbuka ? data.kartu : undefined;

  return (
    <section className="panel anim-rise flex items-center gap-4 p-4" data-tour="tarot">
      {kartu ? (
        <Image
          src={kartu.image}
          alt={kartu.name}
          width={48}
          height={64}
          className="h-16 w-12 shrink-0 rounded-lg object-cover ring-1 ring-white/10"
        />
      ) : (
        // Punggung kartu — sekadar penghias, isinya tidak diungkap.
        <span className="relative grid h-16 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-arcana/40 bg-surface2">
          <span className="shimmer absolute inset-0 opacity-40" aria-hidden />
          <span className="absolute inset-[3px] rounded-md border border-aurum/25" aria-hidden />
          <span className="relative text-lg text-aurum/90" aria-hidden>
            ✦
          </span>
        </span>
      )}

      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-mist uppercase">
          <Moon className="h-3.5 w-3.5 text-arcana" />
          Kartu tarot hari ini
        </p>

        {kartu ? (
          <>
            <p className="mt-1 text-sm font-bold text-aurum">
              {kartu.name}
              <span className="ml-2 text-[11px] font-normal text-mist">
                kartu ke-{data.nomor} dari 22
              </span>
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-mist">
              {kartu.meaning}
            </p>
          </>
        ) : (
          <button
            type="button"
            onClick={() => buka.mutate()}
            disabled={buka.isPending}
            aria-label="Buka kartu tarot hari ini"
            className="group mt-0.5 flex w-full items-center justify-between gap-3 text-left disabled:opacity-70"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-white">
                {buka.isPending ? "Mengundi kartumu…" : "Buka kartu hari ini"}
              </span>
              <span className="mt-0.5 block text-[11px] text-mist">
                Hasilnya baru ditentukan saat kamu membukanya, dan berganti esok hari.
              </span>
            </span>
            <span className="shrink-0 rounded-lg border border-arcana/40 bg-arcana/10 px-2.5 py-1 text-[11px] font-semibold text-arcana transition group-hover:border-arcana/70 group-hover:bg-arcana/20">
              Buka
            </span>
          </button>
        )}

        {buka.isError ? (
          <p className="mt-1 text-[11px] text-raga">
            Kartunya gagal dibuka. Periksa koneksi lalu coba lagi.
          </p>
        ) : null}
      </div>
    </section>
  );
}
