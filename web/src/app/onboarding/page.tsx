import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NativeGate } from "@/components/native-gate";
import { OnboardingNative } from "@/components/onboarding-native";
import { OnboardingFlow } from "@/components/onboarding-flow";
import { fetchMe } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Perkenalan" };

/**
 * Halaman perkenalan: nama → tanggal lahir → 10 pertanyaan → hasil.
 *
 * - **Web**: data pengguna diambil di server; pengguna yang sudah kenalan
 *   langsung diantar ke dasbor supaya tidak mengulang.
 * - **Android**: sesi diperiksa di perangkat (tidak ada server Next).
 */
export default async function OnboardingPage() {
  if (NATIVE) {
    return (
      <NativeGate>
        <OnboardingNative />
      </NativeGate>
    );
  }

  const me = await fetchMe();
  if (!me) redirect("/login");
  if (me.onboarded) redirect("/dashboard");

  return <OnboardingFlow namaAwal={me.name ?? ""} />;
}
