"use client";

import { Shuffle } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useBukaTarot, useTarotHariIni } from "@/hooks/use-codex";
import { useKurangGerak } from "@/hooks/use-kurang-gerak";
import type { TarotHariIni } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Bacaan tarot harian — tiga kartu yang dibuka sendiri oleh pengguna.
 *
 * Bentuknya mengikuti referensi yang dikirim pemilik produk (kipas kartu pada
 * `lordofmysteries.com`): satu kipas kartu tertutup, tombol kocok, lalu
 * pengguna mengetuk sendiri kartu mana yang ingin dibuka — ketukan pertama
 * membuka masa lalu, kedua kini, ketiga masa depan.
 *
 * TIDAK ADA kartu yang terbuka sendiri. Baik saat halaman baru dibuka maupun
 * saat pengguna kembali lagi di hari yang sama, kipasnya selalu tertutup dan
 * hanya terbuka karena ketukan pengguna. Yang tetap sama sepanjang hari adalah
 * ISI bacaannya, bukan kartu mana yang terbuka.
 *
 * Isinya juga tidak bisa diketahui sebelum dibuka: server baru mengirim ketiga
 * kartunya setelah kartu ketiga diketuk. Undiannya disimpan server sebagai satu
 * nomor untuk hari itu, dan ketiga kartunya diturunkan dari nomor itu — jadi
 * bacaannya tetap sama sepanjang hari walau halaman dibuka berkali-kali.
 *
 * Seperti kartu tunggal sebelumnya, bacaan ini hanya permainan singkat: ia
 * tidak menambah XP dan tidak menyentuh statistik.
 *
 * Gambarnya 22 kartu Major Arcana **Rider-Waite-Smith** (1909, gambar Pamela
 * Colman Smith) dari Wikimedia Commons. Dek itu **domain publik** — terbit
 * sebelum 1929, dan penciptanya wafat 1951 — jadi boleh dipakai bebas. Berkasnya
 * di `web/public/tarot/`, dan diunduh ulang lewat `/tmp/ambil-tarot-rws.py`.
 */

/**
 * Jumlah kartu yang tampak pada kipas. Semuanya punggung kartu yang sama.
 *
 * Sebelas, bukan lebih: dengan sebelas kartu pada bentangan 130° jarak antar
 * kartunya 13° sementara lebar sudut satu kartu ±17° — jadi tiap kartu masih
 * terlihat sekitar tiga perempat, dan kipasnya terbaca sebagai kipas. Sempat
 * dipakai 13 kartu pada 120°, dan hasilnya terlalu rapat sampai kartu paling
 * ujung nyaris habis tertutup tetangganya.
 */
const JUMLAH_KIPAS = 11;

/** Bentangan kipas, dalam derajat, dari kartu paling kiri ke paling kanan. */
const BENTANG = 130;

/** Berapa kartu yang harus dibuka sebelum bacaannya lengkap. */
const JUMLAH_BUKA = 3;

/**
 * Titik putar kipas, sebagai persentase tinggi kartu. Nilai ini menentukan
 * lengkungnya: makin besar, makin datar.
 *
 * Ketiga angka di bawah ini saling terikat dan dipilih supaya kipasnya **pas
 * persis** di dalam wadahnya pada setiap ukuran layar — semuanya memakai
 * persen, jadi tidak ada yang perlu diukur lewat JavaScript:
 *
 *   kartu  13,3% × 45,3% dari wadah (2 : 1) → nisbah kartu 0,587,
 *                                              sama dengan kartu tarot aslinya
 *   titik putar 209% tinggi kartu           → jari-jari lengkungnya
 *   bentangan   130°                        → lebar kipas 0,99 × lebar wadah
 *                                              dan tinggi 0,50 × lebar wadah
 *
 * Nisbah kartunya sengaja disamakan dengan kartu asli (1 : 1,72), bukan dipotong
 * ke 2 : 3 — kartu Rider-Waite punya pita judul di dasarnya, dan memotongnya
 * berarti membuang nama kartunya sendiri.
 */
const PUSAT_PUTAR = "50% 209%";

/** Lama kocokan, dalam milidetik. Sedikit lebih lama dari transisinya. */
const LAMA_KOCAK = 620;

/**
 * Posisi kartu yang terbuka kalau bacaannya memang sudah dipakai hari ini.
 *
 * Yang disimpan server adalah ISI bacaannya, bukan kartu mana yang dulu diketuk —
 * jadi kipasnya membuka tiga kartu di posisi tetap supaya hasil seharian itu
 * tetap terlihat utuh saat halaman dimuat ulang. Sebelum dipakai hari ini,
 * kipasnya tetap tertutup dan hanya pengguna yang boleh membukanya.
 */
