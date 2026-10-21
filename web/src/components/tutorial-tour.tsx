"use client";

import { motion } from "framer-motion";
import { Compass, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { meKey, useMe } from "@/hooks/use-me";
import { api } from "@/lib/api-client";
import { NATIVE } from "@/lib/platform";
import { useLayarKecil } from "@/lib/use-layar-kecil";
import type { HalamanTutorial, Me, TutorialPerHalaman } from "@/lib/types";
import { HALAMAN_TUTORIAL } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

/**
 * Tutorial tiap halaman.
 *
 * Muncul sekali saja PER HALAMAN (kolom `arutha_tutorial` di server, satu baris
 * untuk setiap halaman yang sudah diperkenalkan): pengguna baru diberi pilihan
 * **Ikuti** atau **Lewati**. Saat diikuti, layar diredupkan, hanya satu bagian
 * yang disorot dengan cahaya, dan bagian lain tidak bisa diklik sama sekali —
 * jadi pemula benar-benar mengikuti alurnya.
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

/**
 * Langkah tutorial untuk SETIAP halaman (keputusan #74).
 *
 * Dulu hanya dasbor yang punya perkenalan; halaman lain dibuka tanpa penjelasan
 * apa pun. Sekarang tiap halaman memperkenalkan bagiannya sendiri — dan hanya
 * sekali, karena penandanya disimpan per halaman di server.
 *
 * Isinya sengaja pendek (3–4 langkah): satu langkah untuk satu hal yang benar-
 * benar perlu diketahui agar halaman itu bisa dipakai, bukan penjelasan semua
 * tombol. Langkah terakhir tanpa sorotan selalu jadi penutup yang menenangkan,
 * sesuai semangat Arutha: satu langkah kecil sehari sudah cukup.
 */
const LANGKAH: Record<HalamanTutorial, Langkah[]> = {
  dashboard: [
    {
      target: "ringkasan",
      judul: "Ringkasan harianmu",
      teks: "Tiga kotak ini menunjukkan misi yang sedang berjalan, hadiah yang menunggu diambil, dan misi yang sudah selesai hari ini.",
    },
    {
      target: "level",
      judul: "Naik level butuh XP",
      teks: "Setiap misi yang selesai memberi XP. Level 2 butuh 750 XP, lalu setiap level berikutnya bertambah 250 XP — supaya kemajuanmu terasa berarti.",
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
      target: "bakat-ajakan",
      judul: "Naik level, dapat undian bakat",
      teks: "Setiap naik level kamu mendapat satu undian bakat. Ajakan ini muncul di sini begitu undiannya siap — di dalamnya kamu memilih satu dari tiga kartu.",
    },
    {
      target: "peringkat-kategori",
      judul: "Peringkat ada di halaman ini",
      teks: "Level (total XP) atau lima dimensi: Jiwa, Raga, Harta, Ilmu, dan Karma. Papan ini dulu halaman sendiri; sekarang menempel di Dasbor supaya tidak perlu dibuka terpisah hanya untuk melihat posisimu.",
    },
    {
      target: "peringkat-saya",
      judul: "Posisimu selalu terlihat",
      teks: "Kotak ini menunjukkan peringkat dan angkamu tanpa perlu menggulir, dan barismu disematkan lagi di bawah daftar supaya bisa dibandingkan dengan yang di atasmu.",
    },
    {
      target: "nav",
      judul: "Semua menu ada di sini",
      teks: "Tombol ini membuka daftar halaman: Dasbor, Misi, Kodex, Pendamping, Karakter, dan Pengaturan. Menunya sengaja ditaruh di atas supaya layar bawah tetap lapang.",
    },
    {
      target: null,
      judul: "Selesai! Mulai dari satu misi kecil",
      teks: "Tidak perlu buru-buru — satu misi sehari sudah cukup membuat kemajuan. Kalau bingung, buka Pendamping dan tanya The Arbiter.",
    },
  ],

  misi: [
    {
      target: "misi-saring",
      judul: "Empat jenis misi",
      teks: "Harian untuk langkah kecil tiap hari, Mingguan dan Bulanan untuk tujuan yang lebih panjang (keduanya minta laporan harian dulu), dan Spesial untuk momen tertentu.",
    },
    {
      target: "misi-ai",
      judul: "Buat misi dengan AI",
      teks: "Bingung mau berbuat apa? Tekan tombol ini, pilih sendiri jenis misinya (harian, mingguan, atau bulanan) dan tulis apa yang ingin kamu kerjakan — AI yang menyusun rinciannya, termasuk sanksi kalau tidak selesai. Jatahnya satu kali sehari.",
    },
    {
      target: "misi-daftar",
      judul: "Kerjakan, lalu kirim bukti",
      teks: "Buka satu kartu, kerjakan misinya di dunia nyata, lalu tulis catatan apa yang kamu lakukan — catatan ini wajib. Foto bukti opsional, tetapi sangat membantu. The Arbiter memeriksa dan memberi XP.",
    },
    {
      target: null,
      judul: "Kalau ada misi yang terlewat",
      teks: "Tidak ada hukuman berat di Arutha. Kalau misi harian terlewat, kamu hanya mendapat satu misi tambahan yang ringan — bisa selesai dalam beberapa menit, tanpa alat apa pun. Santai saja.",
    },
  ],

  codex: [
    {
      target: "codex-cari",
      judul: "Cari dengan cepat",
      teks: "Tulis kata kuncinya di sini untuk menyaring isi bagian yang sedang kamu buka. Tidak perlu menggulir panjang-panjang.",
    },
    {
      target: "codex-bagian",
      judul: "Beberapa bagian",
      teks: "Isi Codex dikelompokkan — misalnya rasi bintang, bakat, dan penjelasan istilah. Pilih bagiannya untuk berpindah.",
    },
    {
      target: "codex-daftar",
      judul: "Isi bagiannya",
      teks: "Setiap kartu menjelaskan satu hal dengan bahasa sederhana. Klik kartunya untuk membaca penjelasan lengkapnya.",
    },
    {
      target: null,
      judul: "Codex itu bahan bacaan, bukan tugas",
      teks: "Buka saat penasaran atau butuh istilah yang belum kamu kenal. Semuanya bisa dibaca berulang kali.",
    },
  ],

  pendamping: [
    {
      target: "pendamping-mode",
      judul: "Dua pendamping",
      teks: "Ada dua teman bicara di halaman ini dan kamu bisa berganti kapan saja. Dua langkah berikutnya menjelaskan singkat masing-masing.",
    },
    {
      target: "pendamping-arbiter",
      judul: "The Arbiter",
      teks: "Penasihat tegas. Cocok saat kamu butuh strategi dan langkah nyata — dia menantang dengan lugas, tapi tidak menghakimi.",
    },
    {
      target: "pendamping-soulguard",
      judul: "Soul Guard",
      teks: "Pendamping tenang. Cocok saat kamu lelah atau cemas — dia menemani dan merapikan perasaanmu pelan-pelan.",
    },
    {
      target: "pendamping-chat",
      judul: "Tulis apa saja",
      teks: "Tidak ada pertanyaan yang terlalu sepele. Ceritakan keadaanmu hari ini, lalu tekan Enter untuk mengirim — Shift+Enter untuk baris baru.",
    },
    {
      target: "pendamping-cek",
      judul: "Cek suasana hati",
      teks: "Kadang kita sendiri tidak sadar sedang lelah. Isi cek singkat di sini secara berkala supaya Pendamping bisa menyesuaikan sarannya.",
    },
    {
      target: null,
      judul: "Pendamping itu teman bicara",
      teks: "Tidak harus ada masalah untuk membukanya. Kadang sekadar menuliskan rencana sudah membuat harimu lebih ringan.",
    },
  ],

  karakter: [
    {
      target: "karakter-identitas",
      judul: "Kartu karakterku",
      teks: "Nama, level, dan rentetan harimu ada di sini. Namanya bisa diganti di Pengaturan, paling banyak tiga kali dalam seminggu.",
    },
    {
      target: "karakter-ringkasan",
      judul: "Angka pendukung",
      teks: "Empat angka ini merangkum perjalananmu: XP, misi yang selesai, dan lain-lain. Angka kecil di sampingnya menunjukkan perubahan terakhir.",
    },
    {
      target: "karakter-dimensi",
      judul: "Lima dimensi hidupmu",
      teks: "Bentuk jaring, bilah angka, dan grafik arah. Bentuk jaring menunjukkan mana yang sudah tinggi dan mana yang perlu dinaikkan — bukan untuk dihakimi.",
    },
    {
      target: null,
      judul: "Karakter tumbuh pelan-pelan",
      teks: "Dimensi naik dari misi yang benar-benar kamu kerjakan, jadi tidak ada jalan pintas. Itu justru bagus: yang kamu lihat di sini nyata.",
    },
  ],

  bakat: [
    {
      target: "bakat-undian",
      judul: "Satu undian, tiga kartu",
      teks: "Setiap naik level kamu mendapat satu undian. Sekali membuka, tiga kartu muncul sekaligus — supaya kamu bisa membandingkan pilihan, bukan memutuskan satu per satu tanpa pembanding.",
    },
    {
      target: "bakat-pilih",
      judul: "Ambil satu saja",
      teks: "Tekan “Ambil” pada kartu yang kamu mau. Dua kartu lain otomatis ditolak dan undian itu selesai — jatahnya terpakai, sama seperti kalau kamu mengambilnya.",
    },
    {
      target: "bakat-tukar",
      judul: "Kartu jelek boleh ditukar",
      teks: "Tiap kartu boleh ditukar sekali sebelum kamu memutuskan, jadi kartu yang tidak cocok tidak memaksamu memilih. Sekali seumur akun kamu juga dapat satu reroll gratis — mengganti ketiga kartu sekaligus — sebagai hadiah setelah mendaftar.",
    },
    {
      target: "bakat-dimiliki",
      judul: "Paling banyak tiga bakat",
      teks: "Bakatmu tersimpan di sini, paling banyak tiga. Kalau sudah penuh dan kamu ingin mengambil kartu baru, kamu sendiri yang memilih bakat mana yang dilepas — tidak ada yang hilang diam-diam.",
    },
    {
      target: null,
      judul: "Undian tidak harus dipakai sekarang",
      teks: "Jatah undian tidak pernah kedaluwarsa; ia menunggu sampai kamu siap. Kalau tiga kartunya tidak ada yang cocok, kamu boleh melewatinya dan mencoba lagi di level berikutnya.",
    },
  ],
};

/** Nama halaman untuk kalimat pembuka tawaran tutorial. */
const NAMA_HALAMAN: Record<HalamanTutorial, string> = {
  dashboard: "Dasbor",
  misi: "Misi",
  codex: "Kodex",
  pendamping: "Pendamping",
  karakter: "Karakter",
  bakat: "Bakat",
};

/** Halaman yang tawarannya sudah pernah dibuka di sesi halaman ini. Menahan
 *  tawaran agar tidak muncul ulang kalau komponen sempat dipasang kembali
 *  sebelum catatan server terbaca. */
const sudahDitawarkan = new Set<HalamanTutorial>();

const JARAK_SOROT = 8;
/** Jarak balon percakapan dari bagian yang sedang disorot. */
const JARAK_BALON = 14;
/** Tebakan tinggi balon sebelum tinggi sebenarnya terukur. */
const TINGGI_BALON_AWAL = 190;

export function TutorialGate({ halaman }: { halaman: HalamanTutorial }) {
  const me = useMe();
  const qc = useQueryClient();
  const langkahHalaman = LANGKAH[halaman];

  const [mode, setMode] = useState<"tutup" | "tanya" | "jalan">("tutup");
  const [tahap, setTahap] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [layar, setLayar] = useState({ w: 1280, h: 800 });
  const [tinggiBalon, setTinggiBalon] = useState(TINGGI_BALON_AWAL);
  const [sibuk, setSibuk] = useState(false);
  const layarKecil = useLayarKecil();
  const sudahDitanya = useRef(false);
  const balonRef = useRef<HTMLDivElement | null>(null);

  // Halaman ini dianggap belum diperkenalkan bila server mengirim `false`.
  // Cadangannya `tutorial_done` untuk dasbor, supaya data lama (yang belum
  // memuat daftar per halaman) tetap terbaca benar.
  const nilaiHalaman = me.data?.tutorial?.[halaman];
  const belumTutorial =
    nilaiHalaman === false ||
    (nilaiHalaman === undefined && halaman === "dashboard" && me.data?.tutorial_done === false);

  // Tanya sekali saja saat halaman ini pertama kali dibuka.
  useEffect(() => {
    if (belumTutorial && !sudahDitanya.current && !sudahDitawarkan.has(halaman)) {
      sudahDitanya.current = true;
      sudahDitawarkan.add(halaman);
      setMode("tanya");
    }
  }, [belumTutorial, halaman]);

  // Ukuran layar (untuk menaruh balon percakapan).
  useEffect(() => {
    const ukur = () => setLayar({ w: window.innerWidth, h: window.innerHeight });
    ukur();
    window.addEventListener("resize", ukur);
    return () => window.removeEventListener("resize", ukur);
  }, []);

  const langkah = mode === "jalan" ? langkahHalaman[tahap] : null;

  // Teks langkah menu menyesuaikan tempat menu sebenarnya: di aplikasi Android
  // dan di ponsel (web) lima halaman ada di bilah bawah; di layar lebar menu
  // di buka lewat tombol laci. Isi langkah sendiri statis (lihat LANGKAH),
  // jadi yang menyesuaikan hanya baris ini.
  const teksMenu =
    NATIVE || layarKecil
      ? "Lima halaman utama ada di bilah bawah: Dasbor, Misi, Pendamping, Codex, dan Karakter. Kotak surat dan Pengaturan tetap di kanan atas."
      : "Tombol ini membuka daftar halaman: Dasbor, Misi, Kodex, Pendamping, Karakter, dan Pengaturan. Menunya sengaja ditaruh di atas supaya layar bawah tetap lapang.";

  // Ikuti posisi elemen yang sedang disorot (ikut bergerak saat halaman digeser).
  useEffect(() => {
    if (!langkah) return;
    if (!langkah.target) return;

    // Satu jangkar bisa dipasang lebih dari sekali untuk hal yang sama — mis. satu
    // di baris judul (ponsel) dan satu di baris saringan (layar lebar). Yang
    // dipakai adalah salinan yang benar-benar terlihat, bukan yang disembunyikan
    // lebar layar; kalau tidak, sorotannya jadi kotak kosong berukuran nol.
    const cari = () => {
      const semua = document.querySelectorAll<HTMLElement>(`[data-tour="${langkah.target}"]`);
      for (const el of semua) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return el;
      }
      return semua[0] ?? null;
    };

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
    // Tandai halaman INI sudah diperkenalkan. Halaman lain dilengkapi dari
    // daftarnya (yang belum disebut server berarti belum diperkenalkan), jadi
    // menutup tutorial di sini tidak ikut menutup tutorial halaman lain.
    qc.setQueryData<Me>(meKey, (lama) => {
      if (!lama) return lama;
      const tutorial: TutorialPerHalaman = { ...lama.tutorial } as TutorialPerHalaman;
      for (const h of HALAMAN_TUTORIAL) {
        if (tutorial[h] === undefined) tutorial[h] = false;
      }
      tutorial[halaman] = true;
      return {
        ...lama,
        tutorial_done: halaman === "dashboard" ? true : lama.tutorial_done,
        tutorial,
      };
    });
    try {
      await api.selesaikanTutorial(halaman);
    } catch {
      // Kalau gagal, tutorial akan ditawarkan lagi lain kali — tidak fatal.
    }
    // Samakan dengan catatan server, supaya tawaran tidak muncul lagi walau
    // jawaban awal server sempat terbaca sebelum penanda tersimpan.
    void qc.invalidateQueries({ queryKey: meKey });
  }, [qc, halaman]);

  const lewati = useCallback(() => {
    if (sibuk) return;
    setSibuk(true);
    void tandaiSelesai().finally(() => setSibuk(false));
  }, [sibuk, tandaiSelesai]);

  // Beberapa langkah meminta pengguna menekan tombol yang membuka panel besar
  // ("Buat misi dengan AI"). Balon tutorial berada di atas panel itu, jadi ia
  // terus menutupi isi panel dan langkahnya berjalan tanpa guna — tutorial
  // dihentikan begitu panelnya terbuka.
  useEffect(() => {
    const tutup = () => {
      if (mode === "jalan") lewati();
    };
    window.addEventListener("arutha:tutup-tutorial", tutup);
    return () => window.removeEventListener("arutha:tutup-tutorial", tutup);
  }, [mode, lewati]);

  const lanjut = useCallback(() => {
    if (tahap >= langkahHalaman.length - 1) {
      lewati();
      return;
    }
    setTahap((n) => n + 1);
  }, [tahap, lewati, langkahHalaman.length]);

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

  const terakhir = tahap === langkahHalaman.length - 1;

  return (
    <>
      {/* Tawaran ikut / lewati.
          Sengaja tanpa AnimatePresence: animasi keluar berbasis permintaan
          gambar berhenti saat tab tidak aktif, sehingga lapisan tawaran bisa
          tertinggal di layar. Animasi masuk saja sudah cukup. */}
      {mode === "tanya" && (
        <div
          className="anim-fade fixed inset-0 z-[120] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Tawaran tutorial dasar"
        >
          <div className="panel anim-sheet w-full max-w-md p-6">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-arcana/15 text-arcana">
              <Compass className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-center text-lg font-bold text-white">
              Mau ikut tutorial singkat?
            </h2>
            <p className="mt-2 text-center text-sm leading-relaxed text-mist">
              Halaman {NAMA_HALAMAN[halaman]} punya {langkahHalaman.length} langkah pengenalan
              singkat — apa saja yang ada di sini dan mana yang perlu kamu tekan lebih dulu.
              Kurang dari satu menit, dan bisa dilewati kapan saja.
            </p>
            <div className="mt-5 grid gap-2">
              <Button onClick={mulai}>Ikuti tutorial</Button>
              <Button variant="ghost" onClick={lewati} disabled={sibuk}>
                Lewati saja
              </Button>
            </div>
            <p className="mt-3 text-center text-[11px] text-mist">
              Tutorial halaman ini hanya muncul sekali.
            </p>
          </div>
        </div>
      )}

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
                className="pointer-events-none fixed z-[95] rounded-2xl ring-2 ring-arcana/70"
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
            aria-label={`Langkah ${tahap + 1} dari ${langkahHalaman.length}: ${langkah.judul}`}
          >
            <div className="relative rounded-2xl border-2 border-arcana/60 bg-void2 p-4 shadow-[0_18px_40px_rgba(0,0,0,0.55)]">
              {lubang ? (
                <div
                  className={cn(
                    "absolute h-4 w-4 rotate-45 border-arcana/60 bg-void2",
                    arah === "bawah" && "-top-2 left-1/2 -translate-x-1/2 border-l-2 border-t-2",
                    arah === "atas" && "-bottom-2 left-1/2 -translate-x-1/2 border-b-2 border-r-2",
                    arah === "kanan" && "-left-2 top-1/2 -translate-y-1/2 border-b-2 border-l-2",
                    arah === "kiri" && "-right-2 top-1/2 -translate-y-1/2 border-r-2 border-t-2",
                  )}
                />
              ) : null}

              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-arcana">
                <Sparkles className="h-3.5 w-3.5" />
                Langkah {tahap + 1} dari {langkahHalaman.length}
              </div>

              <h3 className="mt-1.5 text-sm font-bold text-white">{langkah.judul}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-mist">
                {langkah.target === "nav" ? teksMenu : langkah.teks}
              </p>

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
