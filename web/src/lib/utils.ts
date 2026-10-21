import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Gabungkan kelas Tailwind dengan aman. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Aturan level Arutha (sama persis dengan backend):
 * level 1 mulai dari 0 XP, naik ke level 2 butuh 750 XP, dan setiap
 * kenaikan berikutnya bertambah 250 XP (750 → 1.000 → 1.250 → …).
 * Tujuannya supaya kemajuan terasa berarti tapi tetap terlihat.
 */
export const XP_LEVEL_PERTAMA = 750;
export const XP_TAMBAH_PER_LEVEL = 250;

/** XP yang harus dikumpulkan untuk naik DARI level ini ke level berikutnya. */
export function xpNaikLevel(level: number) {
  return XP_LEVEL_PERTAMA + XP_TAMBAH_PER_LEVEL * (Math.max(1, level) - 1);
}

/** Total XP yang dibutuhkan untuk MENCAPAI level tertentu. */
export function xpUntukLevel(level: number) {
  if (level <= 1) return 0;
  const n = level - 1; // berapa kali sudah naik level
  return XP_LEVEL_PERTAMA * n + (XP_TAMBAH_PER_LEVEL * n * (n - 1)) / 2;
}

/** Level dihitung dari total XP. */
export function levelForXP(xp: number) {
  const aman = Math.max(0, xp);
  let level = 1;
  while (xpUntukLevel(level + 1) <= aman) level++;
  return level;
}

/** Kemajuan menuju level berikutnya. */
export function levelProgress(xp: number) {
  const aman = Math.max(0, xp);
  const level = levelForXP(aman);
  const into = aman - xpUntukLevel(level);
  const needed = xpNaikLevel(level);
  return { level, into, needed, percent: (into / needed) * 100 };
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatDate(iso?: string | null) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(iso?: string | null) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** Waktu relatif sederhana dalam bahasa Indonesia. */
export function relativeTime(iso?: string | null) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const diff = Date.now() - date.getTime();
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return "baru saja";
  if (diff < hour) return `${Math.floor(diff / minute)} menit lalu`;
  if (diff < day) return `${Math.floor(diff / hour)} jam lalu`;
  if (diff < 30 * day) return `${Math.floor(diff / day)} hari lalu`;
  return formatDate(iso);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function initials(name: string) {
  const clean = name.trim();
  if (!clean) return "AR";
  const parts = clean.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
