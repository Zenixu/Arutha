"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DIMENSION_HEX } from "@/components/profile/dimension-radar";
import { api, ApiError } from "@/lib/api-client";
import { gayaArketipe } from "@/lib/archetype-style";
import {
  DIMENSION_LABEL,
  DIMENSIONS,
  type Dimension,
  type OnboardingAnswer,
  type OnboardingQuestion,
  type OnboardingResult,
  type Zodiac,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { LogoArutha } from "../logo-arutha";
import { LayarMenungguAI } from "./onboarding-waiting";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Memuat } from "../ui/memuat";

/**
 * Alur perkenalan: tentang dirimu → 10 pertanyaan → **tawaran lanjutan** →
 * (5 soal lanjutan) → analisis AI → hasil.
 *
 * Langkah pertama mengumpulkan nama dan tanggal lahir sekaligus (satu panel).
 * Bila keduanya sudah diketahui — misalnya baru mendaftar lewat email di mana
 * nama dan tanggal lahir sudah diisi — langkah itu dilewati dan pengguna
 * langsung dibawa ke pertanyaan.
 *
 * Lima soal terakhir tidak baku: dibuat AI dari jawaban pengguna, sehingga
 * pertanyaannya benar-benar menyambung dari apa yang barusan ia tulis. Server
 * selalu mengirim lima (memakai daftar cadangan bila AI tidak tersedia), jadi
 * jumlah soal yang dijanjikan di bilah kemajuan tidak pernah meleset.
 *
 * **Lima soal itu opsional.** Setelah sepuluh soal baku habis, pengguna
 * ditawari dulu lewat satu panel: lanjut ke soal lanjutan supaya hasilnya lebih
 * detail, atau sudahi di sepuluh soal dan langsung dihitung. Pilihannya
 * disimpan di langkah `tawaran` — bukan dengan langsung memuat soal lanjutan —
 * supaya pengguna tidak pernah terjebak mengerjakan soal yang tidak ia minta.
 *
 * Alur ini sengaja tidak memakai kerangka aplikasi (tanpa bilah navigasi)
 * supaya terasa seperti pembukaan sebuah permainan.
 */

type Langkah = "diri" | "tanya" | "tawaran" | "analisis" | "hasil";

/** 10 soal baku dari server, lalu 5 soal lanjutan yang dibuat AI. */
const SOAL_BAKU = 10;
const SOAL_LANJUTAN = 5;

const TRANSISI = { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const };
const MASUK = { opacity: 0, y: 16 };

/** Soal lanjutan selalu ber-id `f1`–`f5`. */
function soalLanjutan(id: string) {
  return /^f\d+$/.test(id);
}

/** Batas tanggal lahir pada pemilih tanggal: hari ini. */
function hariIni() {
  return new Date().toISOString().slice(0, 10);
}

