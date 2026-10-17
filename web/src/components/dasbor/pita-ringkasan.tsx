"use client";

import type { Quest, StatHistoryEntry } from "@/lib/types";
import { formatNumber, levelProgress, relativeTime } from "@/lib/utils";
import { useMe } from "@/hooks/use-me";
import { Term } from "../ui/term";

/**
 * Jalur instrumen di kepala dashboard: cincin level, penggaris XP, dan tiga
 * angka misi — lalu satu baris ticker berisi keadaan hari ini.
 *
 * Bentuknya menggantikan panel ringkasan lama yang menumpuk empat baris ke
 * bawah. Di sini ketiganya berjajar mendatar seperti panel instrumen, dan yang
 * memisahkan zona hanya garis rambut — bukan tiga kotak yang bersaing.
 *
 * Penggaris XP sengaja memakai skala bertingkat (0, 500, 1.000, 1.500, 2.000)
 * supaya jarak yang sudah ditempuh terbaca sebagai jarak, bukan sekadar bar
 * yang memanjang.
 */

/** Satu zona: menumpuk di layar sempit, berjajar dengan garis pemisah di layar lebar. */
// Ambangnya 880 px, bukan 1024 px (lg): di antara keduanya — termasuk lebar
// 957 px pada tangkapan layar pemilik produk — ketiga zona masih bisa berjajar
// mendatar. Di bawah 880 px mereka menumpuk vertikal, dan ruang terbukanya
// dipakai oleh penggaris XP.
const ZONA_DASAR = "px-5 py-4 min-[880px]:px-6 min-[880px]:py-[22px]";
const ZONA_TENGAH = "border-t border-line min-[880px]:border-t-0 min-[880px]:border-l";
const ZONA_AKHIR = "border-t border-line min-[880px]:border-t-0 min-[880px]:border-l";

/** Kunci hari menurut waktu setempat, bukan UTC — batas harinya tengah malam lokal. */
function kunciHari(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * Berapa hari dalam sepekan terakhir yang punya catatan perubahan dimensi.
 *
 * Dipakai sebagai pengganti grafik XP harian: riwayat yang tersimpan hanya
 * nilai dimensi, bukan XP per hari, jadi angka yang bisa dipertanggungjawabkan
 * adalah jumlah harinya — bukan tinggi batang yang dikarang.
 */
function hariAktifSepekan(history: StatHistoryEntry[]) {
  const batas = new Set<string>();
  const acuan = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(acuan);
    d.setDate(d.getDate() - i);
    batas.add(kunciHari(d));
  }

  const aktif = new Set<string>();
  for (const entri of history) {
    const d = new Date(entri.created_at);
    if (Number.isNaN(d.getTime())) continue;
    const kunci = kunciHari(d);
    if (batas.has(kunci)) aktif.add(kunci);
  }
  return aktif.size;
}

