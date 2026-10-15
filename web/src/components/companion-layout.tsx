"use client";

import { ChevronDown, HeartHandshake } from "lucide-react";
import { useState } from "react";
import type { ChatLog } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CompanionChat } from "./companion-chat";
import { MentalCheck } from "./mental-check";

/**
 * Susunan halaman Pendamping.
 *
 * Di ponsel, cek suasana hati diringkas jadi satu baris yang bisa dibuka.
 * Alasannya: kalau kartunya dipasang terbuka di bawah percakapan, halaman jadi
 * punya DUA bilah geser sekaligus — halaman dan percakapan — dan itu yang
 * membuat halaman ini terasa membingungkan di layar kecil. Orang yang menyeret
 * layar tidak tahu mana yang sedang bergerak.
 *
 * Jadi di ponsel: percakapan memakai seluruh sisa tinggi layar dan hanya
 * percakapan yang bergeser; cek suasana hati menunggu sampai dipanggil.
 *
 * Di layar lebar keduanya berdiri sendiri seperti semula, dan baris ringkasnya
 * disembunyikan.
 */
export function SusunanPendamping({ riwayat }: { riwayat?: ChatLog[] }) {
  const [cekTerbuka, setCekTerbuka] = useState(false);

  return (
    // Jarak bawah tata letak (-mb-16) dibatalkan di ponsel supaya kotak pesan
    // menyentuh tepi bawah layar; kalau tidak, tersisa ruang kosong setinggi
    // jarak bawah tata letak di bawah percakapan.
    <div className="-mb-16 flex flex-col gap-3 lg:mb-0 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
      {/* Cek suasana hati. Di ponsel didahulukan supaya percakapan tetap
          mendapat sisa tinggi layar; di layar lebar pindah ke kolom kanan. */}
      <div className="lg:col-start-2 lg:row-start-1">
        <button
          type="button"
          data-tour="pendamping-cek"
          aria-expanded={cekTerbuka}
          onClick={() => setCekTerbuka((v) => !v)}
          className="flex h-10 w-full items-center gap-2.5 border-b border-line text-left text-[13px] font-medium text-mist transition hover:text-white lg:hidden"
        >
          <HeartHandshake className="h-4 w-4 shrink-0 text-jiwa" aria-hidden />
          Cek suasana hati
          <ChevronDown
            className={cn("ml-auto h-4 w-4 transition", cekTerbuka && "rotate-180")}
            aria-hidden
          />
        </button>

        <div className={cn("mt-3 lg:mt-0", cekTerbuka ? "block" : "hidden", "lg:block")}>
          <MentalCheck />
        </div>
      </div>

      <div className="lg:col-start-1 lg:row-start-1">
        <CompanionChat initial={riwayat} />
      </div>
    </div>
  );
}
