import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { MeProvider } from "@/components/me-provider";
import { fetchMe } from "@/lib/api-server";

/**
 * Kerangka halaman yang butuh masuk.
 * Data pengguna diambil di server lalu diteruskan ke komponen klien,
 * sehingga halaman langsung tampil penuh tanpa layar kosong.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const me = await fetchMe();
  if (!me) redirect("/login");

  return (
    <MeProvider me={me}>
      <AppShell>{children}</AppShell>
    </MeProvider>
  );
}
