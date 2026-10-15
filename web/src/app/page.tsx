import Link from "next/link";
import {
  ArrowRight,
  Brain,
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
import { fetchMe } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";
import { DIMENSION_DESC, DIMENSION_LABEL, DIMENSIONS } from "@/lib/types";
import { cn } from "@/lib/utils";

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
 * Kisi berselang: setiap kolom ketiga digeser turun, jadi tepinya tidak rata
 * seperti deretan bata. Hanya berlaku di layar lebar — di layar sempit kolomnya
 * cuma dua (atau satu) dan geseran itu justru membuat tata letak tampak rusak.
 */
function geserBerselang(index: number) {
  if (index % 3 === 1) return "lg:mt-16";
  if (index % 3 === 2) return "lg:mt-8";
  return "";
}

/** Kepala bagian: label kecil, judul, lalu satu kalimat penjelas. */
function JudulSeksi({
  label,
  judul,
  keterangan,
}: {
  label: string;
  judul: string;
  keterangan: string;
}) {
  return (
    <div className="mb-10 max-w-2xl">
      <span className="mb-2 block text-[11px] font-semibold tracking-wider text-aurum-lembut uppercase">
        {label}
      </span>
      <h2 className="text-2xl font-bold text-gading sm:text-3xl">{judul}</h2>
      <p className="mt-3 leading-relaxed text-indigo-lembut">{keterangan}</p>
    </div>
  );
}

export default async function LandingPage() {
  // Di Android tidak ada render server: halaman ini selalu tampil sebagai
  // halaman perkenalan, lalu `ArahkanKeDashboard` memindahkan pengguna yang
  // sudah punya sesi langsung ke dalam aplikasi.
  const me = NATIVE ? null : await fetchMe();

  return (
    // Kanvas rata satu warna — tanpa cahaya latar, tanpa gradien. Seluruh
    // halaman dibagi oleh garis rambut 1 px, bukan oleh kotak berwarna.
    <div className="relative isolate min-h-dvh bg-beranda">
      {NATIVE ? <ArahkanKeDashboard /> : null}

      <header className="sticky top-0 z-40 border-b border-line bg-beranda">
        <div className="mx-auto flex h-16 w-full max-w-[1216px] items-center justify-between gap-4 px-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoArutha className="h-10" prioritas />
            <span className="text-sm font-bold tracking-wide text-gading">ARUTHA</span>
          </Link>

          <nav aria-label="Bagian halaman" className="hidden items-center gap-7 md:flex">
            <a href="#dimensi" className="text-sm text-indigo-lembut transition hover:text-gading">
              Lima Dimensi
            </a>
            <a href="#fitur" className="text-sm text-indigo-lembut transition hover:text-gading">
              Fitur
            </a>
            <a href="#cara" className="text-sm text-indigo-lembut transition hover:text-gading">
              Cara Kerja
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {me ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded bg-arcana px-4 py-2 text-sm font-semibold text-white transition hover:bg-arcana2"
              >
                Buka Dashboard
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded px-3.5 py-2 text-sm font-medium text-indigo-lembut transition hover:text-gading"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded bg-arcana px-4 py-2 text-sm font-semibold text-white transition hover:bg-arcana2"
                >
                  Mulai gratis
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1216px] px-4 sm:px-8">
        {/* ── Pembuka: teks di kiri, satu blok besar di kanan ───── */}
        <section className="grid grid-cols-1 items-center gap-10 border-b border-line py-14 lg:grid-cols-12 lg:gap-14 lg:py-24">
          <div className="anim-rise lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-aurum-lembut/35 bg-aurum-lembut/10 px-3 py-1 text-xs font-semibold text-aurum-lembut">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Pengembangan diri, dikemas sebagai game
            </span>

            <h1 className="font-tagline mt-6 text-[26px] leading-[1.2] text-balance text-gading sm:text-[34px] xl:text-[42px]">
              Ubah hidup nyata menjadi sebuah permainan.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-indigo-lembut sm:text-lg">
              Arutha mengubah target hidupmu menjadi misi yang jelas. Kerjakan sedikit setiap hari,
              lihat lima dimensi kehidupanmu tumbuh, dan biarkan AI mendampingi langkahmu.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={me ? "/dashboard" : "/register"}
                className="inline-flex items-center gap-2 rounded bg-arcana px-6 py-3 text-sm font-semibold text-white transition hover:bg-arcana2"
              >
                {me ? "Lanjutkan perjalanan" : "Mulai gratis sekarang"}
                <ChevronRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="#fitur"
                className="rounded border border-line px-6 py-3 text-sm font-medium text-gading transition hover:bg-white/[0.04]"
              >
                Lihat fiturnya
              </Link>
            </div>

            <p className="mt-5 text-xs text-indigo-lembut/80">
              Gratis sepenuhnya · Web &amp; Android · Bahasa Indonesia
            </p>
          </div>

          {/* Blok visual — satu-satunya bidang besar di bagian atas. */}
          <div className="anim-rise lg:col-span-5" style={{ animationDelay: "120ms" }}>
            <div className="rounded bg-indigo-tua p-6 sm:p-7">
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
                    12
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
                      <span className="text-indigo-lembut">{CONTOH_NILAI[index]}/100</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${CONTOH_NILAI[index]}%`,
                          backgroundColor: DIMENSION_HEX[dimension],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Pemisah garis tipis, bukan kartu di dalam kartu */}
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

        {/* ── Lima dimensi: judul lebar, lalu kisi berselang ────── */}
        <section id="dimensi" className="scroll-mt-20 border-b border-line py-14 lg:py-20">
          <JudulSeksi
            label="Peta kemajuan"
            judul="Lima dimensi kehidupan"
            keterangan="Hidup yang baik itu seimbang. Arutha mengukur lima aspek penting dalam hidupmu — semuanya dalam satu tampilan."
          />

          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {DIMENSIONS.map((dimension, index) => (
              <article key={dimension} className={cn("min-w-0", geserBerselang(index))}>
                {/* Petak seragam warna permukaan — seperti blok gambar di
                    referensi. Warnanya sengaja sama semua; yang membedakan
                    tiap dimensi cukup huruf dan nomornya. */}
                <div className="flex h-36 items-end rounded bg-indigo-tua p-5 sm:h-44">
                  <span
                    aria-hidden
                    className="text-4xl leading-none font-black"
                    style={{ color: DIMENSION_HEX[dimension] }}
                  >
                    {DIMENSION_LABEL[dimension][0]}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-bold text-gading">{DIMENSION_LABEL[dimension]}</h3>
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
            {/* Petak keenam menutup kisinya supaya tidak ada lubang di kanan
                bawah. Susunannya sama — blok lalu keterangan — hanya isinya
                catatan singkat, bukan salah satu dimensi. */}
            <article className={cn("min-w-0", geserBerselang(DIMENSIONS.length))}>
              <div className="flex h-36 items-end rounded bg-indigo-tua p-5 sm:h-44">
                <span className="text-[11px] font-semibold tracking-wider text-aurum-lembut uppercase">
                  Cara membacanya
                </span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-indigo-lembut">
                Tiap dimensi bernilai 0–100. Angkanya naik saat kamu mengerjakan misi yang
                menyentuh dimensi itu — tidak ada jalan pintas.
              </p>
            </article>
          </div>
        </section>

        {/* ── Fitur: teks sempit di kiri, kisi di kanan ─────────── */}
        <section id="fitur" className="scroll-mt-20 border-b border-line py-14 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <span className="mb-2 block text-[11px] font-semibold tracking-wider text-aurum-lembut uppercase">
                Isi aplikasi
              </span>
              <h2 className="text-2xl font-bold text-gading sm:text-3xl">
                Semua yang kamu butuhkan
              </h2>
              <p className="mt-3 leading-relaxed text-indigo-lembut">
                Bukan sekadar daftar tugas. Arutha menggabungkan kebiasaan, refleksi, dan pendamping
                AI dalam satu pengalaman.
              </p>
              <Link
                href={me ? "/dashboard" : "/register"}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-arcana transition hover:text-arcana2"
              >
                Coba sekarang
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>

            {/* Tanpa kotak: satu ikon berbingkai tipis sebagai penanda */}
            <div className="grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:col-span-7">
              {FITUR.map((fitur) => {
                const Icon = fitur.icon;
                return (
                  <div key={fitur.title} className="flex flex-col items-start gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded border border-arcana/40 bg-white/[0.02] text-arcana">
                      <Icon className="h-[18px] w-[18px]" aria-hidden />
                    </span>
                    <h3 className="text-sm font-semibold text-gading">{fitur.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-indigo-lembut">{fitur.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Cara kerja ───────────────────────────────────────── */}
        <section id="cara" className="scroll-mt-20 border-b border-line py-14 lg:py-20">
          <JudulSeksi
            label="Alur pemakaian"
            judul="Mulai dalam tiga langkah"
            keterangan="Tanpa penyiapan berbelit: tiga langkah ini sudah cukup untuk memulai."
          />

          <div className="grid overflow-hidden rounded bg-indigo-tua md:grid-cols-3">
            {LANGKAH.map((langkah, index) => (
              <div
                key={langkah.title}
                className={cn(
                  "flex flex-col justify-between p-6 sm:p-8",
                  index < LANGKAH.length - 1 && "border-b border-line md:border-r md:border-b-0",
                )}
              >
                <div>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-arcana/20 text-xs font-bold text-arcana">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-2.5 text-sm font-semibold text-gading">{langkah.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-indigo-lembut">{langkah.desc}</p>
                </div>
                <span className="mt-8 text-[10px] tracking-wider text-indigo-lembut/70 uppercase">
                  {langkah.tag}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ── Ajakan terakhir ──────────────────────────────────── */}
        <section className="py-14 lg:py-20">
          <div className="mx-auto max-w-3xl rounded bg-indigo-tua p-8 text-center sm:p-12">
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
              className="inline-flex items-center gap-2 rounded bg-arcana px-7 py-3 text-sm font-semibold text-white transition hover:bg-arcana2"
            >
              {me ? "Buka Dashboard" : "Buat karakter gratis"}
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
