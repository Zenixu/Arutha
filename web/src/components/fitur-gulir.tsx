"use client";

import { ArrowRight, Brain, Flame, LineChart, Swords, Trophy, Wand2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useKurangGerak } from "@/hooks/use-kurang-gerak";
import { cn } from "@/lib/utils";

/**
 * Bagian "Semua yang kamu butuhkan" sebagai **tumpukan kartu yang terbuka satu
 * per satu saat digulir**.
 *
 * Bentuknya mengikuti referensi yang dikirim pemilik produk
 * (`khadafirafa.my.id`): satu bagian **dipaku di layar**, lalu kartunya berganti
 * satu per satu mengikuti guliran, lengkap dengan penghitung `01 / 06`. Selama
 * kartu-kartunya belum habis terbuka, halaman tidak melanjutkan ke bagian
 * berikutnya — itu memang yang diminta.
 *
 * Cara kerjanya sengaja hemat, dan **tidak** menyalin mesin animasi gulir
 * seperti GSAP:
 *
 * 1. Tinggi bagiannya dibuat memanjang (`100vh + jumlah kartu × 55vh`) sebagai
 *    jalur gulir, sementara isinya `sticky` setinggi layar — jadi isinya tampak
 *    berhenti di tempat sementara halaman terus digulir.
 * 2. Satu pendengar `scroll` yang diringkas lewat `requestAnimationFrame`
 *    **hanya menghitung indeks**; ia tidak menggerakkan apa pun tiap frame.
 * 3. Perpindahan kartunya dikerjakan **transisi CSS** `transform` + `opacity`
 *    yang berjalan di kompositor. Jadi tidak ada tata letak yang dihitung ulang
 *    saat menggulir, dan perangkat kelas bawah tetap ringan.
 *
 * Saat pengguna memilih "kurangi gerak", bagian ini tidak dipaku sama sekali:
 * seluruh kartunya tampil sebagai daftar biasa.
 */

type Fitur = {
  icon: typeof Swords;
  title: string;
  desc: string;
  /** Dua keterangan pendek berisi fakta yang benar-benar ada di aplikasi. */
  fakta: [string, string][];
  href: string;
  aksi: string;
};

const FITUR: Fitur[] = [
  {
    icon: Swords,
    title: "Misi harian",
    desc: "Misi kecil yang realistis setiap hari — Daily, Weekly, Monthly, dan Spesial. Tidak ada misi yang mustahil diselesaikan hari itu.",
    fakta: [
      ["Jenis misi", "4"],
      ["Bukti pengerjaan", "Wajib"],
    ],
    href: "/quests",
    aksi: "Lihat misi",
  },
  {
    icon: Wand2,
    title: "Dibantu AI",
    desc: "AI menyusun misi sesuai kondisi dan tujuanmu, lalu menilai bukti penyelesaiannya — bukan sekadar mencentang kotak.",
    fakta: [
      ["Penilai bukti", "The Arbiter"],
      ["Jatah misi AI", "1 per hari"],
    ],
    href: "/companion",
    aksi: "Kenali The Arbiter",
  },
  {
    icon: Flame,
    title: "Streak & konsistensi",
    desc: "Rentetan hari aktifmu dijaga agar kebiasaan baik benar-benar terbentuk — dengan masa tenggang supaya satu hari yang terlewat tidak menghapus semuanya.",
    fakta: [
      ["Masa tenggang", "Ada"],
      ["Bonus", "Naik tiap hari"],
    ],
    href: "/dashboard",
    aksi: "Buka dasbor",
  },
  {
    icon: LineChart,
    title: "Lima dimensi",
    desc: "JIWA, RAGA, HARTA, ILMU, KARMA tumbuh seimbang — terlihat jelas di grafik, dan ikut turun kalau misi harianmu terlewat.",
    fakta: [
      ["Jumlah dimensi", "5"],
      ["Rentang nilai", "0–100"],
    ],
    href: "/profile",
    aksi: "Lihat dimensimu",
  },
  {
    icon: Brain,
    title: "Pendamping pribadi",
    desc: "The Arbiter membantumu menyusun rencana; Soul Guard menemanimu saat hari terasa berat. Keduanya ada di dalam aplikasi, bukan di luar.",
    fakta: [
      ["Pendamping", "2 tokoh"],
      ["Bentuknya", "Obrolan"],
    ],
    href: "/companion",
    aksi: "Mulai mengobrol",
  },
  {
    icon: Trophy,
    title: "Level & bakat",
    desc: "Kumpulkan XP, naik level, dan buka bakat serta arketipe khas karaktermu. Level pertama butuh 1.000 XP, berikutnya bertambah 500.",
    fakta: [
      ["Tingkat bakat", "5 rarity"],
      ["Level pertama", "1.000 XP"],
    ],
    href: "/profile",
    aksi: "Lihat karakter",
  },
];

/** Judul bagian — sama di kedua bentuk (dipaku maupun daftar biasa). */
function Kepala() {
  return (
    <div>
      <span className="block text-[11px] font-semibold tracking-wider text-aurum-lembut uppercase">
        Isi aplikasi
      </span>
      <h2 className="mt-4 text-3xl leading-[1.15] font-bold text-gading sm:text-[42px]">
        Semua yang kamu butuhkan,{" "}
        <span className="block sm:pl-[34%]">dalam satu aplikasi.</span>
      </h2>
    </div>
  );
}

