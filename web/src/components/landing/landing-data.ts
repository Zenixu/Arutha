/**
 * Data contoh landing Arutha — port dari preview artifact
 * `arutha-landing-redesign`. Angka-angkanya contoh tampilan, bukan data
 * pengguna. Kartu tarot murni motif garis SVG dengan nama Inggris; tidak ada
 * foto kartu di landing ini.
 */

export interface DimensiContoh {
  key: string;
  color: string;
  value: number;
  level: number;
  desc: string;
  detail: string;
  quests: [string, number][];
  /** Isi <svg> (path/circle) ikon garis dimensi. */
  icon: string;
}

export const DIMS: DimensiContoh[] = [
  {
    key: "JIWA",
    color: "#a99bc9",
    value: 78,
    level: 14,
    desc: "Ketenangan batin & refleksi diri.",
    detail:
      "Bagian dalam dirimu tetap tenang: ibadah terjaga, pikiran jernih, hati nggak mudah goyah.",
    quests: [
      ["Meditasi / dzikir 10 menit", 30],
      ["Jurnal syukur 3 hal", 25],
      ["Sholat tepat waktu", 40],
    ],
    icon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  },
  {
    key: "RAGA",
    color: "#8fb3a2",
    value: 64,
    level: 11,
    desc: "Tubuh kuat, tidur cukup, gerak tiap hari.",
    detail:
      "Fondasi fisikmu: gerak harian, tidur cukup, makan lebih sadar — tanpa harus jadi atlet.",
    quests: [
      ["Jalan kaki 20 menit", 35],
      ["Tidur sebelum 22.30", 30],
      ["Push-up 3 set", 40],
    ],
    icon:
      '<path d="M12 21s-7.5-4.6-9.3-9A5.2 5.2 0 0 1 12 6.4 5.2 5.2 0 0 1 21.3 12C19.5 16.4 12 21 12 21z"/>',
  },
  {
    key: "HARTA",
    color: "#c6a463",
    value: 52,
    level: 9,
    desc: "Keuangan rapi & tabungan bertumbuh.",
    detail:
      "Hubunganmu dengan uang: mencatat, menyisihkan, menabung sedikit demi sedikit.",
    quests: [
      ["Catat semua pengeluaran", 25],
      ["Sisihkan Rp10.000", 35],
      ["Review budget mingguan", 30],
    ],
    icon:
      '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M15 9.2c-.6-.9-1.7-1.2-3-1.2-1.7 0-3 .9-3 2.1 0 2.8 6 1.4 6 3.9 0 1.2-1.3 2-3 2-1.4 0-2.6-.5-3.2-1.4"/>',
  },
  {
    key: "ILMU",
    color: "#8aa3bf",
    value: 86,
    level: 16,
    desc: "Belajar & skill yang terus bertambah.",
    detail:
      "Bertumbuh secara intelektual: membaca, skill baru, mengasah yang sudah kamu punya.",
    quests: [
      ["Baca buku 15 menit", 30],
      ["Latihan skill 25 menit", 45],
      ["Tulis ringkasan belajar", 25],
    ],
    icon:
      '<path d="M4 19.5V6a2 2 0 0 1 2-2h13v13.5H6.5A2.5 2.5 0 0 0 4 20z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H19"/>',
  },
  {
    key: "KARMA",
    color: "#c09a8a",
    value: 70,
    level: 12,
    desc: "Kebaikan & dampak baik untuk orang lain.",
    detail:
      "Jejak baikmu: membantu orang lain, menjaga relasi, memberi manfaat sekecil apa pun.",
    quests: [
      ["Bantu satu orang hari ini", 40],
      ["Hubungi orang tua / teman lama", 25],
      ["Sedekah seikhlasnya", 35],
    ],
    icon:
      '<path d="M7 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/><path d="M2.5 20c.6-3 2.4-4.5 4.5-4.5S10.9 17 11.5 20"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M17.8 15.7c2 .3 3.3 1.8 3.7 4.3"/>',
  },
];

export interface QuestContoh {
  dim: string;
  color: string;
  name: string;
  xp: number;
}

