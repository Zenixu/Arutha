// Penjelasan singkat istilah "RPG" Arutha untuk tooltip di dalam halaman
// (lihat komponen <Term/>). Istilah tematik tetap dipakai demi rasa "game",
// tetapi selalu bisa dibuka artinya sekali sentuh.
//
// Kamus lengkap yang dibaca pengguna ada di Kodex bagian Istilah (datanya dari
// backend, `content/data/codex.json`), supaya hanya ada satu daftar istilah
// yang perlu dirawat. Berkas ini hanya memuat istilah yang benar-benar muncul
// sebagai kata di antarmuka.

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