const PILIHAN_TETAP = [3, 6, 9];

/** Satu kartu pada kipas: punggung di depan, gambar kartu di belakangnya. */
function KartuKipas({
  nomor,
  sudut,
  terpilih,
  isi,
  menunggu,
  bolehPilih,
  sedangKocok,
  kurangGerak,
  onPilih,
}: {
  nomor: number;
  sudut: number;
  terpilih: boolean;
  isi?: { name: string; image: string } | null;
  menunggu: boolean;
  bolehPilih: boolean;
  sedangKocok: boolean;
  kurangGerak: boolean;
  onPilih: () => void;
}) {
  const tengah = (JUMLAH_KIPAS - 1) / 2;

  // Saat dikocok, kartu bergeser dan miring bergantian arah lalu kembali ke
  // tempatnya. Hanya transform yang berubah, jadi tetap ringan di perangkat
  // kelas bawah — dan saat pengguna memilih "kurangi gerak", kartunya diam.
  const acak = sedangKocok && !kurangGerak ? (nomor % 2 === 0 ? 1 : -1) : 0;

  return (
    <button
      type="button"
      onClick={onPilih}
      disabled={terpilih || !bolehPilih}
      aria-label={
        terpilih
          ? isi
            ? `Kartu terbuka: ${isi.name}`
            : "Kartu sedang diundi"
          : `Buka kartu ${nomor}`
      }
      // Kartu di tengah kipas menumpuk di atas tetangganya, dan kartu yang
      // sudah dibuka naik ke paling depan supaya gambarnya tidak tertutup.
      style={{
        zIndex: terpilih ? 100 : 40 - Math.round(Math.abs(nomor - 1 - tengah)),
        transform: `translateX(-50%) translateY(${acak ? -12 : 0}px) rotate(${sudut + acak * 9}deg)`,
        transformOrigin: PUSAT_PUTAR,
        transition: kurangGerak ? "none" : "transform 420ms cubic-bezier(.3,.8,.4,1)",
      }}
      className={cn(
        "group absolute top-0 left-1/2 h-[45.3%] w-[13.3%]",
        terpilih || !bolehPilih ? "cursor-default" : "cursor-pointer",
      )}
    >
      <span
        className="relative block h-full w-full"
        style={{
          transformStyle: "preserve-3d",
          transform: terpilih ? "rotateY(180deg)" : "rotateY(0deg)",
          transition: kurangGerak ? "none" : "transform 560ms cubic-bezier(.2,.7,.3,1)",
        }}
      >
        {/* Punggung kartu — warna rata, tanpa gradien dan tanpa kilau
            berjalan: aturan tampilan aplikasi ini memang tanpa gradien. */}
        <span
          className={cn(
            "absolute inset-0 grid place-items-center rounded-[7px] border border-line bg-surface2",
            !terpilih && bolehPilih && "transition-colors group-hover:border-arcana/60",
          )}
          style={{ backfaceVisibility: "hidden" }}
        >
          <span className="text-[13px] text-arcana/80" aria-hidden>
            ✦
          </span>
        </span>

        {/* Muka kartu — gambarnya baru ada setelah bacaannya dibuka. */}
        <span
          className={cn(
            "absolute inset-0 overflow-hidden rounded-[7px] border bg-void2",
            isi ? "border-arcana/45" : "border-line",
          )}
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          {isi ? (
            <Image src={isi.image} alt={isi.name} fill sizes="120px" className="object-cover" />
          ) : (
            <span className="grid h-full w-full place-items-center">
              <span
                className={cn(
                  "h-3.5 w-3.5 rounded-full border-2 border-line",
                  menunggu && "animate-spin border-t-arcana",
                )}
                aria-hidden
              />
            </span>
          )}
        </span>
      </span>
    </button>
  );
}

