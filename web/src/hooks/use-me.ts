"use client";

import { useQuery } from "@tanstack/react-query";
import { useInitialMe } from "@/components/me-provider";
import { api } from "@/lib/api-client";
import type { Me } from "@/lib/types";

export const meKey = ["me"] as const;

/**
 * Data pengguna aktif.
 * Di web, `initialData` berasal dari render server sehingga tidak ada skeleton
 * maupun layar kosong saat halaman pertama dibuka. Di Android, gerbang
 * (`NativeGate`) sudah memastikan data ini ada sebelum isinya dirender —
 * karena itu `data` di sini selalu berupa `Me`.
 *
 * Disaring berkala tiap menit SELAMA tab terlihat (React Query otomatis
 * berhenti saat jendela tidak difokuskan, jadi tidak ada permintaan sia-sia
 * dari tab yang ditinggal). Alasannya: admin dapat mengubah XP atau mengirim
 * surat kapan saja, dan tanpa ini pengguna baru tahu setelah menyegarkan
 * halaman sendiri — angka XP-nya tampak "berubah sendiri" atau tidak berubah
 * sama sekali. Satu permintaan ringan per menit jauh lebih murah daripada
 * pengguna mengira aplikasinya rusak.
 */
export function useMe() {
  const initial = useInitialMe();
  const query = useQuery({
    queryKey: meKey,
    queryFn: api.me,
    initialData: initial ?? undefined,
    refetchInterval: 60_000,
  });

  return { ...query, data: query.data as Me };
}
