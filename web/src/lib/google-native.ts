/**
 * Masuk dengan Google di dalam APK.
 *
 * Google menolak alur OAuth di dalam WebView, jadi di Android jalurnya harus
 * native: plugin ini memanggil Credential Manager milik sistem (lembar akun
 * Google asli), lalu memberi kita ID token yang sama seperti tombol Google di
 * web. Server Go tidak tahu bedanya — ia memverifikasi token itu ke Google
 * dengan client ID web, jadi tidak ada yang perlu diubah di backend.
 *
 * Yang perlu ada di Google Cloud Console hanya client Android (package
 * `id.arutha.app` + SHA-1 keystore), bukan nilai yang ditulis di sini.
 *
 * Plugin dimuat dinamis supaya bundel web tidak ikut menyeret kode Android.
 */

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

let siap: Promise<void> | null = null;

export async function masukGoogleNative(): Promise<string> {
  if (!CLIENT_ID) throw new Error("Masuk dengan Google belum disiapkan.");

  const { SocialLogin } = await import("@capgo/capacitor-social-login");

  siap ??= SocialLogin.initialize({ google: { webClientId: CLIENT_ID } });
  try {
    await siap;
  } catch (galat) {
    siap = null; // biarkan dicoba lagi, jangan simpan kegagalan selamanya
    throw galat;
  }

  // Tanpa `scopes`: plugin sudah meminta email, profile, dan openid secara
  // bawaan. Menyebut scopes sendiri menuntut MainActivity diubah menjadi
  // `ModifiedMainActivityForSocialLoginPlugin`, dan itu tidak kita perlukan.
  const { result } = await SocialLogin.login({ provider: "google", options: {} });

  const idToken = result.responseType === "online" ? result.idToken : null;
  if (!idToken) throw new Error("Google tidak mengirim ID token.");

  return idToken;
}
