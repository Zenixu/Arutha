"use client";

import { ChevronRight } from "lucide-react";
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
 * Bentuknya satu baris di dalam rel dashboard: gambar kecil + teks, tanpa
 * panel sendiri. Judul bloknya ("Kartu harian") sudah disediakan rel, jadi
 * kartu ini tidak mengulanginya. Kartu ini tidak menambah XP dan tidak
 * menyentuh statistik.
 */
export function TarotCard({ initial }: { initial?: TarotHariIni | null }) {
  const { data } = useTarotHariIni(initial);
  const buka = useBukaTarot();

  // Tanpa data, baris ini tidak ditampilkan sama sekali — tidak ada layar tunggu.
  if (!data) return null;

  const kartu = data.terbuka ? data.kartu : undefined;

  return (
    <div className="border-b border-line py-3.5" data-tour="tarot">
      <div className="flex items-center gap-3.5">
        {kartu ? (
          <Image
            src={kartu.image}
            alt={kartu.name}
            width={40}
            height={56}
            className="h-14 w-10 shrink-0 rounded-[5px] object-cover ring-1 ring-white/10"
          />
        ) : (
          // Punggung kartu — sekadar penghias, isinya tidak diungkap.
          <span className="relative grid h-14 w-10 shrink-0 place-items-center overflow-hidden rounded-[5px] border border-white/10 bg-[radial-gradient(120%_90%_at_50%_10%,rgba(139,92,246,.18),transparent_70%)]">
            <span className="shimmer absolute inset-0 opacity-40" aria-hidden />
            <span className="relative text-base text-arcana/90" aria-hidden>
              ✦
            </span>
          </span>
        )}

        <div className="min-w-0 flex-1">
          {kartu ? (
            <>
              <strong className="block text-[12.5px] font-medium text-white">{kartu.name}</strong>
              <span className="mt-1 line-clamp-2 block text-[10.5px] leading-relaxed text-mist">
                {kartu.meaning}
              </span>
            </>
          ) : (
            <button
              type="button"
              onClick={() => buka.mutate()}
              disabled={buka.isPending}
              aria-label="Buka kartu tarot hari ini"
              className="group flex w-full items-center gap-2.5 text-left disabled:opacity-70"
            >
              <span className="min-w-0 flex-1">
                <strong className="block text-[12.5px] font-medium text-white">
                  {buka.isPending ? "Mengundi kartumu…" : "Buka kartu hari ini"}
                </strong>
                <span className="mt-1 block text-[10.5px] leading-relaxed text-mist">
                  Hasilnya baru ditentukan saat kamu membukanya, dan berganti esok hari.
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-mist transition group-hover:translate-x-0.5 group-hover:text-arcana" />
            </button>
          )}

          {buka.isError ? (
            <p className="mt-1 text-[10.5px] text-bahaya">
              Kartunya gagal dibuka. Periksa koneksi lalu coba lagi.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
