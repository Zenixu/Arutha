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
import { ArahkanKeDashboard } from "@/components/native-gate";
import { SiteFooter } from "@/components/site-footer";
import { fetchMe } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";
import { DIMENSION_DESC, DIMENSION_LABEL, DIMENSIONS } from "@/lib/types";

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
    <div className="mb-8">
      <span className="mb-2 block text-[11px] font-semibold tracking-wider text-arcana uppercase">
        {label}
      </span>
      <h2 className="text-2xl font-bold text-white sm:text-3xl">{judul}</h2>
      <p className="mt-2 max-w-xl text-mist">{keterangan}</p>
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
    <div className="relative isolate min-h-dvh bg-void">
      {/* Cahaya latar yang bergerak pelan — satu lapisan tetap di belakang isi. */}
      <div aria-hidden className="aurora-hidup pointer-events-none fixed inset-0 -z-10" />

      {NATIVE ? <ArahkanKeDashboard /> : null}

      <header className="sticky top-0 z-40 border-b border-line bg-void">
        <div className="mx-auto flex h-14 w-full max-w-[1216px] items-center justify-between px-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="grid h-6 w-6 place-items-center rounded-sm bg-aurum text-[11px] font-black text-void"
            >
              A
            </span>
            <span className="text-sm font-bold tracking-wide text-white">ARUTHA</span>
          </Link>

          <nav aria-label="Bagian halaman" className="hidden items-center gap-6 md:flex">
            <a
              href="#dimensi"
              className="text-sm text-mist transition hover:text-white"
            >
              Lima Dimensi
            </a>
            <a
              href="#fitur"
              className="text-sm text-mist transition hover:text-white"
            >
              Fitur
            </a>
            <a
              href="#cara"
              className="text-sm text-mist transition hover:text-white"
            >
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
                  className="rounded px-3.5 py-2 text-sm font-medium text-mist transition hover:text-white"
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
        {/* ── Pembuka ──────────────────────────────────────────── */}
        <section className="grid grid-cols-1 items-center gap-10 border-b border-line py-14 lg:grid-cols-12 lg:gap-12 lg:py-24">
          <div className="anim-rise lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-arcana/40 bg-arcana/10 px-3 py-1 text-xs font-semibold text-arcana">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Pengembangan diri, dikemas sebagai game
            </span>

            <h1 className="font-tagline mt-5 text-[22px] leading-[1.25] text-balance text-white sm:text-[30px] xl:text-4xl">
              Ubah hidup nyata menjadi sebuah permainan.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-mist sm:text-lg">
              Arutha mengubah target hidupmu menjadi misi yang jelas. Kerjakan sedikit setiap hari,
              lihat lima dimensi kehidupanmu tumbuh, dan biarkan AI mendampingi langkahmu.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={me ? "/dashboard" : "/register"}
                className="inline-flex items-center gap-2 rounded bg-arcana px-6 py-3 text-sm font-semibold text-white transition hover:bg-arcana2"
              >
                {me ? "Lanjutkan perjalanan" : "Mulai gratis sekarang"}
                <ChevronRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="#fitur"
                className="rounded border border-line bg-surface2/60 px-6 py-3 text-sm font-medium text-white transition hover:bg-surface2"
              >
                Lihat fiturnya
              </Link>
            </div>

            <p className="mt-4 text-xs text-mist">
              Gratis sepenuhnya · Web &amp; Android · Bahasa Indonesia
            </p>
          </div>

          {/* Kartu ilustrasi — satu-satunya kotak berbingkai di bagian atas */}
          <div className="anim-rise lg:col-span-5" style={{ animationDelay: "120ms" }}>
            <div className="rounded border border-line bg-surface p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
                <div className="min-w-0">
                  <span className="text-[11px] tracking-wider text-mist uppercase">Identitas agen</span>
                  <span className="block truncate text-sm font-semibold text-white">Penjelajah Muda</span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full border border-arcana/40 bg-arcana/10 px-2.5 py-1 text-xs font-semibold text-arcana">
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
                      <span className="text-mist">{CONTOH_NILAI[index]}/100</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-void2">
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
                <p className="mt-1 text-sm font-medium text-white">Jalan cepat 20 menit</p>
                <p className="mt-0.5 text-xs text-mist">Hadiah +50 XP · menaikkan RAGA</p>
              </div>
            </div>

            <p className="mt-3 text-center text-[11px] text-mist">
              Contoh tampilan aplikasi — bukan data pengguna.
            </p>
          </div>
        </section>

        {/* ── Lima dimensi ─────────────────────────────────────── */}
        <section id="dimensi" className="scroll-mt-20 border-b border-line py-14 lg:py-20">
          <JudulSeksi
            label="Peta kemajuan"
            judul="Lima dimensi kehidupan"
            keterangan="Hidup yang baik itu seimbang. Arutha mengukur lima aspek penting dalam hidupmu — semuanya dalam satu tampilan."
          />

          {/* Satu panel, lima baris berpemisah garis tipis */}
          <div className="overflow-hidden rounded border border-line bg-surface">
            {DIMENSIONS.map((dimension, index) => (
              <div
                key={dimension}
                className={`flex flex-col gap-3 p-5 transition-colors hover:bg-white/[0.02] md:flex-row md:items-center md:justify-between md:gap-4 ${
                  index < DIMENSIONS.length - 1 ? "border-b border-line" : ""
                }`}
              >
                <div className="flex min-w-[190px] items-center gap-4">
                  <span
                    aria-hidden
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-black"
                    style={{
                      backgroundColor: `${DIMENSION_HEX[dimension]}22`,
                      color: DIMENSION_HEX[dimension],
                    }}
                  >
                    {DIMENSION_LABEL[dimension][0]}
                  </span>
                  <div>
                    <span className="block text-sm font-bold text-white">
                      {DIMENSION_LABEL[dimension]}
                    </span>
                    <span className="text-[11px] text-mist">
                      Pilar {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                </div>

                <p className="flex-1 text-sm leading-relaxed text-mist md:max-w-xl">
                  {DIMENSION_DESC[dimension]}
                </p>

                <span
                  className="shrink-0 text-xs font-semibold md:text-right"
                  style={{ color: DIMENSION_HEX[dimension] }}
                >
                  {String(index + 1).padStart(2, "0")} / 05
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ── Fitur ────────────────────────────────────────────── */}
        <section id="fitur" className="scroll-mt-20 border-b border-line py-14 lg:py-20">
          <JudulSeksi
            label="Isi aplikasi"
            judul="Semua yang kamu butuhkan"
            keterangan="Bukan sekadar daftar tugas. Arutha menggabungkan kebiasaan, refleksi, dan pendamping AI dalam satu pengalaman."
          />

          {/* Tanpa kotak: satu ikon berbingkai tipis sebagai penanda */}
          <div className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {FITUR.map((fitur) => {
              const Icon = fitur.icon;
              return (
                <div key={fitur.title} className="flex flex-col items-start gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-sm border border-arcana/40 bg-white/[0.02] text-arcana">
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <h3 className="text-sm font-semibold text-white">{fitur.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-mist">{fitur.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Cara kerja ───────────────────────────────────────── */}
        <section id="cara" className="scroll-mt-20 border-b border-line py-14 lg:py-20">
          <JudulSeksi
            label="Alur pemakaian"
            judul="Mulai dalam tiga langkah"
            keterangan="Tanpa penyiapan berbelit: tiga langkah ini sudah cukup untuk memulai."
          />

          <div className="grid overflow-hidden rounded border border-line bg-surface md:grid-cols-3">
            {LANGKAH.map((langkah, index) => (
              <div
                key={langkah.title}
                className={`flex flex-col justify-between p-6 sm:p-8 ${
                  index < LANGKAH.length - 1 ? "border-b border-line md:border-b-0 md:border-r" : ""
                }`}
              >
                <div>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-arcana/15 text-xs font-bold text-arcana">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-2.5 text-sm font-semibold text-white">
                    {langkah.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-mist">{langkah.desc}</p>
                </div>
                <span className="mt-8 text-[10px] tracking-wider text-mist/60 uppercase">
                  {langkah.tag}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ── Ajakan terakhir ──────────────────────────────────── */}
        <section className="py-14 lg:py-20">
          <div className="mx-auto max-w-3xl rounded border border-line bg-surface p-8 text-center sm:p-12">
            <span className="mb-3 block text-[11px] font-semibold tracking-wider text-arcana uppercase">
              Tanpa biaya
            </span>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Perjalananmu dimulai hari ini
            </h2>
            <p className="mx-auto mt-3 mb-8 max-w-xl text-mist">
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
