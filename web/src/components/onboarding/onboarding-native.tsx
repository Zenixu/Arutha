"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useInitialMe } from "../me-provider";
import { OnboardingFlow } from "./onboarding-flow";

/**
 * Alur perkenalan untuk aplikasi Android.
 *
 * Di Android tidak ada server Next yang merender halaman, jadi data pengguna
 * diambil di perangkat lebih dulu oleh `NativeGate`. Komponen ini menunggu data
 * itu, mengantar pengguna yang sudah kenalan ke dasbor, dan menampilkan alurnya
 * untuk yang belum.
 */
export function OnboardingNative() {
  const router = useRouter();
  const me = useInitialMe();
  const sudahKenalan = me?.onboarded === true;

  useEffect(() => {
    if (sudahKenalan) router.replace("/dashboard");
  }, [sudahKenalan, router]);

  if (!me || sudahKenalan) return null;

  return <OnboardingFlow namaAwal={me.name ?? ""} lahirAwal={me.birth_date ?? ""} />;
}
