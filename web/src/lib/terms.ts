// Glosarium istilah "RPG" Arutha.
// Istilah tematik dipertahankan demi rasa "game", tetapi selalu diberi
// penjelasan singkat berbahasa Indonesia (lihat tooltip <Term/>).

export interface GlossaryEntry {
  term: string;
  label: string;
  desc: string;
}

export const GLOSSARY: Record<string, GlossaryEntry> = {
  xp: {
    term: "XP",
    label: "Poin Pengalaman",
    desc: "Poin yang kamu dapat setiap menyelesaikan misi. Kumpulkan untuk naik level.",
  },
  level: {
    term: "Level",
    label: "Tingkat",
    desc: "Naik ke level 2 butuh 1.000 XP, lalu setiap level berikutnya bertambah 500 XP.",
  },
  streak: {
    term: "Streak",
    label: "Rentetan Hari",
    desc: "Jumlah hari berturut-turut kamu aktif. Satu hari bolong masih aman — rentetan baru kembali ke 0 setelah dua hari tidak aktif.",
  },
  daily: {
    term: "Daily",
    label: "Misi Harian",
    desc: "Misi yang bisa dikerjakan setiap hari.",
  },
  weekly: {
    term: "Weekly",
    label: "Misi Mingguan",
    desc: "Misi dengan target mingguan.",
  },
  monthly: {
    term: "Monthly",
    label: "Misi Bulanan",
    desc: "Misi jangka panjang yang diselesaikan dalam sebulan.",
  },
  special: {
    term: "Spesial",
    label: "Misi Khusus",
    desc: "Misi acara atau tantangan khusus dengan hadiah lebih besar.",
  },
  oracle: {
    term: "Oracle",
    label: "Pesan Harian",
    desc: "Pesan singkat berisi arahan atau renungan untuk hari ini.",
  },
  arbiter: {
    term: "The Arbiter",
    label: "Sang Penengah",
    desc: "Pendamping AI yang membantumu menyusun rencana dan menjawab pertanyaan.",
  },
  soulguard: {
    term: "Soul Guard",
    label: "Penjaga Jiwa",
    desc: "Pendamping AI yang menemanimu saat suasana hati sedang berat.",
  },
  codex: {
    term: "Codex",
    label: "Panduan & Ensiklopedia",
    desc: "Kumpulan penjelasan istilah, bakat, dan aturan di dalam Arutha.",
  },
  ascension: {
    term: "Ascension Phase",
    label: "Fase Kenaikan",
    desc: "Tahap ketika karakter berkembang ke tingkatan berikutnya.",
  },
  decay: {
    term: "Decay",
    label: "Peluruhan",
    desc: "Penurunan nilai dimensi bila lama tidak aktif — pengingat agar tetap konsisten.",
  },
  talent: {
    term: "Talent",
    label: "Bakat",
    desc: "Bonus khusus yang terbuka saat syarat tertentu terpenuhi.",
  },
  archetype: {
    term: "Archetype",
    label: "Arketipe",
    desc: "Tipe karakter hasil analisis kebiasaan dan jawaban onboarding.",
  },
  dimension: {
    term: "Dimensi",
    label: "Aspek Kehidupan",
    desc: "Lima aspek yang dinilai: JIWA, RAGA, HARTA, ILMU, dan KARMA.",
  },
};

/** Cari entri glosarium berdasarkan kunci. */
export function glossary(key: string): GlossaryEntry | undefined {
  return GLOSSARY[key];
}
