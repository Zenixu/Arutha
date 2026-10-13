import Link from "next/link";
import {
  Brain,
  CalendarCheck,
  Flame,
  LineChart,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  Wand2,
} from "lucide-react";
import { DIMENSION_HEX } from "@/components/dimension-radar";
import { ArahkanKeDashboard } from "@/components/native-gate";
import { fetchMe } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";
import { DIMENSION_DESC, DIMENSION_LABEL, DIMENSIONS } from "@/lib/types";

const FEATURES = [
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

const STEPS = [
  {
    icon: Sparkles,
    title: "1. Kenali dirimu",
    desc: "Jawab beberapa pertanyaan singkat untuk memetakan kondisi awalmu.",
  },
  {
    icon: CalendarCheck,
    title: "2. Kerjakan misi",
    desc: "Setiap hari ada misi kecil yang bisa langsung kamu kerjakan.",
  },
  {
    icon: LineChart,
    title: "3. Lihat kemajuan",
    desc: "Nilai lima dimensimu naik, level bertambah, kebiasaan terbentuk.",
  },
];

const SAMPLE_VALUES = [72, 64, 48, 81, 59];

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
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-aurum to-aurum2 text-base font-black text-void">
              A
            </span>
            <span className="text-sm font-bold tracking-wide text-white">ARUTHA</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-mist md:flex">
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
                className="rounded-xl bg-gradient-to-b from-aurum to-aurum2 px-4 py-2 text-sm font-semibold text-void"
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
                  className="rounded-xl bg-gradient-to-b from-aurum to-aurum2 px-4 py-2 text-sm font-semibold text-void"
                >
                  Mulai gratis
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
        <div className="anim-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-arcana/40 bg-arcana/10 px-3 py-1 text-xs font-semibold text-arcana">
            <Sparkles className="h-3.5 w-3.5" />
            Pengembangan diri, dikemas sebagai game
          </span>

          <h1 className="mt-5 text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Ubah hidup nyata
            <br />
            menjadi <span className="gold-text">sebuah permainan</span>.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-mist sm:text-lg">
            Arutha mengubah target hidupmu menjadi misi yang jelas. Kerjakan sedikit setiap hari,
            lihat lima dimensi kehidupanmu tumbuh, dan biarkan AI mendampingi langkahmu.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={me ? "/dashboard" : "/register"}
              className="rounded-xl bg-gradient-to-b from-aurum to-aurum2 px-6 py-3 text-sm font-semibold text-void shadow-[0_16px_40px_-18px_rgba(242,200,91,0.9)] transition hover:brightness-110"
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

          <p className="mt-4 text-xs text-mist/80">
            Gratis sepenuhnya · Web &amp; Android · Bahasa Indonesia
          </p>
        </div>

        {/* Kartu ilustrasi */}
        <div className="anim-rise" style={{ animationDelay: "120ms" }}>
          <div className="panel panel-glow anim-float p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-arcana to-arcana2 text-lg font-black text-white">
                  7
                </span>
                <div>
                  <p className="text-xs uppercase tracking-wider text-mist">Level</p>
                  <p className="text-sm font-semibold text-white">Penjelajah Muda</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-harta/40 bg-harta/10 px-2.5 py-1 text-xs font-semibold text-harta">
                <Flame className="h-3.5 w-3.5" /> 12
              </span>
            </div>

            <div className="mt-6 space-y-3">
              {DIMENSIONS.map((dimension, index) => (
                <div key={dimension} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold" style={{ color: DIMENSION_HEX[dimension] }}>
                      {DIMENSION_LABEL[dimension]}
                    </span>
                    <span className="text-mist">{SAMPLE_VALUES[index]}/100</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-void2">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${SAMPLE_VALUES[index]}%`,
                        backgroundColor: DIMENSION_HEX[dimension],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-line bg-void2/60 p-4">
              <p className="text-xs font-semibold text-aurum">Misi hari ini</p>
              <p className="mt-1 text-sm font-medium text-white">Jalan cepat 20 menit</p>
              <p className="mt-0.5 text-xs text-mist">Hadiah +50 XP · menaikkan RAGA</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Lima dimensi ─────────────────────────────────────── */}
      <section id="dimensi" className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <h2 className="text-2xl font-bold text-white sm:text-3xl">Lima dimensi kehidupan</h2>
        <p className="mt-2 max-w-2xl text-mist">
          Hidup yang baik itu seimbang. Arutha mengukur dan menumbuhkan lima aspek penting dalam
          hidupmu — semuanya dalam satu tampilan.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {DIMENSIONS.map((dimension, index) => (
            <div
              key={dimension}
              className="panel anim-rise p-5"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <span
                className="grid h-10 w-10 place-items-center rounded-xl text-sm font-black"
                style={{
                  backgroundColor: `${DIMENSION_HEX[dimension]}22`,
                  color: DIMENSION_HEX[dimension],
                }}
              >
                {DIMENSION_LABEL[dimension][0]}
              </span>
              <h3 className="mt-3 text-sm font-bold" style={{ color: DIMENSION_HEX[dimension] }}>
                {DIMENSION_LABEL[dimension]}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-mist">{DIMENSION_DESC[dimension]}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Fitur ────────────────────────────────────────────── */}
      <section id="fitur" className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <h2 className="text-2xl font-bold text-white sm:text-3xl">Semua yang kamu butuhkan</h2>
        <p className="mt-2 max-w-2xl text-mist">
          Bukan sekadar daftar tugas. Arutha menggabungkan kebiasaan, refleksi, dan pendamping AI
          dalam satu pengalaman yang menyenangkan.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="panel anim-rise p-5 transition hover:border-arcana/50"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-arcana/15 text-arcana">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-sm font-semibold text-white">{feature.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-mist">{feature.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Cara kerja ───────────────────────────────────────── */}
      <section id="cara" className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <h2 className="text-2xl font-bold text-white sm:text-3xl">Mulai dalam tiga langkah</h2>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="panel p-5">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-aurum/15 text-aurum">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-sm font-semibold text-white">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-mist">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <div className="panel panel-glow relative overflow-hidden p-8 text-center sm:p-12">
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-arcana/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-10 h-56 w-56 rounded-full bg-aurum/15 blur-3xl" />

          <div className="relative">
            <ShieldCheck className="mx-auto h-9 w-9 text-aurum" />
            <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
              Perjalananmu dimulai hari ini
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-mist">
              Buat karaktermu, kerjakan misi pertamamu, dan lihat dimensi kehidupanmu tumbuh.
            </p>
            <Link
              href={me ? "/dashboard" : "/register"}
              className="mt-7 inline-block rounded-xl bg-gradient-to-b from-aurum to-aurum2 px-7 py-3 text-sm font-semibold text-void shadow-[0_16px_40px_-18px_rgba(242,200,91,0.9)] transition hover:brightness-110"
            >
              {me ? "Buka Dashboard" : "Buat karakter gratis"}
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line/60 py-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-mist sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Arutha — dibuat untuk Traspac Competition 2027.</p>
          <p>Dibangun dengan Next.js, Go, dan AI multi-penyedia.</p>
        </div>
      </footer>
    </div>
  );
}
