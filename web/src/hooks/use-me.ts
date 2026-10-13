"use client";

import { useQuery } from "@tanstack/react-query";
import { useInitialMe } from "@/components/me-provider";
import { api } from "@/lib/api-client";

export const meKey = ["me"] as const;

/**
 * Data pengguna aktif.
 * `initialData` berasal dari render server, sehingga tidak ada skeleton
 * maupun layar kosong saat halaman pertama dibuka.
 */
export function useMe() {
  const initial = useInitialMe();
  return useQuery({
    queryKey: meKey,
    queryFn: api.me,
    initialData: initial,
  });
}