export function TarotHarian({ initial }: { initial?: TarotHariIni | null }) {
  const { data } = useTarotHariIni(initial);
  const buka = useBukaTarot();
  const kurangGerak = useKurangGerak();

  // Nomor kartu kipas yang diketuk pengguna, berurutan. Ketukan pertama membuka
  // masa lalu, kedua kini, ketiga masa depan.
  const [ketuk, setKetuk] = useState<number[]>([]);
  const [sedangKocok, setSedangKocok] = useState(false);
  const jamKocok = useRef<number | null>(null);
  const kipas = useRef<HTMLDivElement>(null);
  const sudahKocok = useRef(false);

  // Turunan keadaan server ini dihitung SEBELUM effect, karena `sudahDipakai`
  // dipakai di daftar ketergantungan effect di bawah — kalau diletakkan
  // sesudahnya, nilainya belum ada saat daftar itu disusun.
  const bacaan = data?.bacaan ?? [];
  const jumlahKetuk = ketuk.length;

  // Hari ini sudah dipakai? Berarti bacaannya sudah terkunci di server, dan
  // hasilnya harus tetap terlihat walau halaman dimuat ulang — bukan tertutup
  // lagi seperti belum pernah dibuka. Sebelum dipakai, `pilihan` tetap kosong
  // sehingga kipasnya tertutup dan hanya pengguna yang membukanya.
  const sudahDipakai = Boolean(data?.terbuka) && bacaan.length > 0;
  const pilihan = ketuk.length > 0 ? ketuk : sudahDipakai ? PILIHAN_TETAP : [];
  const lengkap = pilihan.length >= JUMLAH_BUKA;

  useEffect(() => {
    return () => {
      if (jamKocok.current !== null) window.clearTimeout(jamKocok.current);
    };
  }, []);

  // Kartunya mengocok dirinya sendiri begitu kipasnya masuk layar — pengguna
  // tidak perlu menekan apa pun untuk melihat kartunya teracak, persis seperti
  // mengocok dek sebelum menebar. Pemicunya saat kipasnya TERLIHAT, bukan saat
  // halaman dimuat: bagian ini duduk di bawah layar, jadi kocokan yang berjalan
  // saat halaman dibuka tidak akan pernah terlihat. Tombol "Kocok kartu" tetap
  // ada kalau pengguna ingin mengocoknya lagi.
  useEffect(() => {
    if (kurangGerak || sudahDipakai) return;
    const el = kipas.current;
    if (!el) return;

    const pengamat = new IntersectionObserver(
      (entri) => {
        for (const e of entri) {
          if (!e.isIntersecting || sudahKocok.current) continue;
          sudahKocok.current = true;
          kocok();
          pengamat.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    pengamat.observe(el);
    return () => pengamat.disconnect();
    // `kocok` sengaja tidak masuk daftar ketergantungan: ia hanya menyetel
    // keadaan dan menghidupkan pewaktu, jadi mengamati ulang setiap render
    // tidak ada gunanya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kurangGerak, sudahDipakai]);

  // Tanpa data, bagian ini tidak ditampilkan sama sekali — tidak ada layar tunggu.
  if (!data) return null;

  function kocok() {
    if (sedangKocok) return;
    setSedangKocok(true);
    if (jamKocok.current !== null) window.clearTimeout(jamKocok.current);
    jamKocok.current = window.setTimeout(() => setSedangKocok(false), LAMA_KOCAK);
  }

  function bukaKartu(nomor: number) {
    if (lengkap || sedangKocok || ketuk.includes(nomor)) return;
    const berikut = [...ketuk, nomor];
    setKetuk(berikut);
    // Undiannya baru diminta ke server setelah kartu ketiga dibuka — dan hanya
    // kalau bacaannya memang belum pernah diundi hari ini. Kalau sudah ada,
    // kartunya cuma perlu dibuka, tanpa meminta apa pun lagi.
    if (berikut.length === JUMLAH_BUKA && !data?.terbuka) buka.mutate();
  }

  return (
    <div data-tour="tarot">
      {/* Kepala bagian — sama tinggi dan sama gayanya dengan judul blok lain. */}
      <div className="flex h-[38px] items-center justify-between gap-3 border-b border-line">
        <h2 className="text-[11px] font-semibold tracking-[.12em] text-mist uppercase">
          Tarot harian
        </h2>
        <span className="text-[11px] text-mist tabular-nums">
          {lengkap ? data.tanggal : `${jumlahKetuk} / ${JUMLAH_BUKA}`}
        </span>
      </div>

      {/* Peringatan hiburan — ditaruh PALING ATAS supaya terbaca SEBELUM kartu
          disentuh. Permintaan pemilik produk: warna MERAH dan sedikit lebih
          besar, supaya jelas terlihat. */}
      <p className="mt-3 text-[12px] leading-relaxed text-bahaya">
        <b className="font-semibold">Ini hanya hiburan.</b> Jangan dibuat serius atau sampai
        dipercaya — cuma permainan untuk bersenang-senang, bukan ramalan dan bukan nasihat hidup.
      </p>

      <p className="mt-3 text-[11.5px] leading-relaxed text-mist">
        {lengkap ? (
          <>
            Bacaannya tetap sama sampai besok. Tiga kartu ini mewakili{" "}
            <b className="font-medium text-white">masa lalu</b>,{" "}
            <b className="font-medium text-white">kini</b>, dan{" "}
            <b className="font-medium text-white">masa depan</b>.
          </>
        ) : (
          <>
            Kocok dulu kalau mau, lalu buka{" "}
            <b className="font-medium text-white">tiga kartu</b> mana pun yang kamu suka — satu
            untuk masa lalu, satu untuk kini, satu untuk masa depan. Isinya baru ditentukan saat
            kartu ketiga kamu buka, dan berganti esok hari.
          </>
        )}
      </p>

      {/* Tombol kocok — pengguna sendiri yang menentukan kapan kartunya diacak,
          sama seperti tombol SHUFFLE pada referensi. */}
      {!lengkap ? (
        <div className="mt-3.5 flex items-center gap-3">
          <button
            type="button"
            onClick={kocok}
            disabled={sedangKocok}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-1.5",
              "text-[11.5px] font-medium text-arcana transition-colors",
              "hover:border-arcana/55 disabled:opacity-60",
            )}
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden />
            {sedangKocok ? "Mengocok…" : "Kocok kartu"}
          </button>
          <span className="text-[10.5px] text-mist">
            Kartunya sudah dikocok sendiri saat kipas ini muncul — tombol ini cuma buat mengocoknya
            lagi.
          </span>
        </div>
      ) : null}

      {/* Kipas + bacaan. Begitu ada bacaan, keduanya berbagi satu baris di
          layar lebar: kipas di kiri, tiga baris di kanan. Sebelumnya tiga baris
          itu duduk di bawah kipas, sehingga separuh kanan bagian ini kosong —
          kipas 680 px di kolom 726 px, dan rel Lima Dimensi di sebelahnya sudah
          habis jauh di atas. Kalau bacaannya belum ada (kipas masih tertutup),
          grid-nya tidak dipasang sama sekali: kipas sendirian di tengah, jadi
          tidak ada kolom kosong yang menunggu.

          Semua ukuran di dalam kipas memakai persen, jadi lebarnya boleh
          berubah tanpa menyetel ulang lengkungnya. */}
      <div
        className={cn(
          "mt-5",
          pilihan.length > 0 && "lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-center lg:gap-10",
        )}
      >
      <div
        ref={kipas}
        className={cn(
          "relative mx-auto aspect-[2/1] w-full",
          pilihan.length > 0 ? "max-w-[680px] lg:max-w-none" : "max-w-[680px]",
        )}
      >
        {Array.from({ length: JUMLAH_KIPAS }, (_, i) => {
          const sudut = (i - (JUMLAH_KIPAS - 1) / 2) * (BENTANG / (JUMLAH_KIPAS - 1));
          const posisi = pilihan.indexOf(i);
          const isi = posisi >= 0 ? bacaan[posisi]?.kartu : null;
          return (
            <KartuKipas
              key={i}
              nomor={i + 1}
              sudut={sudut}
              terpilih={posisi >= 0}
              isi={isi}
              menunggu={buka.isPending && posisi === jumlahKetuk - 1}
              bolehPilih={!lengkap}
              sedangKocok={sedangKocok}
              kurangGerak={kurangGerak}
              onPilih={() => bukaKartu(i)}
            />
          );
        })}
      </div>

      {buka.isError ? (
        <p className="mt-4 text-[11px] text-bahaya">
          Kartunya gagal diundi. Periksa koneksi lalu buka kartu ketiga sekali lagi.
        </p>
      ) : null}

      {/* Tiga baris bacaan — muncul satu per satu mengikuti kartu yang dibuka,
          dan di layar lebar berdiri di kanan kipas. Dipisah garis rambut, bukan
          kotak, jadi tidak ada panel di dalam panel. */}
      {pilihan.length > 0 ? (
        <ul className="mt-5 border-t border-line lg:mt-0">
          {pilihan.map((_, posisi) => {
            const b = bacaan[posisi];
            return (
              <li
                key={posisi}
                className="flex items-start gap-3.5 border-b border-line py-3.5 last:border-b-0"
              >
                {b ? (
                  <Image
                    src={b.kartu.image}
                    alt={b.kartu.name}
                    width={40}
                    height={56}
                    className="h-14 w-10 shrink-0 rounded-[5px] border border-line object-cover"
                  />
                ) : (
                  <span className="h-14 w-10 shrink-0 animate-pulse rounded-[5px] border border-line bg-surface2" />
                )}

                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-semibold tracking-[.12em] text-mist uppercase">
                    {b?.posisi ?? "Mengundi…"}
                  </span>
                  <strong className="mt-1 block text-[12.5px] font-medium text-white">
                    {b?.kartu.name ?? "\u00a0"}
                  </strong>
                  <span className="mt-1 line-clamp-2 block text-[10.5px] leading-relaxed text-mist">
                    {b?.kartu.meaning ?? "\u00a0"}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
      </div>
    </div>
  );
}
