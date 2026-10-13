/**
 * Nama yang ditampilkan di seluruh halaman Arutha.
 *
 * Nama panggilan diutamakan karena itu yang dipilih pengguna sendiri saat
 * perkenalan. `username` hanya dipakai sebagai cadangan — saat mendaftar dengan
 * email & kata sandi, username dibuat otomatis dari alamat email sehingga tidak
 * enak dibaca.
 */
export function namaTampil(user: { name?: string; username?: string }): string {
  return user.name?.trim() || user.username || "Penjelajah";
}
