"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Cincin geser: kartu-kartu disusun pada satu lingkaran yang bisa diputar.
 *
 * Kartu yang sedang di depan tampil penuh; kartu di kiri dan kanannya turun,
 * mengecil, dan meredup mengikuti jarak sudutnya — jadi terlihat seperti cincin
 * yang berputar, bukan deretan yang dipotong di tepi layar. Posisinya
 * **melingkar**: kartu terakhir berdiri di sebelah kiri kartu pertama, sehingga
 * memutar ke kanan maupun ke kiri sama-sama terisi dan tidak ada sisi kosong.
 *
 * Semua gerakannya hanya `transform` (geser, kecilkan) dan `opacity`, jadi
 * dikerjakan kompositor dan tidak memicu tata letak ulang tiap frame. Saat
 * pengguna memilih "kurangi gerak", durasi transisinya dimatikan oleh aturan
 * global dan kartunya langsung berpindah tempat.
 *
 * Sengaja tanpa pustaka animasi: cincin ini hanya butuh satu indeks aktif, dan
 * peramban sudah bisa mengantarkan perpindahannya dengan mulus.
 */

/** Jarak mendatar antarkartu, sebagai bagian dari lebar kartu. */
const LANGKAH = 0.66;
/** Berapa piksel tiap kartu turun untuk satu tingkat jarak dari depan. */
const TURUN = 18;
/**
 * Berapa derajat tiap kartu berputar mengelilingi sumbu tegak untuk satu
 * tingkat jarak dari depan. Inilah yang membuat susunannya melengkung seperti
 * cincin — tanpa ini kartunya hanya berjajar datar dan hanya mengecil.
 */
const PUTAR = 26;
/** Skala dan opasitas menurut jarak dari kartu depan. */
const SKALA = [1, 0.86, 0.7, 0.58];
const OPASITAS = [1, 0.72, 0.4, 0.16];
/** Berapa piksel tiap kartu mundur ke belakang untuk satu tingkat jarak. */
const MUNDUR = 54;

