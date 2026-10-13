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
 */
export function useMe() {
  const initial = useInitialMe();
  const query = useQuery({
    queryKey: meKey,
    queryFn: api.me,
    initialData: initial ?? undefined,
  });

  return { ...query, data: query.data as Me };
}
