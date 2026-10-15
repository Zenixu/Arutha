import Link from "next/link";
import {
  ArrowRight,
  Brain,
  ChevronDown,
  ChevronRight,
  Flame,
  LineChart,
  Sparkles,
  Swords,
  Trophy,
  Wand2,
} from "lucide-react";
import { DIMENSION_HEX } from "@/components/dimension-radar";
import { LogoArutha } from "@/components/logo-arutha";
import { ArahkanKeDashboard } from "@/components/native-gate";
import { SiteFooter } from "@/components/site-footer";
import { AngkaNaik } from "@/components/ui/angka-naik";
import { BilahNaik } from "@/components/ui/bilah-naik";
import { SeksiMuncul } from "@/components/ui/seksi-muncul";
import { fetchMe } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";
import { DIMENSION_DESC, DIMENSION_LABEL, DIMENSIONS } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Empat item navigasi — jumlahnya mengikuti bilah atas di referensi. */
const NAV = [
  { href: "#dimensi", label: "Lima Dimensi" },
  { href: "#fitur", label: "Fitur" },
  { href: "#cara", label: "Cara Kerja" },
  { href: "/codex", label: "Codex" },
];

const FITUR = [
  {
    icon: Swords,
    title: "Misi harian",
    desc: "Misi kecil yang realistis setiap hari — Daily, Weekly, Monthly, dan Spesial.",
  },
  {
    icon: Wand2,
    title: "Dibantu AI",
    desc: "AI menyusun misi sesuai kondisi dan tujuanmu, lalu menilai bukti penyelesaiannya.",
  },
  {
    icon: Flame,
    title: "Streak & konsistensi",
    desc: "Rentetan hari aktifmu dijaga agar kebiasaan baik benar-benar terbentuk.",
  },
  {
    icon: LineChart,
    title: "Lima dimensi",
    desc: "JIWA, RAGA, HARTA, ILMU, KARMA tumbuh seimbang — terlihat jelas di grafik.",
  },
  {
    icon: Brain,
    title: "Pendamping pribadi",
    desc: "The Arbiter membantumu menyusun rencana; Soul Guard menemanimu saat berat.",
  },
  {
    icon: Trophy,
    title: "Level & bakat",
    desc: "Kumpulkan XP, naik level, dan buka bakat serta arketipe khas karaktermu.",
  },
];

const LANGKAH = [
  {
    title: "Kenali dirimu",
    desc: "Jawab beberapa pertanyaan singkat untuk memetakan kondisi awalmu.",
    tag: "Tahap inisiasi",
  },
  {
    title: "Kerjakan misi",
    desc: "Setiap hari ada misi kecil yang bisa langsung kamu kerjakan.",
    tag: "Rutin harian",
  },
  {
    title: "Lihat kemajuan",
    desc: "Nilai lima dimensimu naik, level bertambah, kebiasaan terbentuk.",
    tag: "Kemajuan nyata",
  },
];

/** Angka contoh untuk kartu ilustrasi di beranda — bukan data pengguna. */
const CONTOH_NILAI = [72, 64, 48, 81, 59];

/**
 * Tiga blok "cara kerja" digeser naik-turun seperti di referensi: kolom kiri
 * paling atas, kolom kanan turun sedikit, kolom tengah paling turun. Hanya di
 * layar lebar — di layar sempit kolomnya menumpuk dan geseran itu justru
 * membuat tata letak tampak rusak.
 */
function geserKotak(index: number) {
  if (index === 1) return "lg:mt-40";
  if (index === 2) return "lg:mt-10";
  return "";
}