export function CincinGeser({
  children,
  /** Nama cincin untuk pembaca layar. */
  label,
  className,
}: {
  children: ReactNode;
  label: string;
  className?: string;
}) {
  const isi = Children.toArray(children);
  const jumlah = isi.length;

  const [index, setIndex] = useState(0);
  const [lebar, setLebar] = useState(320);
  const [tinggiKartu, setTinggiKartu] = useState(0);

  const wadah = useRef<HTMLDivElement>(null);
  const kartuRef = useRef<(HTMLDivElement | null)[]>([]);
  const tarik = useRef<{ x: number; aktif: boolean } | null>(null);

  /** Lebar kartu mengikuti lebar wadah, dibatasi supaya tetap enak dibaca. */
  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const ukur = () => {
      const lebarWadah = el.clientWidth;
      // 72% lebar wadah, bukan 84%: di layar ponsel kartu selebar itu membuat
      // kartu tetangganya terpotong habis sehingga cincinnya tidak terlihat
      // sama sekali — yang tampak hanya satu kartu tunggal.
      if (lebarWadah > 0) setLebar(Math.min(lebarWadah * 0.72, 340));
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Tinggi cincin mengikuti kartu tertinggi, supaya tidak ada kartu terpotong. */
  useEffect(() => {
    const el = kartuRef.current.filter(Boolean) as HTMLDivElement[];
    if (el.length === 0) return;
    const ukur = () => setTinggiKartu(Math.max(...el.map((x) => x.offsetHeight)));
    ukur();
    const ro = new ResizeObserver(ukur);
    el.forEach((x) => ro.observe(x));
    return () => ro.disconnect();
  }, [jumlah]);

  const ke = useCallback(
    (arah: number) => {
      if (jumlah < 2) return;
      // Melingkar: dari kartu terakhir, "berikutnya" kembali ke kartu pertama.
      setIndex((kini) => (kini + arah + jumlah) % jumlah);
    },
    [jumlah],
  );

  // Menggeser dengan jari atau tetikus: satu tarikan melewati ambang berarti
  // satu langkah putaran. Ambangnya dibuat cukup jauh supaya mengetuk kartu
  // tidak ikut memutar cincinnya.
  const AMBANG = 48;

  function mulaiTarik(e: React.PointerEvent) {
    if (jumlah < 2) return;
    tarik.current = { x: e.clientX, aktif: false };
  }

  /**
   * Penunjuk baru "dikunci" ke cincin setelah tarikannya benar-benar lewat
   * ambang — bukan sejak jari menempel.
   *
   * Ini penting: `setPointerCapture` saat `pointerdown` membuat seluruh
   * rangkaian penunjuk dialihkan ke wadah cincin, sehingga peramban mengirim
   * peristiwa `click` ke wadah itu alih-alih ke tombol di dalam kartu —
   * akibatnya tombol "Kerjakan & kirim bukti" tidak bisa ditekan sama sekali.
   * Dengan mengunci belakangan, ketukan biasa berjalan apa adanya, dan klik
   * hanya ditekan (dengan sengaja) ketika pengguna memang menggeser.
   */
  function gerakTarik(e: React.PointerEvent) {
    const awal = tarik.current;
    if (!awal || awal.aktif) return;
    if (Math.abs(e.clientX - awal.x) < AMBANG) return;
    awal.aktif = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function akhiriTarik(e: React.PointerEvent) {
    const awal = tarik.current;
    tarik.current = null;
    // Bukan tarikan — biarkan peristiwanya berlanjut sebagai ketukan biasa
    // supaya tombol di dalam kartu tetap bisa diklik.
    if (!awal || !awal.aktif) return;
    const geser = e.clientX - awal.x;
    if (Math.abs(geser) < AMBANG) return;
    ke(geser < 0 ? 1 : -1);
  }

  if (jumlah === 0) return null;

  const bisaPutar = jumlah > 1;

  return (
    <div className={className}>
      <div
        ref={wadah}
        role="group"
        aria-roledescription="cincin kartu"
        aria-label={label}
        tabIndex={bisaPutar ? 0 : -1}
        onPointerDown={mulaiTarik}
        onPointerMove={gerakTarik}
        onPointerUp={akhiriTarik}
        onPointerCancel={() => (tarik.current = null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            ke(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            ke(-1);
          }
        }}
        className={cn(
          "relative w-full overflow-hidden select-none",
          "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arcana/60",
        )}
        // Perspektif inilah yang membuat kartu di sisi cincin benar-benar
        // tampak menjauh ke belakang, bukan sekadar mengecil di bidang datar.
        style={{ touchAction: "pan-y", perspective: "1500px" }}
      >
        <div
          className="relative mx-auto"
          style={{
            // Tinggi dihitung dari kartu yang paling jauh menjulang ke bawah:
            // kartu depan yang tidak mengecil, atau kartu sisi yang sudah
            // mengecil tetapi turun. Menghitungnya begini membuat tidak ada
            // ruang kosong menganga di bawah cincin.
            height: tinggiKartu
              ? Math.max(...SKALA.map((s, j) => j * TURUN + tinggiKartu * s)) + 6
              : undefined,
          }}
        >
          {isi.map((anak, i) => {
            // Jarak melingkar ke kartu depan — inilah yang membuat cincinnya
            // benar-benar melingkar, bukan deretan yang berakhir di satu sisi.
            let delta = i - index;
            if (delta > jumlah / 2) delta -= jumlah;
            if (delta < -jumlah / 2) delta += jumlah;

            const jauh = Math.abs(delta);
            const terlihat = jauh <= 2;
            const s = SKALA[Math.min(jauh, SKALA.length - 1)];

            return (
              <div
                key={i}
                ref={(el) => {
                  kartuRef.current[i] = el;
                }}
                aria-hidden={!terlihat}
                className={cn(
                  "absolute top-0 left-1/2 origin-top transition-transform duration-300 ease-out",
                  // Semua kartu dibuat setinggi kartu tertinggi supaya tepi
                  // bawah cincinnya rata — tanpa ini kartu berisi keterangan
                  // panjang terlihat lebih menjulang daripada tetangganya.
                  tinggiKartu ? "h-[var(--tinggi-kartu)] [&>*]:h-full" : "",
                )}
                style={{
                  // Tinggi kartu dititipkan sebagai variabel CSS supaya kelas
                  // `h-[var(--tinggi-kartu)]` di atas ikut membacanya.
                  ["--tinggi-kartu" as string]: `${tinggiKartu}px`,
                  width: lebar,
                  transform: `translateX(-50%) translateX(${delta * lebar * LANGKAH}px) translateY(${jauh * TURUN}px) translateZ(${-jauh * MUNDUR}px) rotateY(${-delta * PUTAR}deg) scale(${s})`,
                  opacity: OPASITAS[Math.min(jauh, OPASITAS.length - 1)],
                  zIndex: 10 - jauh,
                  // Kartu di belakang cincin disembunyikan betul-betul, bukan
                  // sekadar dibuat tembus pandang: `visibility: hidden` juga
                  // mengeluarkannya dari urutan fokus papan ketik dan dari
                  // pembaca layar, sehingga tidak ada yang bisa "menabrak"
                  // tombol yang tidak terlihat.
                  visibility: terlihat ? "visible" : "hidden",
                  pointerEvents: terlihat ? "auto" : "none",
                }}
              >
                {anak}
              </div>
            );
          })}
        </div>
      </div>

      {bisaPutar ? (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => ke(-1)}
            aria-label="Putar ke misi sebelumnya"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-mist transition hover:border-arcana/50 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>

          <div className="flex items-center gap-1.5">
            {isi.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Ke misi ${i + 1} dari ${jumlah}`}
                aria-current={i === index}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === index ? "w-5 bg-arcana" : "w-1.5 bg-line hover:bg-mist",
                )}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => ke(1)}
            aria-label="Putar ke misi berikutnya"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-mist transition hover:border-arcana/50 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}
    </div>
  );
}