/** Satu kartu isi aplikasi. */
function Kartu({ fitur }: { fitur: Fitur }) {
  const Icon = fitur.icon;
  return (
    <article className="rounded-3xl border border-line bg-indigo-tua p-6 sm:p-8">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-beranda text-arcana">
        <Icon className="h-5 w-5" aria-hidden />
      </span>

      <h3 className="mt-5 text-2xl leading-tight font-bold text-gading sm:text-3xl">
        {fitur.title}
      </h3>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-indigo-lembut">{fitur.desc}</p>

      {/* Garis rambut, lalu keterangan pendek dan satu tombol — susunannya
          mengikuti kartu pada referensi. */}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-line pt-5">
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          {fitur.fakta.map(([label, nilai]) => (
            <div key={label}>
              <dt className="text-[10px] font-semibold tracking-[.14em] text-indigo-lembut uppercase">
                {label}
              </dt>
              <dd className="mt-1 text-base font-medium text-gading tabular-nums">{nilai}</dd>
            </div>
          ))}
        </dl>

        <Link
          href={fitur.href}
          className="inline-flex items-center gap-1.5 rounded-full bg-arcana px-4 py-2 text-[13px] font-semibold text-white transition-all hover:gap-2.5"
        >
          {fitur.aksi}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </article>
  );
}

export function FiturGulir() {
  const kurangGerak = useKurangGerak();
  const [aktif, setAktif] = useState(0);
  const jalur = useRef<HTMLElement>(null);

  useEffect(() => {
    if (kurangGerak) return;
    const el = jalur.current;
    if (!el) return;

    let raf = 0;
    const hitung = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const panjang = r.height - window.innerHeight;
      if (panjang <= 0) return;
      const lewat = Math.min(Math.max(-r.top, 0), panjang);
      // Indeksnya dijepit di kartu terakhir, jadi bagian ini tidak pernah
      // "kehabisan" kartu walau gulirannya diteruskan.
      const berikut = Math.min(FITUR.length - 1, Math.floor((lewat / panjang) * FITUR.length));
      setAktif((kini) => (kini === berikut ? kini : berikut));
    };

    const saatGulir = () => {
      if (!raf) raf = requestAnimationFrame(hitung);
    };

    hitung();
    window.addEventListener("scroll", saatGulir, { passive: true });
    window.addEventListener("resize", saatGulir);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", saatGulir);
      window.removeEventListener("resize", saatGulir);
    };
  }, [kurangGerak]);

  // Kurangi gerak: tanpa paku dan tanpa jalur gulir — daftar biasa.
  if (kurangGerak) {
    return (
      <section className="border-b border-line px-4 py-12 sm:px-8 lg:py-16">
        <Kepala />
        <div className="mt-8 space-y-4">
          {FITUR.map((fitur) => (
            <Kartu key={fitur.title} fitur={fitur} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={jalur}
      className="relative border-b border-line"
      // Tinggi = satu layar untuk menampilkan, sisanya jalur gulir: tiap kartu
      // mendapat 55vh guliran.
      style={{ height: `${100 + FITUR.length * 55}vh` }}
    >
      <div className="sticky top-0 flex h-dvh flex-col justify-center overflow-hidden px-4 sm:px-8">
        <div className="mx-auto w-full max-w-3xl">
          <Kepala />

          {/* Semua kartu ditumpuk di satu sel kisi: yang tampak hanya kartu
              aktif dan bayangan kartu berikutnya di bawahnya. Tinggi wadahnya
              otomatis mengikuti kartu tertinggi, jadi tidak ada kartu terpotong. */}
          <div className="mt-7 grid">
            {FITUR.map((fitur, i) => {
              const jarak = i - aktif;
              const tampak = jarak === 0 || jarak === 1;
              return (
                <div
                  key={fitur.title}
                  aria-hidden={!tampak}
                  className={cn(
                    "col-start-1 row-start-1 self-start",
                    "transition-[transform,opacity] duration-500 ease-out",
                  )}
                  style={{
                    transform: `translateY(${jarak * 9}%) scale(${1 - jarak * 0.045})`,
                    opacity: jarak === 0 ? 1 : jarak === 1 ? 0.3 : 0,
                    zIndex: 20 - jarak,
                    visibility: tampak ? "visible" : "hidden",
                    pointerEvents: jarak === 0 ? "auto" : "none",
                  }}
                >
                  <Kartu fitur={fitur} />
                </div>
              );
            })}
          </div>

          {/* Penghitung dan titik penanda — sama seperti referensi. */}
          <div className="mt-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              {FITUR.map((fitur, i) => (
                <span
                  key={fitur.title}
                  aria-hidden
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    i === aktif ? "w-5 bg-arcana" : "w-1.5 bg-line",
                  )}
                />
              ))}
            </div>
            <p className="text-[11px] font-semibold tracking-[.14em] text-indigo-lembut tabular-nums">
              {String(aktif + 1).padStart(2, "0")} / {String(FITUR.length).padStart(2, "0")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
