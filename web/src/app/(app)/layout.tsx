import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { MeProvider } from "@/components/me-provider";
import { NativeGate } from "@/components/native-gate";
import { fetchMe } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

/**
 * Kerangka halaman yang butuh masuk.
 *
 * - **Web**: data pengguna diambil di server lalu diteruskan ke komponen klien,
 *   sehingga halaman langsung tampil penuh tanpa layar kosong.
 * - **Android**: sesi diperiksa di perangkat lewat `NativeGate` (aplikasi
 *   Android tidak punya server Next).
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  if (NATIVE) {
    return (
      <NativeGate>
        <AppShell>{children}</AppShell>
      </NativeGate>
    );
  }

  const me = await fetchMe();
  if (!me) redirect("/login");
  if (me.onboarded === false) redirect("/onboarding");

  return (
    <MeProvider me={me}>
      <AppShell>{children}</AppShell>
    </MeProvider>
  );
}