export const QUESTS: QuestContoh[] = [
  { dim: "RAGA", color: "#8fb3a2", name: "Jalan kaki 20 menit", xp: 35 },
  { dim: "ILMU", color: "#8aa3bf", name: "Baca buku 15 menit", xp: 30 },
  { dim: "JIWA", color: "#a99bc9", name: "Jurnal syukur 3 hal", xp: 25 },
  { dim: "KARMA", color: "#c09a8a", name: "Bantu satu orang hari ini", xp: 40 },
];

export const LANGKAH = [
  {
    num: "01",
    title: "Buat karaktermu",
    desc: "Daftar, beri nama, tentukan titik awalmu. Dua menit, beres.",
  },
  {
    num: "02",
    title: "Selesaikan quest kecil",
    desc: "Jalan 20 menit, baca 15 menit, catat pengeluaran. Kecil, tapi tiap hari.",
  },
  {
    num: "03",
    title: "Naik level",
    desc: "XP terkumpul, radar lima dimensimu melebar. Progresmu akhirnya kelihatan.",
  },
];

/** Satu kartu Major Arcana: angka Romawi, nama Inggris, aksen, motif garis. */
export interface TarotArcana {
  num: string;
  name: string;
  accent: string;
  /** Isi <svg> motif kartu. */
  motif: string;
}

