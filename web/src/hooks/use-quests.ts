"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/toast";
import { api, ApiError } from "@/lib/api-client";
import type { Me, Quest, QuestType } from "@/lib/types";
import { levelForXP } from "@/lib/utils";
import { meKey } from "./use-me";

export const questKey = ["quests"] as const;

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

/** Semua misi pengguna (difilter di sisi klien agar perpindahan tab instan).
 *  `initial` hanya terisi di web (hasil render server). */
export function useQuests(initial?: Quest[]) {
  return useQuery({
    queryKey: questKey,
    queryFn: async () => (await api.quests()).quests ?? [],
    initialData: initial,
  });
}

/** Selesaikan misi dengan bukti pengerjaan.
 *
 *  Tidak ada perubahan optimistis di sini: catatan bukti dinilai lebih dulu di
 *  server, jadi tampilan menunggu jawabannya. Kalau dipaksakan optimistis,
 *  kartu sempat berubah "selesai" untuk bukti yang ternyata ditolak — persis
 *  kesan yang ingin dihindari. */
export function useCompleteQuest() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);

  return useMutation({
    mutationFn: ({
      id,
      proof,
      proofImageUrl,
    }: {
      id: string;
      proof: string;
      proofImageUrl?: string;
    }) => api.completeQuest(id, proof, proofImageUrl),
    onSuccess: ({ quest, verdict }) => {
      if (verdict?.feedback) {
        // Penilaian The Arbiter atas bukti misi (beserta alasannya).
        push({
          kind: verdict.approved ? "success" : "info",
          title: verdict.approved ? "Bukti diterima The Arbiter" : "Bukti kurang meyakinkan",
          desc: verdict.feedback,
        });
      }
      push({
        kind: "info",
        title: "Misi selesai",
        desc: `${quest.title} — klaim hadiahnya (+${quest.xp_reward} XP)!`,
      });
    },
    onError: (error) => {
      push({
        kind: "error",
        title: "Misi belum bisa diselesaikan",
        desc: errorMessage(error, "Coba lagi sebentar lagi."),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: questKey });
    },
  });
}

/** Kirim laporan harian untuk misi mingguan/bulanan.
 *
 *  Sama seperti bukti misi biasa: tidak ada perubahan optimistis, karena
 *  laporannya dinilai The Arbiter lebih dulu di server. */
export function useLaporQuest() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);

  return useMutation({
    mutationFn: ({
      id,
      proof,
      proofImageUrl,
    }: {
      id: string;
      proof: string;
      proofImageUrl?: string;
    }) => api.laporQuest(id, proof, proofImageUrl),
    onSuccess: ({ jumlah, minimal, verdict }) => {
      const cukup = jumlah >= minimal;
      push({
        kind: "success",
        title: `Laporan hari ini tersimpan (${jumlah} dari ${minimal} hari)`,
        desc: cukup
          ? "Laporan hariannya sudah cukup — misi ini sudah bisa kamu selesaikan."
          : (verdict?.feedback ?? "Lanjutkan lagi besok, satu laporan setiap hari."),
      });
    },
    onError: (error) => {
      push({
        kind: "error",
        title: "Laporan belum bisa dikirim",
        desc: errorMessage(error, "Coba lagi sebentar lagi."),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: questKey });
    },
  });
}

/** Minta AI menyusun misi baru (POST /quests/refresh).
 *
 *  Jatahnya satu kali sehari (keputusan #70), jadi jawaban 429 bukan kegagalan
 *  tak terduga: pesannya ditampilkan apa adanya dan data `/me` disegarkan
 *  supaya tombolnya langsung tahu jatahnya sudah habis. */
export function useRefreshQuests() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);

  return useMutation({
    mutationFn: (body: {
      count?: number;
      types?: QuestType[];
      jenis?: "daily" | "weekly" | "monthly";
      tujuan?: string;
      durasi_hari?: number;
    }) => api.refreshQuests(body),
    onSuccess: (data) => {
      const jumlah = data.quests?.length ?? 0;
      push({
        kind: jumlah > 0 ? "success" : "info",
        title: jumlah > 0 ? `${jumlah} misi baru dibuat AI` : "Belum ada misi baru",
        desc:
          jumlah > 0
            ? `Disusun oleh ${data.provider}${data.model ? ` · ${data.model}` : ""}. Jatahnya kembali besok.`
            : "Coba lagi sebentar lagi.",
      });
    },
    onError: (error) => {
      const jatahHabis = error instanceof ApiError && error.status === 429;
      push({
        kind: jatahHabis ? "info" : "error",
        title: jatahHabis ? "Jatah AI hari ini sudah dipakai" : "Gagal membuat misi baru",
        desc: errorMessage(error, "Coba lagi sebentar lagi."),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: questKey });
      // Jatah ikut berubah begitu misi AI dibuat, jadi `/me` disegarkan juga.
      queryClient.invalidateQueries({ queryKey: meKey });
    },
  });
}

/** Klaim hadiah XP misi — XP & level naik seketika (optimistis). */
export function useClaimQuest() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);

  return useMutation({
    mutationFn: (id: string) => api.claimQuest(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: questKey });
      await queryClient.cancelQueries({ queryKey: meKey });

      const previousQuests = queryClient.getQueryData<Quest[]>(questKey);
      const previousMe = queryClient.getQueryData<Me>(meKey);
      const quest = previousQuests?.find((q) => q.id === id);

      queryClient.setQueryData<Quest[]>(questKey, (list) =>
        (list ?? []).map((q) => (q.id === id ? { ...q, status: "claimed" as const } : q)),
      );

      if (quest && previousMe) {
        const xp = previousMe.xp + quest.xp_reward;
        queryClient.setQueryData<Me>(meKey, { ...previousMe, xp, level: levelForXP(xp) });
      }

      return { previousQuests, previousMe };
    },
    onError: (error, _id, context) => {
      if (context?.previousQuests) queryClient.setQueryData(questKey, context.previousQuests);
      if (context?.previousMe) queryClient.setQueryData(meKey, context.previousMe);
      push({
        kind: "error",
        title: "Gagal mengklaim hadiah",
        desc: errorMessage(error, "Coba lagi sebentar lagi."),
      });
    },
    onSuccess: (data) => {
      push({
        kind: "success",
        title: `+${data.quest.xp_reward} XP`,
        desc: data.quest.title,
      });
      // Pakai nilai pasti dari server.
      queryClient.setQueryData<Me>(meKey, (me) =>
        me ? { ...me, xp: data.user.xp, level: data.user.level } : me,
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: questKey });
      queryClient.invalidateQueries({ queryKey: meKey });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      queryClient.invalidateQueries({ queryKey: ["stats-history"] });
    },
  });
}

/** Klaim rentetan hari (streak) hari ini. */
export function useClaimStreak() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);

  return useMutation({
    mutationFn: () => api.claimStreak(),
    onSuccess: (data) => {
      queryClient.setQueryData<Me>(meKey, (me) =>
        me ? { ...me, streak: data.streak, streak_claimed_today: true } : me,
      );
      push({
        kind: "success",
        title: `Streak hari ke-${data.streak}`,
        desc: "Pertahankan konsistensimu setiap hari.",
      });
    },
    onError: (error) => {
      push({
        kind: "info",
        title: "Streak belum bisa diklaim",
        desc: errorMessage(error, "Streak hari ini sudah diklaim."),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: meKey });
    },
  });
}
