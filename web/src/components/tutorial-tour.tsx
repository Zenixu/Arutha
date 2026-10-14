"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Compass, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { meKey, useMe } from "@/hooks/use-me";
import { api } from "@/lib/api-client";
import type { Me } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

/**
 * Tutorial dasar Arutha.
 *
 * Muncul sekali saja di akun (kolom `tutorial_at` di server): pengguna baru
 * diberi pilihan **Ikuti** atau **Lewati**. Saat diikuti, layar diredupkan,
 * hanya satu bagian yang disorot dengan cahaya, dan bagian lain tidak bisa
 * diklik sama sekali — jadi pemula benar-benar mengikuti alurnya.
 *
 * Bahasanya sengaja dibuat sangat sederhana supaya orang yang belum pernah
 * memakai aplikasi seperti ini tetap paham.
 */

type Langkah = {
  /** Nilai `data-tour` elemen yang disorot. `null` = tanpa sorotan (tengah layar). */
  target: string | null;
  judul: string;
  teks: string;
};

const LANGKAH: Langkah[] = [
  {
    target: "ringkasan",
    judul: "Ringkasan harianmu",
    teks: "Tiga kotak ini menunjukkan misi yang sedang berjalan, hadiah yang menunggu diambil, dan misi yang sudah selesai hari ini.",
  },
  {
    target: "level",
    judul: "Naik level butuh XP",
    teks: "Setiap misi yang selesai memberi XP. Level 2 butuh 1.000 XP, lalu setiap level berikutnya bertambah 500 XP — supaya kemajuanmu terasa berarti.",
  },
  {
    target: "streak",
    judul: "Rentetan hari (streak)",
    teks: "Buka Arutha setiap hari lalu tekan tombol \u201cKlaim hari ini\u201d. Makin panjang rentetannya, makin besar bonus yang kamu dapat.",
  },
  {
    target: "dimensi",
    judul: "Lima dimensi hidupmu",
    teks: "JIWA, RAGA, HARTA, ILMU, dan KARMA. Saat mulai, nilainya paling tinggi 50 — sisanya kamu raih lewat misi nyata.",
  },
  {
    target: "misi",
    judul: "Kerjakan satu misi dulu",
    teks: "Pilih satu misi yang paling mudah, kerjakan di dunia nyata, lalu tekan “Kerjakan & kirim bukti” dan ceritakan apa yang kamu lakukan. The Arbiter menilai buktimu lalu memberi XP.",
  },
  {
    target: "nav",
    judul: "Semua menu ada di sini",
    teks: "Tombol ini membuka daftar halaman: Dasbor, Misi, Peringkat, Kodex, Pendamping, Karakter, dan Pengaturan. Menunya sengaja ditaruh di atas supaya layar bawah tetap lapang.",
  },
  {
    target: null,
    judul: "Selesai! Mulai dari satu misi kecil",
    teks: "Tidak perlu buru-buru — satu misi sehari sudah cukup membuat kemajuan. Kalau bingung, buka Pendamping dan tanya The Arbiter.",
  },
];

const JARAK_SOROT = 8;
/** Jarak balon percakapan dari bagian yang sedang disorot. */
const JARAK_BALON = 14;
/** Tebakan tinggi balon sebelum tinggi sebenarnya terukur. */
const TINGGI_BALON_AWAL = 190;