export const TAROT: TarotArcana[] = [
  [
    "0",
    "The Fool",
    "#c6a463",
    '<circle cx="47" cy="13" r="6"/><path d="M47 2v3M58 13h-3M55 5l-2 2M39 5l2 2"/><circle cx="26" cy="20" r="4"/><path d="M26 24v11l-7 9M26 35l8 5M26 28l-9-5M26 28l9-7"/><path d="M4 58h26l7-15 7 15h16"/>',
  ],
  [
    "I",
    "The Magician",
    "#a99bc9",
    '<path d="M32 18c-6-8-18-8-18 0s12 8 18 0c6-8 18-8 18 0s-12 8-18 0z"/><path d="M16 54L42 32"/><path d="M42 32l7-7M45 21l7 7M49 25l3-3"/><path d="M12 40h13l-2.5 9h-8z"/><path d="M18.5 49v7M12 59h13"/>',
  ],
  [
    "II",
    "The High Priestess",
    "#8aa3bf",
    '<path d="M14 8v48M50 8v48M8 8h12M44 8h12M8 56h12M44 56h12"/><path d="M39 19a12 12 0 1 0 7 20A14 14 0 0 1 39 19z"/><circle cx="32" cy="52" r="1.6" fill="currentColor" stroke="none"/>',
  ],
  [
    "III",
    "The Empress",
    "#8fb3a2",
    '<path d="M13 27l6-13 9 10 4-14 4 14 9-10 6 13z"/><path d="M13 34h38"/><path d="M32 57s-11-6.8-11-13.2A6 6 0 0 1 32 40a6 6 0 0 1 11 3.8C43 50.2 32 57 32 57z"/>',
  ],
  [
    "IV",
    "The Emperor",
    "#c09a8a",
    '<path d="M16 25V11h8v7h16v-7h8v14z"/><path d="M13 25h38"/><path d="M32 33l14 4v10c0 9-6 14.5-14 18.5C24 61.5 18 56 18 47V37z"/><path d="M32 41v15M25 48.5h14"/>',
  ],
  [
    "V",
    "The Hierophant",
    "#c6a463",
    '<path d="M32 5v27M23 10h18M25.5 17h13M28 24h8"/><circle cx="19" cy="43" r="6"/><path d="M23.5 47.5L36 60M31 55h6M35 59v-5"/><circle cx="45" cy="43" r="6"/><path d="M40.5 47.5L28 60M33 55h-6M29 59v-5"/>',
  ],
  [
    "VI",
    "The Lovers",
    "#c09a8a",
    '<circle cx="32" cy="12" r="5"/><path d="M32 2v3M19 5l2 3M45 5l-2 3"/><path d="M23 53S11 45.6 11 37.8A6.8 6.8 0 0 1 23 34a6.8 6.8 0 0 1 12 3.8C35 45.6 23 53 23 53z"/><path d="M43 55s-9.5-5.9-9.5-12A5.3 5.3 0 0 1 43 39.6a5.3 5.3 0 0 1 9.5 3.4C52.5 49.1 43 55 43 55z"/>',
  ],
  [
    "VII",
    "The Chariot",
    "#8aa3bf",
    '<path d="M11 23a21 13 0 0 1 42 0"/><path d="M17 23v13h30V23"/><path d="M32 11l1.7 3.6L37.5 16l-3.8 1.4L32 21l-1.7-3.6L26.5 16l3.8-1.4z"/><circle cx="20" cy="47" r="7.5"/><circle cx="44" cy="47" r="7.5"/><path d="M20 39.5v15M12.5 47h15M44 39.5v15M36.5 47h15"/>',
  ],
  [
    "VIII",
    "Strength",
    "#c6a463",
    '<path d="M32 13c-4.5-6-13.5-6-13.5 0S27.5 19 32 13c4.5-6 13.5-6 13.5 0S36.5 19 32 13z"/><circle cx="32" cy="41" r="16" stroke-dasharray="3 4.5"/><circle cx="32" cy="41" r="9.5"/><circle cx="28.5" cy="39" r="1.2" fill="currentColor" stroke="none"/><circle cx="35.5" cy="39" r="1.2" fill="currentColor" stroke="none"/><path d="M29 45.5h6l-3 3.5z"/>',
  ],
  [
    "IX",
    "The Hermit",
    "#a99bc9",
    '<path d="M25 9h14M32 9v7"/><rect x="23" y="16" width="18" height="21" rx="3"/><path d="M32 21l2.2 4.8 5.3.7-3.9 3.6 1 5.2L32 32.8l-4.6 2.5 1-5.2-3.9-3.6 5.3-.7z"/><path d="M50 7v51M50 7c4.5 0 6.5 3 5.5 6.5"/><path d="M4 59l15-11 11 8 9-6 13 9"/>',
  ],
  [
    "X",
    "Wheel of Fortune",
    "#c6a463",
    '<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="7"/><path d="M32 12v13M32 39v13M12 32h13M39 32h13M17.9 17.9l9.2 9.2M46.1 17.9l-9.2 9.2M17.9 46.1l9.2-9.2M46.1 46.1l-9.2-9.2"/><circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none"/><circle cx="56" cy="8" r="1.6" fill="currentColor" stroke="none"/><circle cx="8" cy="56" r="1.6" fill="currentColor" stroke="none"/><circle cx="56" cy="56" r="1.6" fill="currentColor" stroke="none"/>',
  ],
  [
    "XI",
    "Justice",
    "#8aa3bf",
    '<circle cx="32" cy="7" r="3"/><path d="M32 10v38M21 58h22M32 48v10"/><path d="M11 15h42"/><path d="M11 15L5 30M11 15l6 15M4 30a7 4.5 0 0 0 14 0z"/><path d="M53 15l-6 15M53 15l6 15M46 30a7 4.5 0 0 0 14 0z"/>',
  ],
  [
    "XII",
    "The Hanged Man",
    "#8fb3a2",
    '<path d="M10 7h44M12 7v53"/><path d="M34 7v13"/><path d="M34 20l-9 9M34 20l8 8M34 29v11M34 33l-10 7M34 33l10 7"/><circle cx="34" cy="48" r="5.5"/><circle cx="34" cy="48" r="10" stroke-dasharray="2 4"/>',
  ],
  [
    "XIII",
    "Death",
    "#a99bc9",
    '<path d="M46 5C31 7 20 18 17 34c9-11 20-17 33-18-1-4.5-2.3-8-4-11z"/><path d="M19 32L45 59"/><path d="M12 50c-3-4-9-3-10 1 3 1 5 3 6 6 1-3 3-5 6-6-1-1-1.4-1-2-1z"/><path d="M8 57v5"/>',
  ],
  [
    "XIV",
    "Temperance",
    "#8fb3a2",
    '<path d="M32 4l5 9H27z"/><path d="M11 18h17l-3.2 12H14.2z"/><path d="M19.5 30v7M12 41h15"/><path d="M37 40h17l-3.2 12H40.2z"/><path d="M45.5 52v6M38 62h15"/><path d="M29 26c5 3 8 6 11 11" stroke-dasharray="2 4"/>',
  ],
  [
    "XV",
    "The Devil",
    "#c09a8a",
    '<path d="M19 23C12 21 8 14 9 7c5 5 11 6.5 16 5M45 23c7-2 11-9 10-16-5 5-11 6.5-16 5"/><path d="M32 57L16.5 27.5 48 39.5H16l31.5-12z"/><circle cx="27" cy="33" r="1.3" fill="currentColor" stroke="none"/><circle cx="37" cy="33" r="1.3" fill="currentColor" stroke="none"/>',
  ],
  [
    "XVI",
    "The Tower",
    "#c09a8a",
    '<path d="M23 59V27h17v32"/><path d="M20 27h23M23 27l-3.5-9h8l4 6 4-6h8L40 27"/><path d="M28.5 38h6v9h-6z"/><path d="M51 4L39 21h7.5L37 39l15-19h-8.5z"/><circle cx="13" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="10" cy="34" r="1.5" fill="currentColor" stroke="none"/>',
  ],
  [
    "XVII",
    "The Star",
    "#8aa3bf",
    '<path d="M32 6l4.2 13.8L49 13l-8.6 11.4L54 27l-13.6 2.6L47 42l-11.4-7.8L32 48l-3.6-13.8L17 42l6.6-12.4L10 27l13.6-2.6L15 13l12.8 6.8z"/><circle cx="9" cy="10" r="1.4" fill="currentColor" stroke="none"/><circle cx="56" cy="12" r="1.4" fill="currentColor" stroke="none"/><path d="M6 56c6-4.5 12 4.5 18 0s12 4.5 18 0 10 3 16 0"/>',
  ],
  [
    "XVIII",
    "The Moon",
    "#a99bc9",
    '<path d="M41 6a17 17 0 1 0 11 28A19 19 0 0 1 41 6z"/><path d="M9 59V39h9v20M46 59V39h9v20M6.5 39h14M43.5 39h14"/><circle cx="24" cy="30" r="1.4" fill="currentColor" stroke="none"/><circle cx="32" cy="38" r="1.4" fill="currentColor" stroke="none"/><circle cx="40" cy="30" r="1.4" fill="currentColor" stroke="none"/>',
  ],
  [
    "XIX",
    "The Sun",
    "#c6a463",
    '<circle cx="32" cy="27" r="12"/><circle cx="28" cy="25" r="1.3" fill="currentColor" stroke="none"/><circle cx="36" cy="25" r="1.3" fill="currentColor" stroke="none"/><path d="M27 32a6 5 0 0 0 10 0"/><path d="M32 7v5M32 42v5M12 27h5M47 27h5M17.9 12.9l3.5 3.5M42.6 37.6l3.5 3.5M46.1 12.9l-3.5 3.5M21.4 37.6l-3.5 3.5"/><circle cx="16" cy="54" r="4.5" stroke-dasharray="2.5 3"/><circle cx="48" cy="54" r="4.5" stroke-dasharray="2.5 3"/><path d="M16 58.5V63M48 58.5V63"/>',
  ],
  [
    "XX",
    "Judgement",
    "#c6a463",
    '<path d="M8 20h27l15-9v26L35 29H8z"/><path d="M35 29v20l13-4.5V33"/><path d="M41.5 35v9M37 39.5h9"/><path d="M12 9l3 5M24 6v6M36 4l-1 6"/><path d="M14 52c5-4 10 3 15 0s10 3 15 0"/>',
  ],
  [
    "XXI",
    "The World",
    "#8fb3a2",
    '<ellipse cx="32" cy="32" rx="19" ry="26" stroke-dasharray="4 5"/><circle cx="32" cy="18" r="4.5"/><path d="M32 22.5V37M32 27l-11-7M32 27l11-7M32 37l-9 13M32 37l10 11"/><path d="M24 31c5 4 11 4 16 0"/>',
  ],
].map(([num, name, accent, motif]): TarotArcana => ({ num, name, accent, motif }));
