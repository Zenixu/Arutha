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

/** Tandai misi selesai — UI berubah seketika (optimistis).
 *  Bila pengguna menyertakan bukti, AI menilainya di server dan hasilnya
 *  ditampilkan sebagai notifikasi (misi tetap selesai — tidak pernah diblokir). */
export function useCompleteQuest() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);

  return useMutation({
    mutationFn: ({ id, proof }: { id: string; proof?: string }) =>
      api.completeQuest(id, proof),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: questKey });
      const previous = queryClient.getQueryData<Quest[]>(questKey);
      queryClient.setQueryData<Quest[]>(questKey, (list) =>
        (list ?? []).map((q) =>
          q.id === id
            ? { ...q, status: "completed" as const, completed_at: new Date().toISOString() }
            : q,
        ),
      );
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(questKey, context.previous);
      push({
        kind: "error",
        title: "Gagal menandai selesai",
        desc: errorMessage(error, "Coba lagi sebentar lagi."),
      });
    },
    onSuccess: ({ quest, verdict }) => {
      if (verdict.feedback) {
        // Penilaian AI atas bukti misi (beserta alasannya).
        push({
          kind: verdict.approved ? "success" : "info",
          title: verdict.approved ? "Bukti diterima AI" : "Bukti kurang meyakinkan",
          desc: verdict.feedback,
        });
      }
      push({
        kind: "info",
        title: "Misi selesai",
        desc: `${quest.title} — klaim hadiahnya (+${quest.xp_reward} XP)!`,
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: questKey });
    },
  });
}

/** Minta AI menyusun misi baru (POST /quests/refresh). */
export function useRefreshQuests() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);

  return useMutation({
    mutationFn: (body: { count?: number; types?: QuestType[] }) => api.refreshQuests(body),
    onSuccess: (data) => {
      const jumlah = data.quests?.length ?? 0;
      push({
        kind: jumlah > 0 ? "success" : "info",
        title: jumlah > 0 ? `${jumlah} misi baru dibuat AI` : "Belum ada misi baru",
        desc:
          jumlah > 0
            ? `Disusun oleh ${data.provider}${data.model ? ` · ${data.model}` : ""}.`
            : "Coba lagi sebentar lagi.",
      });
    },
    onError: (error) => {
      push({
        kind: "error",
        title: "Gagal membuat misi baru",
        desc: errorMessage(error, "Coba lagi sebentar lagi."),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: questKey });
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
