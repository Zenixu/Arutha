"use client";

import type {
  AiStatus,
  CharacterStats,
  ChatLog,
  ChatReply,
  ChatTurn,
  CompanionMode,
  CompleteQuestResult,
  Me,
  MentalCheck,
  Quest,
  QuestType,
  RefreshQuestsResult,
  StatHistoryEntry,
  User,
} from "./types";

/** Error dari API (dipakai di sisi klien). */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Panggil API lewat route handler Next (`/api/*`).
 * Token JWT tidak pernah menyentuh browser — dititipkan lewat cookie httpOnly.
 */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    credentials: "same-origin",
  });

  const data = (res.status === 204 ? null : await res.json().catch(() => null)) as
    | { error?: string }
    | null;

  if (!res.ok) {
    throw new ApiError(res.status, data?.error ?? "Terjadi kesalahan, coba lagi.");
  }
  return data as T;
}

export const api = {
  register: (body: { username: string; email: string; password: string }) =>
    request<{ user: User }>("/auth/register", { method: "POST", body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    request<{ user: User }>("/auth/login", { method: "POST", body: JSON.stringify(body) }),

  logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),

  me: () => request<Me>("/me"),

  updateMe: (body: { username: string }) =>
    request<{ id: string; username: string }>("/me", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  quests: (type?: QuestType) =>
    request<{ quests: Quest[] | null }>(`/quests${type ? `?type=${type}` : ""}`),

  completeQuest: (id: string, proof?: string) =>
    request<CompleteQuestResult>(`/quests/${id}/complete`, {
      method: "POST",
      body: JSON.stringify({ proof: proof ?? "" }),
    }),

  /** Minta AI menyusun misi baru sesuai kondisi karakter. */
  refreshQuests: (body: { count?: number; types?: QuestType[] }) =>
    request<RefreshQuestsResult>("/quests/refresh", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  claimQuest: (id: string) =>
    request<{ quest: Quest; user: { xp: number; level: number } }>(
      `/quests/${id}/claim`,
      { method: "POST" },
    ),

  claimStreak: () =>
    request<{ streak: number; last_active: string }>("/streak/claim", { method: "POST" }),

  stats: () => request<CharacterStats>("/stats"),

  statsHistory: (limit = 30) =>
    request<{ history: StatHistoryEntry[] | null }>(`/stats/history?limit=${limit}`),

  /** Ngobrol dengan The Arbiter / Soul Guard — seluruh AI dijalankan di server. */
  chat: (body: { mode: CompanionMode; message: string; history: ChatTurn[] }) =>
    request<ChatReply>("/ai/chat", { method: "POST", body: JSON.stringify(body) }),

  aiHistory: (limit = 20) =>
    request<{ history: ChatLog[] | null }>(`/ai/history?limit=${limit}`),

  mentalCheck: (body: { mood: string; note: string }) =>
    request<MentalCheck>("/ai/mental-check", { method: "POST", body: JSON.stringify(body) }),

  aiStatus: () => request<AiStatus>("/ai/status"),
};
