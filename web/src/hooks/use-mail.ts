"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/toast";
import { api, ApiError } from "@/lib/api-client";
import type { Mailbox, Me } from "@/lib/types";
import { meKey } from "./use-me";

export const mailKey = ["mail"] as const;

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

/** Kotak surat pengguna. `initial` hanya terisi di web (hasil render server). */
export function useMail(initial?: Mailbox | null) {
  return useQuery({
    queryKey: mailKey,
    queryFn: api.mail,
    initialData: initial ?? undefined,
    // Selagi pengguna membuka kotak suratnya, surat baru dari admin harus
    // muncul sendiri. Tanpa ini ia harus menyegarkan halaman untuk tahu ada
    // surat masuk — dan surat yang tidak pernah terlihat sama saja dengan
    // surat yang tidak pernah dikirim.
    refetchInterval: 60_000,
  });
}

/**
 * Perbarui cache kotak surat dan penanda di kepala halaman tanpa menunggu
 * jawaban server.
 *
 * Membuka surat harus terasa seketika: suratnya sudah terbuka di layar, jadi
 * penanda "belum dibaca" tidak boleh tertinggal satu putaran permintaan.
 */
function pakaiPerubahanLokal(queryClient: ReturnType<typeof useQueryClient>) {
  return (ubah: (surat: Mailbox["surat"]) => Mailbox["surat"]) => {
    const sebelum = queryClient.getQueryData<Mailbox>(mailKey);
    if (!sebelum) return undefined;
    const surat = ubah(sebelum.surat);
    const belumDibaca = surat.filter((s) => !s.dibaca).length;
    queryClient.setQueryData<Mailbox>(mailKey, { ...sebelum, surat, belum_dibaca: belumDibaca });
    queryClient.setQueryData<Me>(meKey, (me) =>
      me ? { ...me, mail_belum_dibaca: belumDibaca } : me,
    );
    return sebelum;
  };
}

/** Tandai satu surat sudah dibaca. */
export function useBacaSurat() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);
  const ubahLokal = pakaiPerubahanLokal(queryClient);

  return useMutation({
    mutationFn: (id: string) => api.bacaSurat(id),
    onMutate: (id) => {
      const sebelum = ubahLokal((surat) =>
        surat.map((s) => (s.id === id ? { ...s, dibaca: true } : s)),
      );
      return { sebelum };
    },
    onError: (error, _id, konteks) => {
      if (konteks?.sebelum) queryClient.setQueryData(mailKey, konteks.sebelum);
      // Penanda di kepala halaman diambil ulang dari server supaya angkanya
      // pasti benar setelah perubahan yang gagal.
      queryClient.invalidateQueries({ queryKey: meKey });
      push({
        kind: "error",
        title: "Gagal membuka surat",
        desc: errorMessage(error, "Periksa koneksi lalu coba lagi."),
      });
    },
  });
}

/** Tandai seluruh surat sudah dibaca. */
export function useBacaSemuaSurat() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);
  const ubahLokal = pakaiPerubahanLokal(queryClient);

  return useMutation({
    mutationFn: api.bacaSemuaSurat,
    onMutate: () => {
      const sebelum = ubahLokal((surat) => surat.map((s) => ({ ...s, dibaca: true })));
      return { sebelum };
    },
    onError: (error, _args, konteks) => {
      if (konteks?.sebelum) queryClient.setQueryData(mailKey, konteks.sebelum);
      queryClient.invalidateQueries({ queryKey: meKey });
      push({
        kind: "error",
        title: "Gagal menandai surat",
        desc: errorMessage(error, "Periksa koneksi lalu coba lagi."),
      });
    },
  });
}
