// Tipe data Arutha — mengikuti kontrak JSON dari backend Go.

/** Lima dimensi kehidupan. */
export type Dimension = "jiwa" | "raga" | "harta" | "ilmu" | "karma";

/** Jenis misi. */
export type QuestType = "daily" | "weekly" | "monthly" | "special";

/** Status misi: aktif → selesai → diklaim. */
export type QuestStatus = "active" | "completed" | "claimed";

export type Role = "user" | "admin";

export interface User {
  id: string;
  username: string;
  email: string;
  role: Role;
  level: number;
  xp: number;
  streak: number;
}

/** Nilai lima dimensi karakter (0–100). */
export interface CharacterStats {
  jiwa: number;
  raga: number;
  harta: number;
  ilmu: number;
  karma: number;
}

/** Data pengguna + profil karakter (respons GET /me). */
export interface Me extends User {
  character: CharacterStats;
  /** Apakah streak hari ini sudah diklaim (dihitung server, zona waktu UTC). */
  streak_claimed_today: boolean;
}

export interface Quest {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  type: QuestType;
  dimension: Dimension | null;
  xp_reward: number;
  status: QuestStatus;
  completed_at: string | null;
  created_at: string;
}

export interface StatHistoryEntry {
  id: string;
  user_id: string;
  dimension: Dimension;
  value: number;
  created_at: string;
}

export interface AuthPayload {
  access_token: string;
  refresh_token: string;
  user: User;
}

export const DIMENSIONS: Dimension[] = ["jiwa", "raga", "harta", "ilmu", "karma"];

export const DIMENSION_LABEL: Record<Dimension, string> = {
  jiwa: "JIWA",
  raga: "RAGA",
  harta: "HARTA",
  ilmu: "ILMU",
  karma: "KARMA",
};

export const DIMENSION_DESC: Record<Dimension, string> = {
  jiwa: "Kesehatan mental, emosi, dan ketenangan batin.",
  raga: "Kesehatan fisik, olahraga, tidur, dan energi tubuh.",
  harta: "Keuangan, tabungan, dan kemandirian ekonomi.",
  ilmu: "Pengetahuan, keterampilan, dan pembelajaran.",
  karma: "Kebaikan, hubungan sosial, dan kontribusi ke sekitar.",
};

export const QUEST_TYPES: { value: QuestType; label: string; hint: string }[] = [
  { value: "daily", label: "Daily", hint: "Misi harian" },
  { value: "weekly", label: "Weekly", hint: "Misi mingguan" },
  { value: "monthly", label: "Monthly", hint: "Misi bulanan" },
  { value: "special", label: "Spesial", hint: "Misi khusus / acara" },
];

export const QUEST_STATUS_LABEL: Record<QuestStatus, string> = {
  active: "Berjalan",
  completed: "Selesai",
  claimed: "Diklaim",
};
