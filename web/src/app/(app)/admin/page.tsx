import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminDashboardView } from "@/components/admin/admin-dashboard";
import { fetchAdminRingkasan, fetchMe } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";

export const metadata: Metadata = { title: "Dasbor admin" };

/**
 * Dasbor admin.
 *
 * Pemeriksaan role dilakukan dua kali: di sini (supaya pengguna biasa langsung
 * dialihkan tanpa melihat halamannya) dan di server Go lewat
 * `middleware.RequireAdmin` (supaya datanya benar-benar tidak bisa diambil).
 * Tampilan yang disembunyikan tidak pernah dianggap sebagai pengamanan.
 */
export default async function AdminPage() {
  // Di Android tidak ada render server; role diperiksa oleh server Go saat
  // datanya diambil, dan menu admin hanya muncul untuk akun admin.
  if (!NATIVE) {
    const me = await fetchMe();
    if (!me || me.role !== "admin") redirect("/dashboard");
  }

  const data = NATIVE ? undefined : ((await fetchAdminRingkasan()) ?? undefined);

  return <AdminDashboardView initial={data} />;
}