export default async function LandingPage() {
  // Di Android tidak ada render server: halaman ini selalu tampil sebagai
  // halaman perkenalan, lalu `ArahkanKeDashboard` memindahkan pengguna yang
  // sudah punya sesi langsung ke dalam aplikasi.
  const me = NATIVE ? null : await fetchMe();

  return (
    // Kanvas rata satu warna — tanpa cahaya latar, tanpa gradien.
    <div className="relative isolate min-h-dvh bg-beranda">
      {NATIVE ? <ArahkanKeDashboard /> : null}

      {/*
        Seluruh isi halaman duduk di dalam satu bidang bersudut membulat —
        meniru kartu pada referensi — sementara footer berada di luarnya.
        Permukaannya lebih terang daripada kanvas, dan tiap blok di dalamnya
        justru lebih gelap: arah kontras yang sama dengan referensi.
      */}
      <div className="mx-auto w-full max-w-[1216px] p-3 sm:p-6">
        <div className="overflow-hidden rounded-[28px] border border-line bg-indigo-tua">
          <header className="border-b border-line">
            <div className="flex h-16 items-center justify-between gap-2 px-3 sm:px-6">
              {/* Lambang di dalam pil, bukan telanjang di atas kanvas. */}
              <Link
                href="/"
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-beranda py-1.5 pr-4 pl-2 transition hover:border-aurum-lembut/40"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-beranda">
                  <LogoArutha className="h-5" prioritas />
                </span>
                <span className="text-[11px] font-bold tracking-[0.18em] text-gading">
                  ARUTHA
                </span>
              </Link>

              {/* Item navigasi berupa pil, bukan tautan telanjang. */}
              <nav aria-label="Bagian halaman" className="hidden items-center gap-1 md:flex">
                {NAV.map((t) => (
                  <a
                    key={t.href}
                    href={t.href}
                    className="rounded-full px-4 py-2 text-sm text-indigo-lembut transition hover:bg-beranda hover:text-gading"
                  >
                    {t.label}
                  </a>
                ))}
              </nav>

              {/* Ujung kanan: pil aksi dengan lingkaran di ujungnya. */}
              <div className="flex shrink-0 items-center gap-2">
                {me ? (
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 rounded-full bg-arcana py-1.5 pr-1.5 pl-4 text-sm font-semibold text-white transition hover:bg-arcana2"
                  >
                    Buka Dashboard
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20">
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </span>
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="hidden rounded-full px-4 py-2 text-sm font-medium text-indigo-lembut transition hover:text-gading sm:inline-flex"
                    >
                      Masuk
                    </Link>
                    <Link
                      href="/register"
                      className="inline-flex items-center gap-2 rounded-full bg-arcana py-1.5 pr-1.5 pl-4 text-sm font-semibold text-white transition hover:bg-arcana2"
                    >
                      Mulai gratis
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20">
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </span>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </header>

          <main>
            {/* ── Pembuka: tiga baris judul di kiri, satu blok besar di kanan,
                   lalu satu pil aksi berdampingan dengan satu lingkaran ── */}
            <section className="grid gap-8 border-b border-line px-4 py-12 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-16">
              <div className="anim-rise lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-full border border-aurum-lembut/35 bg-aurum-lembut/10 px-3.5 py-1.5 text-xs font-semibold text-aurum-lembut">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  Pengembangan diri, dikemas sebagai game
                </span>

                <h1 className="font-tagline mt-6 text-[28px] leading-[1.18] text-balance text-gading sm:text-[36px] xl:text-[44px]">
                  Ubah hidup nyata menjadi sebuah permainan.
                </h1>

                <p className="mt-6 max-w-xl text-base leading-relaxed text-indigo-lembut sm:text-lg">
                  Arutha mengubah target hidupmu menjadi misi yang jelas. Kerjakan sedikit setiap
                  hari, lihat lima dimensi kehidupanmu tumbuh, dan biarkan AI mendampingi langkahmu.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    href={me ? "/dashboard" : "/register"}
                    className="inline-flex items-center gap-2 rounded-full bg-arcana py-2.5 pr-2.5 pl-6 text-sm font-semibold text-white transition hover:bg-arcana2"
                  >
                    {me ? "Lanjutkan perjalanan" : "Mulai gratis sekarang"}
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20">
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </span>
                  </Link>
                  <a
                    href="#fitur"
                    aria-label="Lihat fiturnya"
                    className="grid h-11 w-11 place-items-center rounded-full border border-line text-gading transition hover:bg-beranda"
                  >
                    <ChevronDown className="h-4 w-4" aria-hidden />
                  </a>
                </div>

                <p className="mt-5 text-xs text-indigo-lembut/80">
                  Gratis sepenuhnya · Web &amp; Android · Bahasa Indonesia
                </p>
              </div>

              {/* Blok visual — satu-satunya bidang besar di bagian atas. */}
              <div className="anim-rise lg:col-span-5" style={{ animationDelay: "120ms" }}>
                <div className="rounded-3xl bg-beranda p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
                    <div className="min-w-0">
                      <span className="text-[11px] tracking-wider text-indigo-lembut uppercase">
                        Identitas agen
                      </span>
                      <span className="block truncate text-sm font-semibold text-gading">
                        Penjelajah Muda
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full border border-arcana/40 bg-arcana/15 px-2.5 py-1 text-xs font-semibold text-arcana">
                        Level 7
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-streak/40 bg-streak/10 px-2.5 py-1 text-xs font-semibold text-streak">
                        <Flame className="h-3.5 w-3.5" aria-hidden />
                        <AngkaNaik ke={12} durasi={0.9} />
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3.5 py-4">
                    {DIMENSIONS.map((dimension, index) => (
                      <div key={dimension}>
                        <div className="mb-1.5 flex justify-between text-xs">
                          <span className="font-semibold" style={{ color: DIMENSION_HEX[dimension] }}>
                            {DIMENSION_LABEL[dimension]}
                          </span>
                          {/* Angka dan batangnya beranimasi bersama: angka menghitung
                              naik, batangnya tumbuh dari kiri. */}
                          <AngkaNaik
                            ke={CONTOH_NILAI[index]}
                            akhiran="/100"
                            className="text-indigo-lembut"
                          />
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-black/40">
                          <BilahNaik
                            persen={CONTOH_NILAI[index]}
                            warna={DIMENSION_HEX[dimension]}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="my-1 border-t border-line" />

                  <div className="pt-3">
                    <p className="text-xs font-semibold text-arcana">Misi hari ini</p>
                    <p className="mt-1 text-sm font-medium text-gading">Jalan cepat 20 menit</p>
                    <p className="mt-0.5 text-xs text-indigo-lembut">
                      Hadiah +50 XP · menaikkan RAGA
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-center text-[11px] text-indigo-lembut/80">
                  Contoh tampilan aplikasi — bukan data pengguna.
                </p>
              </div>
            </section>

            {/* ── Lima dimensi: pengantar di kiri, kisi petak di kanan ── */}
            <SeksiMuncul
              id="dimensi"
              className="scroll-mt-6 border-b border-line px-4 py-12 sm:px-8 lg:py-16"
            >
              <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-4">
                  <span className="mb-2 block text-[11px] font-semibold tracking-wider text-aurum-lembut uppercase">
                    Peta kemajuan
                  </span>
                  <h2 className="text-2xl font-bold text-gading sm:text-3xl">
                    Lima dimensi kehidupan
                  </h2>
                  <p className="mt-3 leading-relaxed text-indigo-lembut">
                    Hidup yang baik itu seimbang. Arutha mengukur lima aspek penting dalam hidupmu —
                    semuanya dalam satu tampilan.
                  </p>
                  <Link
                    href={me ? "/dashboard" : "/register"}
                    className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-gading transition hover:bg-beranda"
                  >
                    Lihat dimensimu
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
                  {DIMENSIONS.map((dimension, index) => (
                    <article key={dimension} className="min-w-0">
                      {/* Petak seragam warna permukaan — seperti blok gambar di
                          referensi. Warnanya sengaja sama semua; yang membedakan
                          tiap dimensi cukup huruf dan nomornya. */}
                      <div className="flex aspect-square flex-col justify-between rounded-2xl bg-beranda p-5">
                        <span
                          aria-hidden
                          className="self-end text-[11px] font-semibold text-indigo-lembut/70"
                        >
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span
                          aria-hidden
                          className="text-6xl leading-none font-black"
                          style={{ color: DIMENSION_HEX[dimension] }}
                        >
                          {DIMENSION_LABEL[dimension][0]}
                        </span>
                      </div>

                      <div className="mt-4 flex items-baseline justify-between gap-3">
                        <h3 className="text-sm font-bold text-gading">
                          {DIMENSION_LABEL[dimension]}
                        </h3>
                        <span
                          className="shrink-0 text-[11px] font-semibold"
                          style={{ color: DIMENSION_HEX[dimension] }}
                        >
                          {String(index + 1).padStart(2, "0")} / 05
                        </span>
                      </div>

                      <p className="mt-1.5 text-sm leading-relaxed text-indigo-lembut">
                        {DIMENSION_DESC[dimension]}
                      </p>
                    </article>
                  ))}
                  {/* Petak keenam menutup kisinya supaya tidak ada lubang di
                      kanan bawah. Susunannya sama — blok lalu keterangan. */}
                  <article className="min-w-0">
                    <div className="flex aspect-square flex-col justify-between rounded-2xl bg-beranda p-5">
                      <span
                        aria-hidden
                        className="self-end text-[11px] font-semibold text-indigo-lembut/70"
                      >
                        0–100
                      </span>
                      {/* Huruf besar, sama seperti lima petak lain — bukan gambar,
                          supaya polanya benar-benar seragam. */}
                      <span aria-hidden className="text-6xl leading-none font-black text-aurum-lembut">
                        A
                      </span>
                    </div>
                    <div className="mt-4 flex items-baseline justify-between gap-3">
                      <h3 className="text-sm font-bold text-gading">Cara membacanya</h3>
                      <span className="shrink-0 text-[11px] font-semibold text-aurum-lembut">
                        Catatan
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-indigo-lembut">
                      Tiap dimensi bernilai 0–100. Angkanya naik saat kamu mengerjakan misi yang
                      menyentuh dimensi itu — tidak ada jalan pintas.
                    </p>
                  </article>
                </div>
              </div>
            </SeksiMuncul>

            {/* ── Fitur: label kecil, judul dua baris (baris kedua menjorok),
                   lalu enam butir ── */}
            <SeksiMuncul id="fitur" className="scroll-mt-6 border-b border-line px-4 py-12 sm:px-8 lg:py-16">
              <span className="block text-[11px] font-semibold tracking-wider text-aurum-lembut uppercase">
                Isi aplikasi
              </span>
              <h2 className="mt-4 text-3xl leading-[1.15] font-bold text-gading sm:text-[42px]">
                Semua yang kamu butuhkan,{" "}
                <span className="block sm:pl-[34%]">dalam satu aplikasi.</span>
              </h2>

              <div className="mt-10 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
                {FITUR.map((fitur) => {
                  const Icon = fitur.icon;
                  return (
                    <div key={fitur.title} className="flex flex-col items-start gap-3">
                      {/* Penanda bulat, bukan kotak berbingkai tipis. */}
                      <span className="grid h-11 w-11 place-items-center rounded-full bg-beranda text-arcana">
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <h3 className="text-sm font-semibold text-gading">{fitur.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-indigo-lembut">
                        {fitur.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </SeksiMuncul>

            {/* ── Cara kerja: tiga blok persegi bertingkat, label di atasnya dan
                   keterangan di bawahnya ── */}
            <SeksiMuncul id="cara" className="scroll-mt-6 border-b border-line px-4 py-12 sm:px-8 lg:py-16">
              <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:items-start lg:gap-8">
                {LANGKAH.map((langkah, index) => (
                  <article key={langkah.title} className={cn("min-w-0", geserKotak(index))}>
                    <div className="flex items-center gap-2">
                      <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-arcana" />
                      <span className="text-[11px] font-semibold tracking-wider text-aurum-lembut uppercase">
                        {langkah.tag}
                      </span>
                    </div>

                    <div className="mt-3 grid aspect-square place-items-center rounded-3xl bg-beranda">
                      <span aria-hidden className="text-[64px] leading-none font-black text-gading/30">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <h3 className="mt-5 text-base font-semibold text-gading">{langkah.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-indigo-lembut">
                      {langkah.desc}
                    </p>
                  </article>
                ))}
              </div>
            </SeksiMuncul>

            {/* ── Ajakan terakhir ──────────────────────────────────── */}
            <SeksiMuncul className="px-4 py-12 sm:px-8 lg:py-16">
              <div className="rounded-[28px] bg-beranda p-8 text-center sm:p-12">
                <span className="mb-3 block text-[11px] font-semibold tracking-wider text-aurum-lembut uppercase">
                  Tanpa biaya
                </span>
                <h2 className="text-2xl font-bold text-gading sm:text-3xl">
                  Perjalananmu dimulai hari ini
                </h2>
                <p className="mx-auto mt-3 mb-8 max-w-xl text-indigo-lembut">
                  Buat karaktermu, kerjakan misi pertamamu, dan lihat dimensi kehidupanmu tumbuh.
                </p>
                <Link
                  href={me ? "/dashboard" : "/register"}
                  className="inline-flex items-center gap-2 rounded-full bg-arcana py-2.5 pr-2.5 pl-6 text-sm font-semibold text-white transition hover:bg-arcana2"
                >
                  {me ? "Buka Dashboard" : "Buat karakter gratis"}
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20">
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  </span>
                </Link>
              </div>
            </SeksiMuncul>
          </main>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