export function TutorialGate() {
  const me = useMe();
  const qc = useQueryClient();

  const [mode, setMode] = useState<"tutup" | "tanya" | "jalan">("tutup");
  const [tahap, setTahap] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [layar, setLayar] = useState({ w: 1280, h: 800 });
  const [tinggiBalon, setTinggiBalon] = useState(TINGGI_BALON_AWAL);
  const [sibuk, setSibuk] = useState(false);
  const sudahDitanya = useRef(false);
  const balonRef = useRef<HTMLDivElement | null>(null);

  const belumTutorial = me.data?.tutorial_done === false;

  // Tanya sekali saja saat dasbor pertama kali dibuka.
  useEffect(() => {
    if (belumTutorial && !sudahDitanya.current) {
      sudahDitanya.current = true;
      setMode("tanya");
    }
  }, [belumTutorial]);

  // Ukuran layar (untuk menaruh balon percakapan).
  useEffect(() => {
    const ukur = () => setLayar({ w: window.innerWidth, h: window.innerHeight });
    ukur();
    window.addEventListener("resize", ukur);
    return () => window.removeEventListener("resize", ukur);
  }, []);

  const langkah = mode === "jalan" ? LANGKAH[tahap] : null;

  // Ikuti posisi elemen yang sedang disorot (ikut bergerak saat halaman digeser).
  useEffect(() => {
    if (!langkah) return;
    if (!langkah.target) return;

    const cari = () =>
      document.querySelector<HTMLElement>(`[data-tour="${langkah.target}"]`);

    const ukur = () => {
      const el = cari();
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect((prev) =>
        prev &&
        prev.top === r.top &&
        prev.left === r.left &&
        prev.width === r.width &&
        prev.height === r.height
          ? prev
          : r,
      );
    };

    cari()?.scrollIntoView({ block: "center", behavior: "smooth" });
    const awal = window.setTimeout(ukur, 0);
    const detak = window.setInterval(ukur, 250);
    window.addEventListener("resize", ukur);
    window.addEventListener("scroll", ukur, true);

    return () => {
      window.clearTimeout(awal);
      window.clearInterval(detak);
      window.removeEventListener("resize", ukur);
      window.removeEventListener("scroll", ukur, true);
    };
  }, [langkah]);

  // Ukur tinggi balon yang sebenarnya (panjang teks tiap langkah berbeda) supaya
  // balon bisa diletakkan tanpa keluar dari layar.
  useEffect(() => {
    const el = balonRef.current;
    if (!el) return;
    const tinggi = el.offsetHeight;
    if (tinggi > 0) {
      setTinggiBalon((lama) => (Math.abs(lama - tinggi) > 1 ? tinggi : lama));
    }
  }, [tahap, mode, layar.w, layar.h]);

  const tandaiSelesai = useCallback(async () => {
    setMode("tutup");
    setRect(null);
    setTahap(0);
    qc.setQueryData<Me>(meKey, (lama) => (lama ? { ...lama, tutorial_done: true } : lama));
    try {
      await api.selesaikanTutorial();
    } catch {
      // Kalau gagal, tutorial akan ditawarkan lagi lain kali — tidak fatal.
    }
  }, [qc]);

  const lewati = useCallback(() => {
    if (sibuk) return;
    setSibuk(true);
    void tandaiSelesai().finally(() => setSibuk(false));
  }, [sibuk, tandaiSelesai]);

  const lanjut = useCallback(() => {
    if (tahap >= LANGKAH.length - 1) {
      lewati();
      return;
    }
    setTahap((n) => n + 1);
  }, [tahap, lewati]);

  const mulai = useCallback(() => {
    setTahap(0);
    setMode("jalan");
  }, []);

  // ---- Balon percakapan ----
  // Balon ditaruh di sisi yang benar-benar punya ruang (bawah → atas → kanan →
  // kiri), lalu dijepit agar tidak pernah keluar layar. Sebelumnya balon bisa
  // tergeser ke luar layar ketika bagian yang disorot menyentuh tepi atas.
  const LEBAR_BALON = Math.min(340, Math.max(240, layar.w - 24));
  const lubang = useMemo(
    () =>
      langkah?.target && rect
        ? {
            atas: Math.max(0, rect.top - JARAK_SOROT),
            kiri: Math.max(0, rect.left - JARAK_SOROT),
            kanan: Math.min(layar.w, rect.right + JARAK_SOROT),
            bawah: Math.min(layar.h, rect.bottom + JARAK_SOROT),
          }
        : null,
    [langkah, rect, layar.w, layar.h],
  );

  const penempatan = useMemo(() => {
    const jepitX = (x: number) =>
      Math.min(Math.max(12, x), Math.max(12, layar.w - LEBAR_BALON - 12));
    const jepitY = (y: number) =>
      Math.min(Math.max(12, y), Math.max(12, layar.h - tinggiBalon - 12));

    if (!lubang) {
      return {
        arah: "tengah" as const,
        gaya: {
          left: jepitX((layar.w - LEBAR_BALON) / 2),
          top: jepitY((layar.h - tinggiBalon) / 2),
          width: LEBAR_BALON,
        },
      };
    }

    const tengahX = (lubang.kiri + lubang.kanan) / 2;
    const tengahY = (lubang.atas + lubang.bawah) / 2;
    const ruangBawah = layar.h - lubang.bawah - JARAK_BALON;
    const ruangAtas = lubang.atas - JARAK_BALON;
    const ruangKanan = layar.w - lubang.kanan - JARAK_BALON;
    const ruangKiri = lubang.kiri - JARAK_BALON;

    if (ruangBawah >= tinggiBalon) {
      return {
        arah: "bawah" as const,
        gaya: {
          left: jepitX(tengahX - LEBAR_BALON / 2),
          top: lubang.bawah + JARAK_BALON,
          width: LEBAR_BALON,
        },
      };
    }
    if (ruangAtas >= tinggiBalon) {
      return {
        arah: "atas" as const,
        gaya: {
          left: jepitX(tengahX - LEBAR_BALON / 2),
          top: lubang.atas - JARAK_BALON - tinggiBalon,
          width: LEBAR_BALON,
        },
      };
    }
    if (ruangKanan >= LEBAR_BALON) {
      return {
        arah: "kanan" as const,
        gaya: {
          left: lubang.kanan + JARAK_BALON,
          top: jepitY(tengahY - tinggiBalon / 2),
          width: LEBAR_BALON,
        },
      };
    }
    if (ruangKiri >= LEBAR_BALON) {
      return {
        arah: "kiri" as const,
        gaya: {
          left: lubang.kiri - JARAK_BALON - LEBAR_BALON,
          top: jepitY(tengahY - tinggiBalon / 2),
          width: LEBAR_BALON,
        },
      };
    }

    // Sorotan hampir menutupi seluruh layar: tempel di sisi yang paling lapang.
    const palingLapang = Math.max(ruangBawah, ruangAtas, ruangKanan, ruangKiri);
    if (palingLapang === ruangBawah || palingLapang === ruangAtas) {
      const diBawah = palingLapang === ruangBawah;
      return {
        arah: diBawah ? ("bawah" as const) : ("atas" as const),
        gaya: {
          left: jepitX(tengahX - LEBAR_BALON / 2),
          top: jepitY(
            diBawah ? lubang.bawah + JARAK_BALON : lubang.atas - JARAK_BALON - tinggiBalon,
          ),
          width: LEBAR_BALON,
        },
      };
    }
    const diKanan = palingLapang === ruangKanan;
    return {
      arah: diKanan ? ("kanan" as const) : ("kiri" as const),
      gaya: {
        left: jepitX(
          diKanan ? lubang.kanan + JARAK_BALON : lubang.kiri - JARAK_BALON - LEBAR_BALON,
        ),
        top: jepitY(tengahY - tinggiBalon / 2),
        width: LEBAR_BALON,
      },
    };
  }, [lubang, layar.w, layar.h, LEBAR_BALON, tinggiBalon]);

  const gayaBalon: CSSProperties = penempatan.gaya;
  const arah = penempatan.arah;

  const terakhir = tahap === LANGKAH.length - 1;

  return (
    <>
      {/* Tawaran ikut / lewati */}
      <AnimatePresence>
        {mode === "tanya" && (
          <motion.div
            className="fixed inset-0 z-[120] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Tawaran tutorial dasar"
          >
            <motion.div
              className="panel w-full max-w-md p-6"
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
            >
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-aurum/15 text-aurum">
                <Compass className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-center text-lg font-bold text-white">
                Mau ikut tutorial singkat?
              </h2>
              <p className="mt-2 text-center text-sm leading-relaxed text-mist">
                Kami pandu 7 langkah singkat — cara naik level, menjaga rentetan hari, dan mengerjakan
                misi pertama. Kurang dari satu menit, dan bisa dilewati kapan saja.
              </p>
              <div className="mt-5 grid gap-2">
                <Button onClick={mulai}>Ikuti tutorial</Button>
                <Button variant="ghost" onClick={lewati} disabled={sibuk}>
                  Lewati saja
                </Button>
              </div>
              <p className="mt-3 text-center text-[11px] text-mist">
                Tutorial ini hanya muncul sekali di akunmu.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sorotan + balon */}
      {mode === "jalan" && langkah && (
        <div aria-live="polite">
          {/* Lapisan gelap: empat kotak yang mengelilingi bagian yang disorot.
              Karena menutupi seluruh layar kecuali sorotan, tombol lain tidak
              bisa diklik selama tutorial berjalan. */}
          {lubang ? (
            <>
              <div
                className="fixed inset-x-0 top-0 z-[90] bg-black/75"
                style={{ height: lubang.atas }}
              />
              <div
                className="fixed left-0 z-[90] bg-black/75"
                style={{ top: lubang.atas, height: lubang.bawah - lubang.atas, width: lubang.kiri }}
              />
              <div
                className="fixed right-0 z-[90] bg-black/75"
                style={{
                  top: lubang.atas,
                  height: lubang.bawah - lubang.atas,
                  width: Math.max(0, layar.w - lubang.kanan),
                }}
              />
              <div
                className="fixed inset-x-0 bottom-0 z-[90] bg-black/75"
                style={{ top: lubang.bawah }}
              />
              <div
                className="pointer-events-none fixed z-[95] rounded-2xl ring-2 ring-aurum/70"
                style={{
                  top: lubang.atas,
                  left: lubang.kiri,
                  width: lubang.kanan - lubang.kiri,
                  height: lubang.bawah - lubang.atas,
                }}
              >
                <motion.div
                  className="absolute -inset-1 rounded-[18px] shadow-[0_0_0_3px_rgba(242,200,91,0.35),0_0_36px_10px_rgba(242,200,91,0.35)]"
                  animate={{ opacity: [0.45, 1, 0.45] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                />
              </div>
            </>
          ) : (
            <div className="fixed inset-0 z-[90] bg-black/75" />
          )}

          {/* Balon gaya komik */}
          <motion.div
            ref={balonRef}
            className="fixed z-[100]"
            style={gayaBalon}
            initial={{
              opacity: 0,
              y: arah === "atas" ? 10 : arah === "bawah" ? -10 : 0,
              x: arah === "kanan" ? -10 : arah === "kiri" ? 10 : 0,
            }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            role="dialog"
            aria-modal="true"
            aria-label={`Langkah ${tahap + 1} dari ${LANGKAH.length}: ${langkah.judul}`}
          >
            <div className="relative rounded-2xl border-2 border-aurum/60 bg-void2 p-4 shadow-[0_18px_40px_rgba(0,0,0,0.55)]">
              {lubang ? (
                <div
                  className={cn(
                    "absolute h-4 w-4 rotate-45 border-aurum/60 bg-void2",
                    arah === "bawah" && "-top-2 left-1/2 -translate-x-1/2 border-l-2 border-t-2",
                    arah === "atas" && "-bottom-2 left-1/2 -translate-x-1/2 border-b-2 border-r-2",
                    arah === "kanan" && "-left-2 top-1/2 -translate-y-1/2 border-b-2 border-l-2",
                    arah === "kiri" && "-right-2 top-1/2 -translate-y-1/2 border-r-2 border-t-2",
                  )}
                />
              ) : null}

              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-aurum">
                <Sparkles className="h-3.5 w-3.5" />
                Langkah {tahap + 1} dari {LANGKAH.length}
              </div>

              <h3 className="mt-1.5 text-sm font-bold text-white">{langkah.judul}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-mist">{langkah.teks}</p>

              <div className="mt-3.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={lewati}
                  disabled={sibuk}
                  className="text-[11px] font-medium text-mist underline decoration-dotted underline-offset-4 transition hover:text-white"
                >
                  Lewati tutorial
                </button>
                <Button size="sm" onClick={lanjut} disabled={sibuk}>
                  {terakhir ? "Selesai" : "Lanjut"}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
}
