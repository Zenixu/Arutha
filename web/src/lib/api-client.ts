"use client";

import { keWebp } from "./gambar";
import { NATIVE, NATIVE_API_URL } from "./platform";
import { ambilAccessToken, ambilRefreshToken, hapusToken, simpanToken } from "./token-store";
import type {
  AdminCariPengguna,
  AdminDaftarMisi,
  AdminDaftarPengajuan,
  AdminDaftarTindakan,
  AdminDashboard,
  AdminHasilXP,
  AdminMisiBody,
  CharacterStats,
  ChatLog,
  ChatReply,
  ChatTurn,
  Codex,
  CompanionMode,
  CompleteQuestResult,
  DaftarMisiSpesialPengguna,
  HalamanTutorial,
  Leaderboard,
  LeaderboardCategory,
  Mailbox,
  Me,
  MentalCheck,
  NameChangeQuota,
  OnboardingAnswer,
  OnboardingFollowUp,
  OnboardingQuestions,
  OnboardingResult,
  PenggunaAdmin,
  Quest,
  QuestType,
  QuestVerdict,
  RefreshQuestsResult,
  StatHistoryEntry,
  TalentState,
  TarotHariIni,
  TutorialPerHalaman,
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

/** Balasan autentikasi dari API Go (memuat pasangan token). */
interface AuthResult {
  user: User;
  access_token?: string;
  refresh_token?: string;
}

let penyegaran: Promise<boolean> | null = null;

/**
 * Perbarui access token di perangkat Android (rotasi refresh token).
 * Di web hal ini tidak perlu: proksi Next yang mengurusnya di sisi server.
 */
async function segarkanTokenNative(): Promise<boolean> {
  if (penyegaran) return penyegaran;

  penyegaran = (async () => {
    try {
      const refresh = await ambilRefreshToken();
      if (!refresh) return false;

      const res = await fetch(`${NATIVE_API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
      });
      if (!res.ok) {
        await hapusToken();
        return false;
      }

      const data = (await res.json()) as AuthResult;
      if (!data.access_token || !data.refresh_token) return false;

      await simpanToken({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      });
      return true;
    } catch {
      return false;
    } finally {
      penyegaran = null;
    }
  })();

  return penyegaran;
}

/**
 * Panggil API Go.
 *
 * - **Web**: lewat route handler Next (`/api/*`). Token JWT tidak pernah
 *   menyentuh browser — dititipkan lewat cookie httpOnly.
 * - **Android**: langsung ke API Go dengan header `Authorization: Bearer`,
 *   token tersimpan di penyimpanan privat aplikasi (lihat `token-store.ts`).
 */
async function request<T>(path: string, init?: RequestInit, bolehUlang = true): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((init?.headers as Record<string, string> | undefined) ?? {}),
  };

  if (NATIVE) {
    const token = await ambilAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(NATIVE ? `${NATIVE_API_URL}${path}` : `/api${path}`, {
    ...init,
    headers,
    credentials: NATIVE ? "omit" : "same-origin",
  });

  // Access token kedaluwarsa → segarkan sekali lalu ulangi permintaan.
  if (NATIVE && res.status === 401 && bolehUlang && path !== "/auth/refresh") {
    if (await segarkanTokenNative()) return request<T>(path, init, false);
  }

  const data = (res.status === 204 ? null : await res.json().catch(() => null)) as
    | { error?: string }
    | null;

  if (!res.ok) {
    throw new ApiError(res.status, data?.error ?? "Terjadi kesalahan, coba lagi.");
  }
  return data as T;
}

/** Simpan token hasil masuk/daftar bila berjalan di Android. */
async function simpanBilaNative(data: AuthResult): Promise<{ user: User }> {
  if (NATIVE && data.access_token && data.refresh_token) {
    await simpanToken({ access_token: data.access_token, refresh_token: data.refresh_token });
  }
  return { user: data.user };
}

export const api = {
  register: async (body: {
    name: string;
    email: string;
    password: string;
    birth_date: string;
  }) =>
    simpanBilaNative(
      await request<AuthResult>("/auth/register", { method: "POST", body: JSON.stringify(body) }),
    ),

  login: async (body: { email: string; password: string }) =>
    simpanBilaNative(
      await request<AuthResult>("/auth/login", { method: "POST", body: JSON.stringify(body) }),
    ),

  /**
   * Masuk/daftar dengan Google.
   *
   * `credential` adalah ID token dari Google Identity Services. Server Go yang
   * memverifikasinya ke Google, jadi token itu tidak pernah dipercaya begitu
   * saja oleh aplikasi ini.
   */
  googleLogin: async (credential: string) =>
    simpanBilaNative(
      await request<AuthResult>("/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential }),
      }),
    ),

  /** Minta tautan pemulihan kata sandi lewat email. */
  forgotPassword: (email: string) =>
    request<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  /** Buat kata sandi baru menggunakan token pemulihan dari email. */
  resetPassword: (body: { token: string; new_password: string }) =>
    request<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Ambil 10 pertanyaan perkenalan + rasi bintang dari tanggal lahir. */
  onboardingQuestions: (birthDate: string) =>
    request<OnboardingQuestions>("/onboarding/questions", {
      method: "POST",
      body: JSON.stringify({ birth_date: birthDate }),
    }),

  /**
   * Minta 5 pertanyaan lanjutan yang dibuat AI dari jawaban 10 pertanyaan baku.
   *
   * Balasannya selalu berisi 5 pertanyaan: bila AI tidak tersedia, server
   * memakai daftar cadangannya sendiri — jadi perkenalan tidak pernah berhenti
   * di langkah ini.
   */
  onboardingFollowUp: (body: {
    name: string;
    birth_date: string;
    answers: OnboardingAnswer[];
  }) =>
    request<OnboardingFollowUp>("/onboarding/follow-up", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Selesaikan perkenalan: server menentukan arketipe & dimensi awal lewat AI. */
  analyzeOnboarding: (body: {
    name: string;
    birth_date: string;
    answers: OnboardingAnswer[];
  }) =>
    request<OnboardingResult>("/onboarding/analyze", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  logout: async () => {
    try {
      if (NATIVE) {
        const refresh = await ambilRefreshToken();
        return await request<{ message: string }>("/auth/logout", {
          method: "POST",
          body: JSON.stringify({ refresh_token: refresh ?? "" }),
        });
      }
      return await request<{ message: string }>("/auth/logout", { method: "POST" });
    } finally {
      if (NATIVE) await hapusToken();
    }
  },

  streamNotifikasi: async (signal: AbortSignal, onEvent: (event: { jenis: string }) => void) => {
    const headers: Record<string, string> = { Accept: "text/event-stream" };
    if (NATIVE) {
      const token = await ambilAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(NATIVE ? `${NATIVE_API_URL}/notifikasi/stream` : "/api/notifikasi/stream", {
      headers,
      credentials: NATIVE ? "omit" : "same-origin",
      signal,
    });
    if (!response.ok || !response.body) throw new ApiError(response.status, "Sambungan notifikasi gagal.");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const records = buffer.split("\n\n");
      buffer = records.pop() ?? "";
      for (const record of records) {
        const data = record.split("\n").find((line) => line.startsWith("data: "))?.slice(6);
        if (data) onEvent(JSON.parse(data) as { jenis: string });
      }
    }
  },
  me: () => request<Me>("/me"),

  /**
   * Tandai tutorial SATU halaman sudah selesai (dijalani maupun dilewati).
   *
   * Setiap halaman punya tutorialnya sendiri, jadi penandanya menyebut halaman
   * yang mana. Halaman yang tidak dikenal diabaikan server (dianggap dashboard).
   */
  selesaikanTutorial: (halaman: HalamanTutorial) =>
    request<{ tutorial_done: boolean; tutorial: TutorialPerHalaman }>("/me/tutorial", {
      method: "POST",
      body: JSON.stringify({ halaman }),
    }),

  /**
   * Ubah pegangan (username) akun.
   *
   * Nama panggilan tidak diubah lewat sini — jumlah pergantiannya dibatasi
   * 3 kali per 7 hari, jadi ia punya jalur sendiri: `gantiNama`.
   */
  updateMe: (body: { username: string }) =>
    request<{ id: string; name: string; username: string }>("/me", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  /** Ganti nama panggilan (batas 3 kali per 7 hari, ditegakkan di server). */
  gantiNama: (name: string) =>
    request<{ name: string; name_change: NameChangeQuota; message: string }>("/me/name", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  /** Ubah kata sandi akun pengguna terautentikasi. */
  gantiKataSandi: (body: { old_password?: string; new_password: string }) =>
    request<{ message: string }>("/me/password", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /**
   * Ubah bio dan/atau foto profil karakter.
   *
   * Keduanya opsional dan hanya yang dikirim yang berubah. Mengirim teks kosong
   * berarti mengosongkannya — begitulah cara menghapus foto profil.
   */
  updateProfil: (body: { bio?: string; avatar_url?: string }) =>
    request<{ bio: string; avatar_url: string; message: string }>("/me/profil", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  /**
   * Baca gambar unggahan dengan token Android; elemen <img> tidak dapat
   * menyisipkan header Authorization sendiri.
   */
  ambilGambar: async (path: string) => {
    const kirim = async () => {
      const headers: Record<string, string> = {};
      if (NATIVE) {
        const token = await ambilAccessToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      return fetch(NATIVE ? `${NATIVE_API_URL}${path}` : `/api${path}`, {
        headers,
        credentials: NATIVE ? "omit" : "same-origin",
      });
    };

    let res = await kirim();
    if (NATIVE && res.status === 401 && (await segarkanTokenNative())) res = await kirim();
    if (!res.ok) throw new ApiError(res.status, "Foto profil tidak dapat dimuat.");
    return URL.createObjectURL(await res.blob());
  },

  /**
   * Unggah satu gambar bukti misi (opsional).
   *
   * Gambarnya diubah ke WebP lebih dulu supaya unggahannya ringan (lihat
   * `keWebp`). `Content-Type` sengaja tidak diisi manual: browser yang
   * menuliskannya lengkap dengan batas multipart. Menyetelnya sendiri membuat
   * berkasnya tidak terbaca di server.
   */
  unggahGambar: async (file: File) => {
    const form = new FormData();
    form.append("file", await keWebp(file));

    const headers: Record<string, string> = {};
    if (NATIVE) {
      const token = await ambilAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(NATIVE ? `${NATIVE_API_URL}/uploads` : "/api/uploads", {
      method: "POST",
      headers,
      body: form,
      credentials: NATIVE ? "omit" : "same-origin",
    });
    const data = (await res.json().catch(() => null)) as
      | { url?: string; error?: string }
      | null;
    if (!res.ok || !data?.url) {
      throw new ApiError(res.status, data?.error ?? "Gagal mengunggah gambar.");
    }
    return { url: data.url };
  },

  quests: (type?: QuestType) =>
    request<{ quests: Quest[] | null }>(`/quests${type ? `?type=${type}` : ""}`),

  /**
   * Selesaikan misi dengan bukti pengerjaan.
   *
   * Catatan (`proof`) wajib diisi. Bila The Arbiter menilai catatannya tidak
   * menggambarkan misi, server menjawab 422 dan misi tetap berjalan — pesan
   * penolakannya diambil dari galat agar bisa ditampilkan apa adanya.
   */
  completeQuest: (id: string, proof: string, proofImageUrl?: string) =>
    request<CompleteQuestResult>(`/quests/${id}/complete`, {
      method: "POST",
      body: JSON.stringify({ proof, proof_image_url: proofImageUrl ?? "" }),
    }),

  /**
   * Minta AI menyusun misi baru sesuai kondisi karakter. Bila `jenis` diisi,
   * AI menulis SATU misi jenis itu sesuai `tujuan`/`durasi_hari` (panel buat
   * misi), bukan tiga misi bebas seperti tombol lama.
   */
  refreshQuests: (body: {
    count?: number;
    types?: QuestType[];
    jenis?: "daily" | "weekly" | "monthly";
    tujuan?: string;
    durasi_hari?: number;
  }) =>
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

  /** Papan peringkat satu kategori (bawaan "level"). */
  leaderboard: (kategori: LeaderboardCategory = "level", batas = 20) =>
    request<Leaderboard>(`/leaderboard?kategori=${kategori}&batas=${batas}`),

  /** Kotak surat pengguna. */
  mail: () => request<Mailbox>("/mail"),

  /**
   * Keadaan kartu tarot hari ini.
   *
   * Sebelum dibuka, server hanya mengirim `terbuka: false` — isi kartunya
   * sengaja tidak ikut, supaya kartunya benar-benar baru terbaca saat pengguna
   * menekan tombol buka.
   */
  tarotHariIni: () => request<TarotHariIni>("/tarot/hari-ini"),

  /**
   * Buka (undi) kartu tarot hari ini.
   *
   * Sekali per hari: permintaan berikutnya pada hari yang sama mengembalikan
   * kartu yang sama, karena hasil undiannya disimpan server.
   */
  bukaTarot: () => request<TarotHariIni>("/tarot/buka", { method: "POST" }),

  /** Kirim laporan harian untuk misi mingguan/bulanan. */
  laporQuest: (id: string, proof: string, proofImageUrl?: string) =>
    request<{ jumlah: number; minimal: number; verdict: QuestVerdict }>(`/quests/${id}/report`, {
      method: "POST",
      body: JSON.stringify({ proof, proof_image_url: proofImageUrl ?? "" }),
    }),

  /** Ensiklopedia dunia Arutha: rasi bintang, arketipe, bakat, tarot, dll. */
  codex: () => request<Codex>("/codex"),

  /** Keadaan undian bakat: sisa jatah, kandidat yang menunggu, dan yang dimiliki. */
  talents: () => request<TalentState>("/talents"),

  /**
   * Buka undian level yang sedang berjalan.
   *
   * Bila kartunya sudah ada, kartu ITU yang dikembalikan — bukan undian baru.
   * Hasil undiannya disimpan server, jadi menyegarkan halaman tidak bisa
   * dipakai untuk mengundi ulang sampai dapat bakat yang diinginkan. Untuk
   * mengganti satu kartu ada `swapTalent`, dan jumlahnya dibatasi.
   */
  rollTalent: () => request<TalentState>("/talents/roll", { method: "POST" }),

  /**
   * Ganti KETIGA kartu undian sekaligus — hadiah setelah mendaftar, sekali
   * seumur akun. Beda dari `swapTalent` yang mengganti satu kartu.
   */
  rerollTalents: () => request<TalentState>("/talents/reroll", { method: "POST" }),

  /** Tukar satu kartu undian yang masih menunggu; tiap kartu hanya sekali. */
  swapTalent: (slot: number) =>
    request<TalentState>("/talents/swap", {
      method: "POST",
      body: JSON.stringify({ slot }),
    }),

  /**
   * Ambil satu kartu sebagai milik.
   *
   * `lepas` WAJIB berisi tepat sebanyak bakat lama yang diharuskan server saat
   * bakatmu sudah penuh — server tidak pernah memilihkan sendiri mana yang
   * dilepas, jadi tidak ada yang hilang diam-diam.
   */
  selectTalent: (slot: number, lepas: string[] = []) =>
    request<TalentState>("/talents/select", {
      method: "POST",
      body: JSON.stringify({ slot, lepas }),
    }),

  /** Tutup undian tanpa mengambil apa pun; jatahnya tetap terpakai. */
  skipTalent: () => request<TalentState>("/talents/skip", { method: "POST" }),

  /** Lepas satu bakat yang dimiliki tanpa menunggu undian. */
  releaseTalent: (talentId: string) =>
    request<TalentState>("/talents/release", {
      method: "POST",
      body: JSON.stringify({ talent_id: talentId }),
    }),

  /** Tandai satu surat sudah dibaca. */
  bacaSurat: (id: string) =>
    request<{ id: string; dibaca: boolean }>(`/mail/${id}/read`, { method: "POST" }),

  /** Tandai seluruh surat sudah dibaca. */
  bacaSemuaSurat: () =>
    request<{ belum_dibaca: number }>("/mail/read-all", { method: "POST" }),

  /**
   * Hapus satu surat. Server hanya mau menghapus surat yang sudah dibaca,
   * jadi tombolnya memang baru muncul setelah suratnya dibuka.
   */
  hapusSurat: (id: string) => request<{ dihapus: number }>(`/mail/${id}`, { method: "DELETE" }),

  /** Bersihkan seluruh surat yang sudah dibaca — surat belum dibaca tetap ada. */
  hapusSuratDibaca: () => request<{ dihapus: number }>("/mail/dibaca", { method: "DELETE" }),

  /** Aksi admin: kirim satu surat ke seluruh peserta. */
  siarkanSurat: (body: { judul: string; isi: string }) =>
    request<{ terkirim: number }>("/admin/broadcast", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Ringkasan dasbor admin (khusus admin; server tetap memeriksa role). */
  adminRingkasan: () => request<AdminDashboard>("/admin/ringkasan"),

  // ── Konsol admin ───────────────────────────────────────────
  // Semua jalur di bawah ini dijaga middleware.RequireAdmin di server Go.
  // Yang menentukan boleh atau tidak bukan tampilan ini, melainkan server.

  /** Cari pengguna untuk dikelola. `cari` kosong = daftar terbaru. */
  adminCariPengguna: (cari: string) =>
    request<AdminCariPengguna>(`/admin/pengguna?cari=${encodeURIComponent(cari)}`),

  /** Satu pengguna lengkap dengan jumlah bakat, misi, dan suratnya. */
  adminDetailPengguna: (id: string) =>
    request<{ pengguna: PenggunaAdmin }>(`/admin/pengguna/${id}`),

  /** Tambah (atau kurangi, bila negatif) XP satu akun. Level dihitung server. */
  adminBeriXP: (id: string, body: { tambah: number; alasan: string }) =>
    request<AdminHasilXP>(`/admin/pengguna/${id}/xp`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Beri satu bakat di luar undian gacha. */
  adminBeriBakat: (id: string, talentId: string) =>
    request<{ talent_id: string; nama: string; rarity: string }>(`/admin/pengguna/${id}/bakat`, {
      method: "POST",
      body: JSON.stringify({ talent_id: talentId }),
    }),

  /** Kirim surat pribadi ke satu akun. */
  adminKirimSurat: (id: string, body: { judul: string; isi: string }) =>
    request<{ terkirim: boolean }>(`/admin/pengguna/${id}/surat`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Atur ulang progres. `konfirmasi` harus sama dengan username sasaran. */
  adminResetProgres: (id: string, konfirmasi: string) =>
    request<{ diatur_ulang: boolean }>(`/admin/pengguna/${id}/reset`, {
      method: "POST",
      body: JSON.stringify({ konfirmasi }),
    }),

  /** Hapus akun beserta seluruh datanya. `konfirmasi` = username sasaran. */
  adminHapusPengguna: (id: string, konfirmasi: string) =>
    request<{ dihapus: boolean }>(`/admin/pengguna/${id}`, {
      method: "DELETE",
      body: JSON.stringify({ konfirmasi }),
    }),

  /** Daftar misi spesial beserta jumlah pengajuan masuk. */
  adminDaftarMisi: () => request<AdminDaftarMisi>("/admin/misi-spesial"),

  /** Buat misi spesial baru. */
  adminBuatMisi: (body: AdminMisiBody) =>
    request<{ id: string }>("/admin/misi-spesial", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Sunting misi spesial yang sudah ada. */
  adminUbahMisi: (id: string, body: AdminMisiBody) =>
    request<{ id: string; aktif: boolean }>(`/admin/misi-spesial/${id}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Hapus misi spesial. Pengajuan yang sudah masuk ikut terhapus. */
  adminHapusMisi: (id: string) =>
    request<{ dihapus: boolean }>(`/admin/misi-spesial/${id}`, { method: "DELETE" }),

  /** Antrean pengajuan misi spesial. `saring` kosong = semua status. */
  adminDaftarPengajuan: (saring: string) =>
    request<AdminDaftarPengajuan>(`/admin/pengajuan?saring=${encodeURIComponent(saring)}`),

  /** Putuskan satu pengajuan. Hadiahnya diambil server dari misi, bukan dari sini. */
  adminPutuskanPengajuan: (id: string, body: { status: string; catatan: string }) =>
    request<{ status: string; xp_diberikan: number }>(`/admin/pengajuan/${id}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Jejak tindakan admin — siapa melakukan apa kepada siapa. */
  adminRiwayat: () => request<AdminDaftarTindakan>("/admin/riwayat"),

  /** Misi spesial yang cocok untuk pengguna yang sedang masuk. */
  misiSpesialSaya: () => request<DaftarMisiSpesialPengguna>("/misi-spesial"),

  /** Kirim pengajuan penyelesaian satu misi spesial. Diputus admin, bukan AI. */
  ajukanMisiSpesial: (id: string, bukti: string) =>
    request<{ terkirim: boolean }>(`/misi-spesial/${id}/ajukan`, {
      method: "POST",
      body: JSON.stringify({ bukti }),
    }),

  /** Ngobrol dengan The Arbiter / Soul Guard — seluruh AI dijalankan di server. */
  chat: (body: { mode: CompanionMode; message: string; history: ChatTurn[] }) =>
    request<ChatReply>("/ai/chat", { method: "POST", body: JSON.stringify(body) }),

  aiHistory: (limit = 20) =>
    request<{ history: ChatLog[] | null }>(`/ai/history?limit=${limit}`),

  mentalCheck: (body: { mood: string; note: string }) =>
    request<MentalCheck>("/ai/mental-check", { method: "POST", body: JSON.stringify(body) }),

};
