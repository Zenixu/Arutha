import { cookies } from "next/headers";
import { ACCESS_COOKIE, API_URL } from "./session";
import type {
  AdminDashboard,
  AiStatus,
  CharacterStats,
  ChatLog,
  Codex,
  Leaderboard,
  LeaderboardCategory,
  Mailbox,
  Me,
  Quest,
  QuestType,
  StatHistoryEntry,
  TarotHariIni,
} from "./types";

/** Error dari backend Go saat dipanggil dari sisi server. */
export class ServerApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ServerApiError";
  }
}

/** Ambil access token dari cookie httpOnly. */
export async function getAccessToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(ACCESS_COOKIE)?.value ?? null;
}

/** GET ke backend Go memakai access token. */
export async function goGet<T>(path: string, token: string | null): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    cache: "no-store",
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new ServerApiError(res.status, data?.error ?? "Gagal memuat data dari server");
  }
  return (await res.json()) as T;
}

/** Profil pengguna + karakter. `null` bila belum masuk. */
export async function fetchMe(): Promise<Me | null> {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    return await goGet<Me>("/me", token);
  } catch {
    return null;
  }
}

/** Daftar misi pengguna (opsional difilter per jenis). */
export async function fetchQuests(type?: QuestType): Promise<Quest[]> {
  const token = await getAccessToken();
  if (!token) return [];
  try {
    const data = await goGet<{ quests: Quest[] | null }>(
      `/quests${type ? `?type=${type}` : ""}`,
      token,
    );
    return data.quests ?? [];
  } catch {
    return [];
  }
}

/** Nilai lima dimensi. */
export async function fetchStats(): Promise<CharacterStats | null> {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    return await goGet<CharacterStats>("/stats", token);
  } catch {
    return null;
  }
}

/** Riwayat perubahan stat (untuk grafik perkembangan). */
export async function fetchStatsHistory(limit = 30): Promise<StatHistoryEntry[]> {
  const token = await getAccessToken();
  if (!token) return [];
  try {
    const data = await goGet<{ history: StatHistoryEntry[] | null }>(
      `/stats/history?limit=${limit}`,
      token,
    );
    return data.history ?? [];
  } catch {
    return [];
  }
}

/** Riwayat obrolan dengan pendamping AI (terbaru lebih dulu). */
export async function fetchAiHistory(limit = 12): Promise<ChatLog[]> {
  const token = await getAccessToken();
  if (!token) return [];
  try {
    const data = await goGet<{ history: ChatLog[] | null }>(`/ai/history?limit=${limit}`, token);
    return data.history ?? [];
  } catch {
    return [];
  }
}

/** Keadaan mesin AI (penyedia, cache, batas waktu). */
export async function fetchAiStatus(): Promise<AiStatus | null> {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    return await goGet<AiStatus>("/ai/status", token);
  } catch {
    return null;
  }
}

/** Papan peringkat satu kategori (bawaan "level"). */
export async function fetchLeaderboard(
  kategori: LeaderboardCategory = "level",
): Promise<Leaderboard | null> {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    return await goGet<Leaderboard>(`/leaderboard?kategori=${kategori}`, token);
  } catch {
    return null;
  }
}

/** Kotak surat pengguna (surat terbaru di atas). */
export async function fetchMail(): Promise<Mailbox | null> {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    return await goGet<Mailbox>("/mail", token);
  } catch {
    return null;
  }
}

/** Kartu tarot hari ini (sama sepanjang hari, berganti esok hari). */
export async function fetchTarotHariIni(): Promise<TarotHariIni | null> {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    return await goGet<TarotHariIni>("/tarot/hari-ini", token);
  } catch {
    return null;
  }
}

/** Ringkasan dasbor admin (khusus admin). */
export async function fetchAdminRingkasan(): Promise<AdminDashboard | null> {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    return await goGet<AdminDashboard>("/admin/ringkasan", token);
  } catch {
    return null;
  }
}

/** Ensiklopedia dunia Arutha (data publik, tidak ada data pribadi). */
export async function fetchCodex(): Promise<Codex | null> {
  try {
    return await goGet<Codex>("/codex", null);
  } catch {
    return null;
  }
}