export function PitaRingkasan({
  quests,
  history = [],
}: {
  quests?: Quest[];
  history?: StatHistoryEntry[];
}) {
  const me = useMe();
  const level = me.data.level;
  const { into, needed, percent } = levelProgress(me.data.xp);

  const daftar = quests ?? [];
  const angka = [
    {
      label: "Berjalan",
      judul: "Misi yang sedang berjalan",
      warna: "var(--color-arcana)",
      value: daftar.filter((q) => q.status === "active").length,
    },
    {
      label: "Menunggu",
      judul: "Misi yang hadiahnya menunggu diambil",
      warna: "var(--color-streak)",
      value: daftar.filter((q) => q.status === "completed").length,
    },
    {
      label: "Diklaim",
      judul: "Misi yang sudah diklaim hadiahnya",
      warna: "var(--color-karma)",
      value: daftar.filter((q) => q.status === "claimed").length,
    },
  ];

  const hariAktif = hariAktifSepekan(history);
  const terakhir = history[0]?.created_at;
  const sisa = Math.max(0, needed - into);

  return (
    <section className="anim-rise overflow-hidden rounded-2xl border border-line bg-surface/45">
      <div className="grid grid-cols-1 items-center min-[880px]:grid-cols-[auto_minmax(280px,1fr)_auto]">
        {/* Zona 1 — cincin level. */}
        <div className={ZONA_DASAR}>
          <div className="flex items-center gap-[15px]">
            <div
              role="img"
              aria-label={`Level ${level}`}
              className="relative grid h-[68px] w-[68px] shrink-0 place-items-center"
            >
              <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                {/* Jalur cincin diberi warna violet tipis, bukan abu-abu. Pada
                    level awal cincin kelabu membuat seluruh panel terbaca
                    seperti belum terisi, padahal isinya sudah benar. */}
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  strokeWidth="8"
                  style={{ stroke: "color-mix(in oklab, var(--color-arcana) 22%, transparent)" }}
                />
                {/* Digambar langsung pada nilai akhirnya — tanpa animasi — supaya
                    angkanya benar sejak gambar pertama. */}
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="url(#pitaLvl)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 44}
                  strokeDashoffset={2 * Math.PI * 44 * (1 - percent / 100)}
                />
                {/* Penanda titik nol. Tanpa ini, akun yang XP-nya masih 0 hanya
                    memperlihatkan cincin kosong dan terbaca seperti galat. */}
                <circle cx="94" cy="50" r="5.5" fill="var(--color-arcana)" />

                <defs>
                  <linearGradient id="pitaLvl" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--color-arcana2)" />
                    <stop offset="100%" stopColor="var(--color-arcana)" />
                  </linearGradient>
                </defs>
              </svg>
              <span aria-hidden className="absolute inset-[7px] rounded-full bg-surface2" />
              <span className="relative text-[27px] leading-none font-medium tracking-[-.03em] text-white">
                {level}
              </span>
            </div>

            <div className="min-w-0">
              <strong className="block text-[13px] font-medium text-white">Level {level}</strong>
              <span className="mt-0.5 block text-[11px] text-mist">
                <Term name="xp">{formatNumber(me.data.xp)} XP</Term> sepanjang masa
              </span>
            </div>
          </div>
        </div>

        {/* Zona 2 — penggaris XP menuju level berikutnya. */}
        <div className={`${ZONA_DASAR} ${ZONA_TENGAH}`} data-tour="level">
          <div className="mb-3.5 flex items-baseline justify-between gap-3.5">
            <p className="text-[10px] font-semibold tracking-[.14em] text-mist uppercase">
              Progres level
            </p>
            <b className="text-[13px] font-medium text-mist">
              <em className="font-medium text-white not-italic">{formatNumber(into)}</em> /{" "}
              {formatNumber(needed)} XP
            </b>
          </div>

          <div
            role="progressbar"
            aria-valuenow={Math.round(percent)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${formatNumber(into)} dari ${formatNumber(needed)} XP, ${Math.round(percent)} persen`}
            className="relative h-[30px]"
          >
            {/* Jalur bilah juga diberi warna dasar violet tipis: pada 0 XP jalur
                yang hitam membuat penggarisnya terbaca seperti belum digambar. */}
            <span
              className="absolute inset-x-0 top-[10px] h-2 rounded-[4px]"
              style={{
                backgroundColor: "color-mix(in oklab, var(--color-arcana) 16%, var(--color-void2))",
              }}
            />
            <span
              className="absolute top-[10px] left-0 h-2 rounded-[4px] bg-arcana"
              style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
            />

            {[25, 50, 75].map((posisi) => (
              <span
                key={posisi}
                aria-hidden
                className="absolute top-[10px] h-2 w-px bg-white/20"
                style={{ left: `${posisi}%` }}
              />
            ))}

            {/* Penanda posisi. Dibuat cukup besar supaya tetap terbaca saat
                progresnya 0 — tanpa penanda, jalur kosong terlihat seperti rusak. */}
            <span
              aria-hidden
              className="absolute top-[7px] h-3.5 w-[5px] -translate-x-1/2 rounded-full bg-white ring-2 ring-arcana"
              style={{ left: `${Math.max(0, Math.min(100, percent))}%` }}
            />

            {[0, 25, 50, 75, 100].map((posisi, i) => (
              <span
                key={posisi}
                aria-hidden
                className="absolute top-[22px] text-[10.5px] tracking-[.02em] text-mist"
                style={{
                  left: `${posisi}%`,
                  transform: i === 0 ? "none" : i === 4 ? "translateX(-100%)" : "translateX(-50%)",
                }}
              >
                {formatNumber((needed * posisi) / 100)}
              </span>
            ))}
          </div>
        </div>

        {/* Zona 3 — tiga angka misi. */}
        <div className={`${ZONA_DASAR} ${ZONA_AKHIR}`} data-tour="ringkasan">
          <dl className="grid grid-cols-3 gap-x-6">
            {angka.map((item) => (
              <div key={item.label} className="min-w-0">
                <dt
                  title={item.judul}
                  className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[.1em] text-mist uppercase"
                >
                  <span
                    aria-hidden
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.warna }}
                  />
                  <span className="truncate">{item.label}</span>
                </dt>
                <dd className="mt-1.5 text-xl leading-none font-medium text-white tabular-nums">
                  {quests ? item.value : "—"}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Ticker — keadaan hari ini, satu baris, dipisah garis rambut. */}
      <div className="grid grid-cols-2 border-t border-line px-5 min-[880px]:flex min-[880px]:flex-wrap min-[880px]:items-center min-[880px]:px-6">
        <span className="py-2.5 text-[11px] text-mist min-[880px]:border-r min-[880px]:border-line min-[880px]:pr-4">
          <b className="font-medium text-white">{formatNumber(sisa)}</b> XP lagi menuju level{" "}
          {level + 1}
        </span>
        <span className="border-l border-line py-2.5 pl-3.5 text-[11px] text-mist min-[880px]:border-l-0 min-[880px]:pl-4">
          <b className="font-medium text-white">{hariAktif}</b> hari aktif dalam sepekan
        </span>
        {terakhir ? (
          <span className="border-t border-line py-2.5 text-[11px] text-mist min-[880px]:border-t-0 min-[880px]:border-l min-[880px]:border-line min-[880px]:pl-4">
            dimensi terakhir naik <b className="font-medium text-white">{relativeTime(terakhir)}</b>
          </span>
        ) : null}
      </div>
    </section>
  );
}
