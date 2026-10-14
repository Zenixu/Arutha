import Link from "next/link";
import { Brain, Flame, LineChart, Sparkles, Swords, Trophy, Wand2 } from "lucide-react";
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
  },
  {
    title: "Kerjakan misi",
    desc: "Setiap hari ada misi kecil yang bisa langsung kamu kerjakan.",
  },
  {
    title: "Lihat kemajuan",
    desc: "Nilai lima dimensimu naik, level bertambah, kebiasaan terbentuk.",
  },
];

/** Angka contoh untuk kartu ilustrasi di beranda — bukan data pengguna. */
const CONTOH_NILAI = [72, 64, 48, 81, 59];

export default async function LandingPage() {
  // Di Android tidak ada render server: halaman ini selalu tampil sebagai
  // halaman perkenalan, lalu `ArahkanKeDashboard` memindahkan pengguna yang
  // sudah punya sesi langsung ke dalam aplikasi.
  const me = NATIVE ? null : await fetchMe();

  return (
    <div className="aurora min-h-dvh">
      {NATIVE ? <ArahkanKeDashboard /> : null}

      <header className="sticky top-0 z-40 border-b border-line/60 bg-void/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span
              aria-hidden
              className="grid h-9 w-9 place-items-center rounded-xl bg-aurum text-base font-black text-void"
            >
              A
            </span>
            <span className="text-sm font-bold tracking-wide text-white">ARUTHA</span>
          </Link>

          <nav aria-label="Bagian halaman" className="hidden items-center gap-6 text-sm text-mist md:flex">
            <a href="#dimensi" className="transition hover:text-white">
              Lima Dimensi
            </a>
            <a href="#fitur" className="transition hover:text-white">
              Fitur
            </a>
            <a href="#cara" className="transition hover:text-white">
              Cara Kerja
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {me ? (
              <Link
                href="/dashboard"
                className="rounded-xl bg-aurum px-4 py-2 text-sm font-semibold text-void"
              >
                Buka Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-mist transition hover:text-white"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-aurum px-4 py-2 text-sm font-semibold text-void"
                >
                  Mulai gratis
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* ── Pembuka ──────────────────────────────────────────── */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16">
          <div className="anim-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-arcana/40 bg-arcana/10 px-3 py-1 text-xs font-semibold text-arcana">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Pengembangan diri, dikemas sebagai game
            </span>

            {/*
              Judul utama: satu warna (putih) — tanpa potongan kata berwarna
              lain. Ukurannya sengaja tidak terlalu besar supaya kalimatnya
              masih nyaman dibaca baris demi baris, dan pemenggalannya
              diserahkan ke `text-balance` agar kedua baris seimbang.
            */}
            <h1 className="font-tagline mt-5 text-[22px] leading-[1.25] text-balance text-white sm:text-[30px] xl:text-4xl">
              Ubah hidup nyata menjadi sebuah permainan.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-mist sm:text-lg">
              Arutha mengubah target hidupmu menjadi misi yang jelas. Kerjakan sedikit setiap hari,
              lihat lima dimensi kehidupanmu tumbuh, dan biarkan AI mendampingi langkahmu.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={me ? "/dashboard" : "/register"}
                className="rounded-xl bg-aurum px-6 py-3 text-sm font-semibold text-void transition hover:bg-aurum2"
              >
                {me ? "Lanjutkan perjalanan" : "Mulai gratis sekarang"}
              </Link>
              <Link
                href="#fitur"
                className="rounded-xl border border-line bg-surface2/60 px-6 py-3 text-sm font-medium text-white transition hover:bg-surface2"
              >
                Lihat fiturnya
              </Link>
            </div>

            <p className="mt-4 text-xs text-mist">
              Gratis sepenuhnya · Web &amp; Android · Bahasa Indonesia
            </p>
          </div>

          {/* Kartu ilustrasi — satu-satunya kotak berbingkai di bagian atas */}
          <div className="anim-rise" style={{ animationDelay: "120ms" }}>
            <div className="panel panel-glow p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-arcana text-base font-black text-white"
                  >
                    7
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-mist">Level</p>
                    <p className="truncate text-sm font-semibold text-white">Penjelajah Muda</p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-streak/40 bg-streak/10 px-2.5 py-1 text-xs font-semibold text-streak">
                  <Flame className="h-3.5 w-3.5" aria-hidden /> 12
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {DIMENSIONS.map((dimension, index) => (
                  <div key={dimension} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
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
              <div className="mt-5 border-t border-line/60 pt-4">
                <p className="text-xs font-semibold text-aurum">Misi hari ini</p>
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
        <section
          id="dimensi"
          className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6 lg:py-14"
        >
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Lima dimensi kehidupan</h2>
          <p className="mt-2 max-w-2xl text-mist">
            Hidup yang baik itu seimbang. Arutha mengukur lima aspek penting dalam hidupmu — semuanya
            dalam satu tampilan.
          </p>

          {/* Satu panel, lima baris berpemisah garis tipis */}
          <div className="panel mt-6 divide-y divide-line/70 overflow-hidden">
            {DIMENSIONS.map((dimension) => (
              <div
                key={dimension}
                className="flex items-start gap-3 px-4 py-3.5 sm:items-center sm:gap-4 sm:px-5"
              >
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
                <div className="min-w-0 sm:flex sm:flex-1 sm:items-baseline sm:gap-3">
                  <h3
                    className="text-sm font-bold sm:w-16 sm:shrink-0"
                    style={{ color: DIMENSION_HEX[dimension] }}
                  >
                    {DIMENSION_LABEL[dimension]}
                  </h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-mist sm:mt-0">
                    {DIMENSION_DESC[dimension]}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Fitur ────────────────────────────────────────────── */}
        <section
          id="fitur"
          className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6 lg:py-14"
        >
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Semua yang kamu butuhkan</h2>
          <p className="mt-2 max-w-2xl text-mist">
            Bukan sekadar daftar tugas. Arutha menggabungkan kebiasaan, refleksi, dan pendamping AI
            dalam satu pengalaman yang menyenangkan.
          </p>

          {/* Tanpa kotak: ikon kecil sebagai penanda, teks yang dibaca */}
          <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {FITUR.map((fitur) => {
              const Icon = fitur.icon;
              return (
                <div key={fitur.title} className="flex gap-3">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-arcana" aria-hidden />
                  <div>
                    <h3 className="text-sm font-semibold text-white">{fitur.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-mist">{fitur.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Cara kerja ───────────────────────────────────────── */}
        <section
          id="cara"
          className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6 lg:py-14"
        >
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Mulai dalam tiga langkah</h2>

          <div className="panel mt-6 grid divide-y divide-line/70 overflow-hidden md:grid-cols-3 md:divide-x md:divide-y-0">
            {LANGKAH.map((langkah, index) => (
              <div key={langkah.title} className="px-4 py-4 sm:px-5 sm:py-5">
                <span
                  aria-hidden
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-aurum/15 text-xs font-bold text-aurum"
                >
                  {index + 1}
                </span>
                <h3 className="mt-2.5 text-sm font-semibold text-white">{langkah.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-mist">{langkah.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Ajakan terakhir ──────────────────────────────────── */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
          <div className="panel panel-glow p-8 text-center sm:p-10">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Perjalananmu dimulai hari ini
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-mist">
              Buat karaktermu, kerjakan misi pertamamu, dan lihat dimensi kehidupanmu tumbuh.
            </p>
            <Link
              href={me ? "/dashboard" : "/register"}
              className="mt-6 inline-block rounded-xl bg-aurum px-7 py-3 text-sm font-semibold text-void transition hover:bg-aurum2"
            >
              {me ? "Buka Dashboard" : "Buat karakter gratis"}
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
