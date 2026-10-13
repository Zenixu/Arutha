"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DIMENSION_HEX } from "@/components/dimension-radar";
import { api, ApiError } from "@/lib/api-client";
import { gayaArketipe } from "@/lib/archetype-style";
import {
  DIMENSION_LABEL,
  DIMENSIONS,
  type Dimension,
  type OnboardingQuestion,
  type OnboardingResult,
  type Zodiac,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

/**
 * Alur perkenalan: nama → tanggal lahir → 10 pertanyaan → hasil.
 *
 * Tiga langkah pertama mengumpulkan bahan; langkah terakhir menampilkan rasi
 * bintang, arketipe, dan lima dimensi awal yang ditentukan AI di server.
 * Alur ini sengaja tidak memakai kerangka aplikasi (tanpa bilah navigasi)
 * supaya terasa seperti pembukaan sebuah permainan.
 */

type Langkah = "nama" | "lahir" | "tanya" | "analisis" | "hasil";

const TRANSISI = { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const };
const MASUK = { opacity: 0, y: 16 };
const KELUAR = { opacity: 0, y: -16 };

/** Batas tanggal lahir pada pemilih tanggal: hari ini (umur minimal 0). */
function hariIni() {
  return new Date().toISOString().slice(0, 10);
}

export function OnboardingFlow({ namaAwal = "" }: { namaAwal?: string }) {
  const router = useRouter();

  const [langkah, setLangkah] = useState<Langkah>("nama");
  const [nama, setNama] = useState(namaAwal);
  const [lahir, setLahir] = useState("");
  const [zodiac, setZodiac] = useState<Zodiac | null>(null);
  const [pertanyaan, setPertanyaan] = useState<OnboardingQuestion[]>([]);
  const [jawaban, setJawaban] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [teksBebas, setTeksBebas] = useState("");
  const [hasil, setHasil] = useState<OnboardingResult | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  const total = pertanyaan.length || 10;
  const soal = pertanyaan[index];

  const kemajuan = useMemo(() => {
    switch (langkah) {
      case "nama":
        return 0.06;
      case "lahir":
        return 0.12;
      case "tanya":
        return 0.15 + (index / total) * 0.7;
      case "analisis":
        return 0.92;
      default:
        return 1;
    }
  }, [langkah, index, total]);

  const keterangan = useMemo(() => {
    switch (langkah) {
      case "nama":
        return "Langkah 1 dari 3 · Nama panggilan";
      case "lahir":
        return "Langkah 2 dari 3 · Tanggal lahir";
      case "tanya":
        return `Langkah 3 dari 3 · Pertanyaan ${index + 1} dari ${total}`;
      case "analisis":
        return "AI sedang membaca jawabanmu";
      default:
        return "Perkenalan selesai";
    }
  }, [langkah, index, total]);

  function lanjutNama() {
    const bersih = nama.trim();
    if (bersih.length < 2) {
      setGalat("Nama minimal 2 huruf, ya.");
      return;
    }
    if (bersih.length > 60) {
      setGalat("Nama maksimal 60 huruf.");
      return;
    }
    setGalat(null);
    setNama(bersih);
    setLangkah("lahir");
  }

  async function lanjutLahir() {
    if (!lahir) {
      setGalat("Tanggal lahir wajib diisi supaya rasi bintangmu bisa dibaca.");
      return;
    }
    setGalat(null);
    setSibuk(true);
    try {
      const data = await api.onboardingQuestions(lahir);
      setZodiac(data.zodiac);
      setPertanyaan(data.questions ?? []);
      setJawaban({});
      setIndex(0);
      setTeksBebas("");
      setLangkah("tanya");
    } catch (error) {
      setGalat(
        error instanceof ApiError ? error.message : "Gagal memuat pertanyaan. Coba lagi ya.",
      );
    } finally {
      setSibuk(false);
    }
  }

  function pindah(ke: number) {
    setIndex(ke);
    setTeksBebas("");
    setGalat(null);
  }

  function jawab(nilai: string) {
    if (!soal) return;
    const baru = { ...jawaban, [soal.id]: nilai.trim() };
    setJawaban(baru);
    setTeksBebas("");

    if (index + 1 < pertanyaan.length) {
      setIndex(index + 1);
    } else {
      void selesaikan(baru);
    }
  }

  async function selesaikan(semua: Record<string, string>) {
    setLangkah("analisis");
    setGalat(null);
    try {
      const data = await api.analyzeOnboarding({
        name: nama,
        birth_date: lahir,
        answers: Object.entries(semua).map(([question_id, answer]) => ({ question_id, answer })),
      });
      setHasil(data);
      setLangkah("hasil");
    } catch (error) {
      setGalat(
        error instanceof ApiError
          ? error.message
          : "Analisis gagal diselesaikan. Periksa koneksimu lalu coba lagi.",
      );
    }
  }

  return (
    <main className="aurora min-h-dvh">
      <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 py-8 sm:px-6">
        <header className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aurum to-aurum2 text-lg font-black text-void">
            A
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">Perkenalan Arutha</p>
            <p className="truncate text-xs text-mist">{keterangan}</p>
          </div>
        </header>

        <div
          className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-surface2"
          role="progressbar"
          aria-valuenow={Math.round(kemajuan * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-arcana to-aurum"
            animate={{ width: `${kemajuan * 100}%` }}
            transition={TRANSISI}
          />
        </div>

        <div className="flex flex-1 items-center py-8">
          <AnimatePresence mode="wait">
            {langkah === "nama" ? (
              <motion.section
                key="nama"
                initial={MASUK}
                animate={{ opacity: 1, y: 0 }}
                exit={KELUAR}
                transition={TRANSISI}
                className="panel w-full p-6 sm:p-8"
              >
                <h1 className="text-2xl font-bold text-white">
                  Siapa nama yang ingin kamu pakai?
                </h1>
                <p className="mt-2 text-sm text-mist">
                  Nama ini yang dipakai The Arbiter untuk menyapamu di sepanjang perjalanan.
                </p>
                <div className="mt-6">
                  <Input
                    label="Nama panggilan"
                    value={nama}
                    maxLength={60}
                    autoFocus
                    placeholder="mis. Rangga"
                    onChange={(e) => setNama(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        lanjutNama();
                      }
                    }}
                  />
                </div>
                <PesanGalat pesan={galat} />
                <Button size="lg" className="mt-6 w-full" onClick={lanjutNama}>
                  Lanjut
                </Button>
              </motion.section>
            ) : null}

            {langkah === "lahir" ? (
              <motion.section
                key="lahir"
                initial={MASUK}
                animate={{ opacity: 1, y: 0 }}
                exit={KELUAR}
                transition={TRANSISI}
                className="panel w-full p-6 sm:p-8"
              >
                <h1 className="text-2xl font-bold text-white">Kapan kamu lahir?</h1>
                <p className="mt-2 text-sm text-mist">
                  Dari tanggal lahir, Arutha membaca rasi bintangmu dan menyesuaikan
                  pertanyaan serta buff XP-mu.
                </p>
                <div className="mt-6">
                  <Input
                    type="date"
                    label="Tanggal lahir"
                    value={lahir}
                    max={hariIni()}
                    onChange={(e) => setLahir(e.target.value)}
                  />
                </div>
                <PesanGalat pesan={galat} />
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Button
                    variant="outline"
                    size="lg"
                    className="sm:w-40"
                    onClick={() => {
                      setGalat(null);
                      setLangkah("nama");
                    }}
                  >
                    Kembali
                  </Button>
                  <Button
                    size="lg"
                    className="flex-1"
                    loading={sibuk}
                    onClick={() => void lanjutLahir()}
                  >
                    Lanjut ke pertanyaan
                  </Button>
                </div>
              </motion.section>
            ) : null}

            {langkah === "tanya" ? (
              <motion.section
                key="tanya"
                initial={MASUK}
                animate={{ opacity: 1, y: 0 }}
                exit={KELUAR}
                transition={TRANSISI}
                className="w-full"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={soal?.id ?? "kosong"}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={TRANSISI}
                    className="panel w-full p-6 sm:p-8"
                  >
                    {soal ? (
                      <>
                        {zodiac ? (
                          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface2/70 px-3 py-1 text-xs text-mist">
                            <span aria-hidden>{zodiac.icon}</span> {zodiac.name} ·{" "}
                            {zodiac.element}
                          </p>
                        ) : null}

                        <h2 className="text-xl font-bold text-white sm:text-2xl">{soal.text}</h2>
                        {soal.hint ? (
                          <p className="mt-2 text-sm text-mist">{soal.hint}</p>
                        ) : null}

                        <div className="mt-6 space-y-3">
                          {soal.options.map((opsi) => {
                            const terpilih = jawaban[soal.id] === opsi.value;
                            return (
                              <button
                                key={opsi.value}
                                type="button"
                                onClick={() => jawab(opsi.value)}
                                className={cn(
                                  "w-full rounded-xl border px-4 py-3 text-left text-sm transition",
                                  terpilih
                                    ? "border-aurum bg-aurum/10 text-white"
                                    : "border-line bg-surface2/60 text-mist hover:border-arcana/60 hover:bg-surface2 hover:text-white",
                                )}
                              >
                                {opsi.label}
                              </button>
                            );
                          })}
                        </div>

                        {soal.bebas ? (
                          <div className="mt-5 space-y-3 border-t border-line pt-5">
                            <Input
                              label="Atau tulis dengan kata-katamu sendiri"
                              value={teksBebas}
                              maxLength={200}
                              placeholder="mis. ingin lebih konsisten berolahraga"
                              onChange={(e) => setTeksBebas(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && teksBebas.trim().length >= 2) {
                                  e.preventDefault();
                                  jawab(teksBebas);
                                }
                              }}
                            />
                            <div className="flex flex-col gap-2 sm:flex-row">
                              <Button
                                variant="outline"
                                className="flex-1"
                                disabled={teksBebas.trim().length < 2}
                                onClick={() => jawab(teksBebas)}
                              >
                                Pakai jawaban ini
                              </Button>
                              <Button
                                variant="ghost"
                                className="flex-1"
                                onClick={() => jawab("")}
                              >
                                Lewati
                              </Button>
                            </div>
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <p className="text-sm text-mist">Pertanyaan tidak tersedia.</p>
                    )}
                  </motion.div>
                </AnimatePresence>

                <PesanGalat pesan={galat} />

                {index > 0 ? (
                  <Button
                    variant="ghost"
                    className="mt-4"
                    onClick={() => pindah(index - 1)}
                  >
                    ← Pertanyaan sebelumnya
                  </Button>
                ) : null}
              </motion.section>
            ) : null}

            {langkah === "analisis" ? (
              <motion.section
                key="analisis"
                initial={MASUK}
                animate={{ opacity: 1, y: 0 }}
                exit={KELUAR}
                transition={TRANSISI}
                className="flex w-full flex-col items-center gap-5 text-center"
              >
                {galat ? (
                  <>
                    <p className="text-sm text-raga">{galat}</p>
                    <Button size="lg" onClick={() => void selesaikan(jawaban)}>
                      Coba lagi
                    </Button>
                  </>
                ) : (
                  <>
                    <motion.span
                      className="grid h-20 w-20 place-items-center rounded-3xl border border-arcana/40 bg-surface2/70 text-3xl text-aurum"
                      animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.05, 1] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                      aria-hidden
                    >
                      ✦
                    </motion.span>
                    <h1 className="text-xl font-bold text-white sm:text-2xl">
                      The Arbiter sedang membaca jawabanmu…
                    </h1>
                    <p className="max-w-sm text-sm text-mist">
                      Ia menimbang sifat, dimensi hidup, dan rasi bintangmu untuk menentukan
                      arketipe dan titik awal perjalananmu.
                    </p>
                    <span className="flex gap-1.5" aria-hidden>
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          className="h-1.5 w-1.5 rounded-full bg-aurum"
                          animate={{ opacity: [0.25, 1, 0.25], y: [0, -4, 0] }}
                          transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                        />
                      ))}
                    </span>
                  </>
                )}
              </motion.section>
            ) : null}

            {langkah === "hasil" && hasil ? (
              <motion.section
                key="hasil"
                initial={MASUK}
                animate={{ opacity: 1, y: 0 }}
                transition={TRANSISI}
                className="w-full space-y-5"
              >
                <div className="panel panel-glow p-6 text-center">
                  <p className="text-xs uppercase tracking-wider text-mist">Rasi bintangmu</p>
                  <p className="mt-2 text-5xl leading-none" aria-hidden>
                    {hasil.zodiac.icon}
                  </p>
                  <h1 className="mt-3 text-2xl font-black text-white">{hasil.zodiac.name}</h1>
                  <p className="mt-1 text-xs text-mist">
                    Unsur {hasil.zodiac.element} · Buff {hasil.zodiac.buff} (+
                    {Math.round(hasil.zodiac.xpBoost * 100)}% XP pada dimensi{" "}
                    {DIMENSION_LABEL[hasil.zodiac.dimension]})
                  </p>
                  <p className="mx-auto mt-4 max-w-md text-sm text-mist">
                    {hasil.zodiac.description}
                  </p>
                </div>

                <div
                  className={cn(
                    "panel border p-6 text-center",
                    gayaArketipe(hasil.archetype).garis,
                    gayaArketipe(hasil.archetype).latar,
                  )}
                >
                  <p className="text-xs uppercase tracking-wider text-mist">Arketipemu</p>
                  <h2 className={cn("mt-1 text-2xl font-black", gayaArketipe(hasil.archetype).teks)}>
                    {hasil.archetype.title}
                  </h2>
                  <p className="mt-3 text-sm text-mist">{hasil.archetype.desc}</p>
                </div>

                <div className="panel p-6">
                  <p className="text-xs uppercase tracking-wider text-mist">
                    Lima dimensi awalmu
                  </p>
                  <ul className="mt-4 space-y-3.5">
                    {DIMENSIONS.map((dimensi: Dimension) => (
                      <li key={dimensi}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-white">
                            {DIMENSION_LABEL[dimensi]}
                          </span>
                          <span className="tabular-nums text-mist">
                            {hasil.character[dimensi]}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface2">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: DIMENSION_HEX[dimensi] }}
                            initial={{ width: 0 }}
                            animate={{ width: `${hasil.character[dimensi]}%` }}
                            transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="panel p-6">
                  <p className="text-xs uppercase tracking-wider text-mist">
                    Pesan The Arbiter
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-white">{hasil.summary}</p>
                  {hasil.fallback ? (
                    <p className="mt-3 text-xs text-mist/70">
                      Dibaca dengan perhitungan bawaan karena seluruh penyedia AI sedang sibuk.
                    </p>
                  ) : null}
                </div>

                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => {
                    router.replace("/dashboard");
                    router.refresh();
                  }}
                >
                  Mulai perjalanan
                </Button>
              </motion.section>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}

/** Kotak pesan kesalahan yang ringkas. */
function PesanGalat({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return (
    <p role="alert" className="mt-4 rounded-xl border border-raga/40 bg-raga/10 px-3.5 py-2.5 text-sm text-raga">
      {pesan}
    </p>
  );
}