export function OnboardingFlow({
  namaAwal = "",
  lahirAwal = "",
}: {
  namaAwal?: string;
  lahirAwal?: string;
}) {
  const router = useRouter();

  /** Nama + tanggal lahir sudah lengkap → langsung ke pertanyaan. */
  const langsungTanya = namaAwal.trim().length >= 2 && Boolean(lahirAwal);

  const [langkah, setLangkah] = useState<Langkah>(langsungTanya ? "tanya" : "diri");
  const [nama, setNama] = useState(namaAwal);
  const [lahir, setLahir] = useState(lahirAwal);
  const [zodiac, setZodiac] = useState<Zodiac | null>(null);
  const [pertanyaan, setPertanyaan] = useState<OnboardingQuestion[]>([]);
  const [jawaban, setJawaban] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [teksBebas, setTeksBebas] = useState("");
  const [hasil, setHasil] = useState<OnboardingResult | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  /** 5 soal lanjutan sudah dimuat — jangan diminta dua kali. */
  const [lanjutan, setLanjutan] = useState(false);
  /** Sedang meminta 5 soal lanjutan dari AI. */
  const [menyusun, setMenyusun] = useState(false);

  const total = pertanyaan.length || SOAL_BAKU;
  const soal = pertanyaan[index];

  const kemajuan = useMemo(() => {
    switch (langkah) {
      case "diri":
        return 0.08;
      case "tanya": {
        // Sepuluh soal baku menempati 60% bilah, lima soal lanjutan 25%.
        // Pembagian tetap begini membuat bilah TIDAK PERNAH mundur ketika soal
        // lanjutan masuk dan jumlah soal berubah dari 10 menjadi 15.
        const baku = Math.min(index, SOAL_BAKU) / SOAL_BAKU;
        const sisa = Math.max(0, index - SOAL_BAKU) / SOAL_LANJUTAN;
        return 0.15 + baku * 0.6 + sisa * 0.25;
      }
      // Tawaran berdiri tepat di ujung sepuluh soal baku — bilahnya tidak
      // bergerak dari angka yang sudah dicapai soal kesepuluh.
      case "tawaran":
        return 0.75;
      case "analisis":
        return 0.92;
      default:
        return 1;
    }
  }, [langkah, index]);

  const keterangan = useMemo(() => {
    switch (langkah) {
      case "diri":
        return "Langkah 1 dari 2 · Tentang dirimu";
      case "tanya":
        return menyusun
          ? "The Arbiter sedang menyusun soal lanjutan"
          : `Langkah 2 dari 2 · Pertanyaan ${index + 1} dari ${total}`;
      case "tawaran":
        return "Langkah 2 dari 2 · 10 pertanyaan selesai";
      case "analisis":
        return "The Arbiter sedang menganalisis";
      default:
        return "Perkenalan selesai";
    }
  }, [langkah, index, total, menyusun]);

  /** Ambil 10 pertanyaan + rasi bintang dari server. */
  const muatPertanyaan = useCallback(async (tanggal: string) => {
    setSibuk(true);
    setGalat(null);
    try {
      const data = await api.onboardingQuestions(tanggal);
      setZodiac(data.zodiac);
      setPertanyaan(data.questions ?? []);
      setJawaban({});
      setIndex(0);
      setTeksBebas("");
      setLangkah("tanya");
    } catch (error) {
      setGalat(error instanceof ApiError ? error.message : "Gagal memuat pertanyaan. Coba lagi ya.");
    } finally {
      setSibuk(false);
    }
  }, []);

  // Pengguna yang datanya sudah lengkap langsung memuat pertanyaan saat dibuka.
  // Pemuatan ditunda satu putaran supaya efek ini tidak mengubah state langsung
  // di dalam badan efek (menghindari render berantai).
  useEffect(() => {
    if (!langsungTanya) return;
    const timer = window.setTimeout(() => void muatPertanyaan(lahirAwal), 0);
    return () => window.clearTimeout(timer);
  }, [langsungTanya, lahirAwal, muatPertanyaan]);

  // Setiap kali berpindah pertanyaan (atau berpindah langkah), pandangan
  // dikembalikan ke atas supaya pertanyaan dan tombol jawabannya selalu
  // terlihat utuh — termasuk di jendela yang pendek.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [index, langkah]);

  /** Validasi nama + tanggal lahir, lalu buka pertanyaan. */
  function lanjutDiri() {
    const bersih = nama.trim();
    if (bersih.length < 2) {
      setGalat("Nama minimal 2 huruf, ya.");
      return;
    }
    if (bersih.length > 60) {
      setGalat("Nama maksimal 60 huruf.");
      return;
    }
    if (!lahir) {
      setGalat("Tanggal lahir wajib diisi supaya rasi bintangmu bisa dibaca.");
      return;
    }
    setGalat(null);
    setNama(bersih);
    void muatPertanyaan(lahir);
  }

  function pindah(ke: number) {
    setIndex(ke);
    setTeksBebas("");
    setGalat(null);
  }

  /** Jawaban yang sudah terisi, dalam bentuk yang diminta server. */
  function daftarJawaban(semua: Record<string, string>): OnboardingAnswer[] {
    return Object.entries(semua)
      .filter(([, answer]) => answer.length > 0)
      .map(([question_id, answer]) => ({ question_id, answer }));
  }

  /**
   * Minta 5 soal lanjutan dari AI, lalu sambungkan ke daftar soal.
   *
   * Mengembalikan `true` bila soal lanjutan berhasil ditambahkan. Kegagalannya
   * sengaja TIDAK ditampilkan sebagai galat: perkenalan diteruskan ke analisis
   * memakai 10 jawaban yang sudah ada, jadi tidak ada jawaban yang hilang dan
   * pengguna tidak pernah terjebak di layar ini.
   *
   * Hanya dipanggil setelah pengguna memilih "lanjut" di panel tawaran.
   */
  async function muatLanjutan(semua: Record<string, string>) {
    setMenyusun(true);
    try {
      const data = await api.onboardingFollowUp({
        name: nama,
        birth_date: lahir,
        answers: daftarJawaban(semua),
      });
      const lima = data.questions ?? [];
      if (lima.length === 0) return false;
      setPertanyaan((lama) => [...lama, ...lima]);
      setLanjutan(true);
      return true;
    } catch {
      return false;
    } finally {
      setMenyusun(false);
    }
  }

  async function jawab(nilai: string) {
    if (!soal) return;
    const baru = { ...jawaban, [soal.id]: nilai.trim() };
    setJawaban(baru);
    setTeksBebas("");

    if (index + 1 < pertanyaan.length) {
      setIndex(index + 1);
      return;
    }

    // Soal baku sudah habis dan soal lanjutan belum dimuat → TAWARKAN dulu.
    // Soal lanjutan bersifat pilihan: pengguna boleh berhenti di sepuluh soal
    // baku dan langsung dihitung.
    if (!lanjutan) {
      setLangkah("tawaran");
      return;
    }

    void selesaikan(baru);
  }

  /**
   * Pengguna memilih melanjutkan ke 5 soal lanjutan.
   *
   * Layar langsung dipindah ke langkah pertanyaan supaya panel "Menyusun 5 soal
   * lanjutan…" yang sudah ada terpakai apa adanya. Bila penyusunannya gagal,
   * perkenalan tetap diteruskan memakai sepuluh jawaban yang sudah ada — tidak
   * ada jawaban yang hilang dan tidak ada jalan buntu.
   */
  async function lanjutkanLanjutan() {
    setLangkah("tanya");
    const berhasil = await muatLanjutan(jawaban);
    if (berhasil) {
      setIndex(SOAL_BAKU);
      return;
    }
    void selesaikan(jawaban);
  }

  async function selesaikan(semua: Record<string, string>) {
    setLangkah("analisis");
    setGalat(null);
    try {
      const data = await api.analyzeOnboarding({
        name: nama,
        birth_date: lahir,
        answers: daftarJawaban(semua),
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
    <main className="min-h-dvh">
      <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 py-6 sm:px-6">
        <header className="flex items-center gap-3">
          <LogoArutha className="h-11" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">Perkenalan Arutha</p>
            <p className="truncate text-xs text-mist">{keterangan}</p>
          </div>
        </header>

        <div
          className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-surface2"
          role="progressbar"
          aria-valuenow={Math.round(kemajuan * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <motion.div
            className="h-full rounded-full bg-arcana"
            animate={{ width: `${kemajuan * 100}%` }}
            transition={TRANSISI}
          />
        </div>

        <div className="flex flex-1 items-center py-4">
          {/* Tiap langkah cukup diberi key: React melepas langkah lama lalu
              menganimasikan yang baru masuk. Tanpa AnimatePresence, langkah
              lama tidak pernah tertinggal di layar. */}
          <div className="w-full">
            {/* ── Langkah 1: nama + tanggal lahir (satu panel) ───────────── */}
            {langkah === "diri" ? (
              <motion.section
                key="diri"
                initial={MASUK}
                animate={{ opacity: 1, y: 0 }}
                transition={TRANSISI}
                className="panel w-full p-6 sm:p-8"
              >
                <h1 className="text-2xl font-bold text-white">Kenalan dulu, yuk</h1>
                <p className="mt-2 text-sm text-mist">
                  Nama dipakai The Arbiter untuk menyapamu. Dari tanggal lahir, Arutha membaca
                  rasi bintangmu dan menyesuaikan pertanyaan serta buff XP-mu.
                </p>

                <div className="mt-6 space-y-4">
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
                        lanjutDiri();
                      }
                    }}
                  />
                  <Input
                    type="date"
                    label="Tanggal lahir"
                    value={lahir}
                    max={hariIni()}
                    onChange={(e) => setLahir(e.target.value)}
                  />
                </div>

                <PesanGalat pesan={galat} />
                <Button
                  size="lg"
                  className="mt-6 w-full"
                  loading={sibuk}
                  onClick={lanjutDiri}
                >
                  Lanjut ke pertanyaan
                </Button>
              </motion.section>
            ) : null}

            {/* ── Langkah 2: 10 pertanyaan ────────────────────────────────── */}
            {langkah === "tanya" ? (
              <motion.section
                key="tanya"
                initial={MASUK}
                animate={{ opacity: 1, y: 0 }}
                transition={TRANSISI}
                className="w-full"
              >
                {menyusun ? (
                  <motion.div
                    key="menyusun-lanjutan"
                    initial={MASUK}
                    animate={{ opacity: 1, y: 0 }}
                    transition={TRANSISI}
                    className="panel w-full p-6 text-center sm:p-8"
                    aria-live="polite"
                  >
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-arcana">
                      <Sparkles className="h-6 w-6 text-white" aria-hidden />
                    </span>
                    <p className="mt-3 text-base font-semibold text-white">
                      Menyusun 5 soal lanjutan…
                    </p>
                    <p className="mx-auto mt-1 max-w-sm text-sm text-mist">
                      The Arbiter membaca jawabanmu dulu, supaya soal lanjutannya menyambung
                      dengan ceritamu — bukan pertanyaan umum.
                    </p>
                  </motion.div>
                ) : pertanyaan.length === 0 ? (
                  <Memuat label="Menyiapkan pertanyaan…" />
                ) : (
                  <motion.div
                    key={soal?.id ?? "kosong"}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={TRANSISI}
                    className="panel w-full p-5 sm:p-7"
                  >
                    {soal ? (
                      <>
                        {soalLanjutan(soal.id) ? (
                          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-arcana/40 bg-arcana/10 px-3 py-1 text-xs font-medium text-arcana">
                            <Sparkles className="h-3 w-3" aria-hidden />
                            Soal lanjutan · dibuat dari jawabanmu
                          </p>
                        ) : zodiac ? (
                          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface2/70 px-3 py-1 text-xs text-mist">
                            <span aria-hidden>{zodiac.icon}</span> {zodiac.name} ·{" "}
                            {zodiac.element}
                          </p>
                        ) : null}

                        <h2 className="text-xl font-bold text-white sm:text-2xl">{soal.text}</h2>
                        {soal.hint ? (
                          <p className="mt-2 text-sm text-mist">{soal.hint}</p>
                        ) : null}

                        <div className="mt-4 space-y-2">
                          {soal.options.map((opsi, i) => {
                            const terpilih = jawaban[soal.id] === opsi.value;
                            return (
                              <button
                                key={`${opsi.value}-${i}`}
                                type="button"
                                onClick={() => jawab(opsi.value)}
                                className={cn(
                                  "flex w-full items-center gap-3 rounded-xl border px-4 py-2 text-left text-sm transition",
                                  terpilih
                                    ? "border-arcana bg-arcana/10 text-white"
                                    : "border-line bg-surface2/60 text-mist hover:border-arcana/60 hover:bg-surface2 hover:text-white",
                                )}
                              >
                                <span
                                  className={cn(
                                    "grid h-6 w-6 shrink-0 place-items-center rounded-lg border text-xs font-bold",
                                    terpilih
                                      ? "border-arcana bg-arcana text-white"
                                      : "border-line bg-surface2 text-mist",
                                  )}
                                  aria-hidden
                                >
                                  {i + 1}
                                </span>
                                <span>{opsi.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {soal.bebas ? (
                          <div className="mt-3 border-t border-line pt-3">
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mist">
                                <span
                                  className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-line bg-surface2 text-xs"
                                  aria-hidden
                                >
                                  ✎
                                </span>
                                Atau jawabanmu sendiri
                              </p>
                              {soal.optional ? (
                                <button
                                  type="button"
                                  onClick={() => jawab("")}
                                  className="text-[11px] font-medium text-mist underline decoration-dotted underline-offset-4 transition hover:text-white"
                                >
                                  Lewati pertanyaan ini
                                </button>
                              ) : null}
                            </div>

                            <div className="mt-2 flex items-end gap-2">
                              <div className="min-w-0 flex-1">
                                <Input
                                  label="Tulis dengan kata-katamu sendiri"
                                  value={teksBebas}
                                  maxLength={200}
                                  placeholder="mis. aku lebih suka menyendiri sambil membaca"
                                  onChange={(e) => setTeksBebas(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && teksBebas.trim().length >= 2) {
                                      e.preventDefault();
                                      jawab(teksBebas);
                                    }
                                  }}
                                />
                              </div>
                              <Button
                                className="shrink-0"
                                disabled={teksBebas.trim().length < 2}
                                onClick={() => jawab(teksBebas)}
                              >
                                Pakai
                              </Button>
                            </div>
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <p className="text-sm text-mist">Pertanyaan tidak tersedia.</p>
                    )}
                  </motion.div>
                )}

                <PesanGalat pesan={galat} />

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                  {index > 0 ? (
                    <Button variant="ghost" onClick={() => pindah(index - 1)}>
                      ← Pertanyaan sebelumnya
                    </Button>
                  ) : null}

                  {/* Soal lanjutan boleh dihentikan kapan saja — pengguna tidak
                      pernah terkunci mengerjakan soal yang tidak ia minta. */}
                  {soal && soalLanjutan(soal.id) ? (
                    <button
                      type="button"
                      onClick={() => void selesaikan(jawaban)}
                      className="text-[11px] font-medium text-mist underline decoration-dotted underline-offset-4 transition hover:text-white"
                    >
                      Cukup, langsung lihat hasilnya
                    </button>
                  ) : null}
                </div>
              </motion.section>
            ) : null}

            {/* ── Tawaran: lanjut ke 5 soal lanjutan, atau sudahi ────────── */}
            {langkah === "tawaran" ? (
              <motion.section
                key="tawaran"
                initial={MASUK}
                animate={{ opacity: 1, y: 0 }}
                transition={TRANSISI}
                className="panel w-full p-6 sm:p-8"
              >
                <p className="inline-flex items-center gap-2 rounded-full border border-arcana/40 bg-arcana/10 px-3 py-1 text-xs font-medium text-arcana">
                  <Sparkles className="h-3 w-3" aria-hidden />
                  10 pertanyaan selesai
                </p>

                <h1 className="mt-4 text-2xl font-bold text-white">Mau ditelusuri lebih jauh?</h1>
                <p className="mt-2 text-sm leading-relaxed text-mist">
                  Sepuluh jawabanmu sudah cukup untuk membaca kecenderunganmu. Kalau mau, The
                  Arbiter bisa menyusun{" "}
                  <b className="font-semibold text-white">5 soal lanjutan</b> yang dibuat dari
                  jawabanmu sendiri, supaya hasilnya lebih detail. Atau langsung saja — hasilnya
                  dihitung dari sepuluh jawaban ini.
                </p>

                <div className="mt-6 space-y-2">
                  <Button size="lg" className="w-full" onClick={() => void lanjutkanLanjutan()}>
                    Lanjut ke 5 soal lanjutan
                  </Button>
                  <Button
                    size="lg"
                    variant="ghost"
                    className="w-full"
                    onClick={() => void selesaikan(jawaban)}
                  >
                    Cukup, langsung lihat hasilnya
                  </Button>
                </div>

                <p className="mt-4 text-center text-[11px] text-mist">
                  Lima soal lanjutan bersifat pilihan — sepuluh jawaban sudah cukup untuk memulai.
                </p>
              </motion.section>
            ) : null}

            {/* ── Analisis AI ────────────────────────────────────────────── */}
            {langkah === "analisis" ? (
              <motion.div
                key="analisis"
                initial={MASUK}
                animate={{ opacity: 1, y: 0 }}
                transition={TRANSISI}
                className="w-full"
              >
                <LayarMenungguAI galat={galat} onCoba={() => void selesaikan(jawaban)} />
              </motion.div>
            ) : null}

            {/* ── Hasil ──────────────────────────────────────────────────── */}
            {langkah === "hasil" && hasil ? (
              <motion.section
                key="hasil"
                initial={MASUK}
                animate={{ opacity: 1, y: 0 }}
                transition={TRANSISI}
                className="w-full space-y-5"
              >
                <div className="panel p-6 text-center">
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
                    <p className="mt-3 text-xs text-mist">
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
          </div>
        </div>
      </div>
    </main>
  );
}

/** Kotak pesan kesalahan yang ringkas. */
function PesanGalat({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return (
    <p role="alert" className="mt-4 rounded-xl border border-bahaya/40 bg-bahaya/10 px-3.5 py-2.5 text-sm text-bahaya">
      {pesan}
    </p>
  );
}
