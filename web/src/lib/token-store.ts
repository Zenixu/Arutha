"use client";

import { Preferences } from "@capacitor/preferences";
import type { TokenPair } from "./session";

// Penyimpanan token untuk aplikasi Android.
//
// Di web, token JWT hidup di cookie httpOnly dan TIDAK PERNAH menyentuh
// JavaScript. Di Android tidak ada server Next yang bisa menitipkan cookie,
// sehingga token disimpan di penyimpanan aman milik aplikasi
// (Capacitor Preferences → SharedPreferences privat aplikasi) dan dikirim
// sebagai header `Authorization: Bearer`.

const ACCESS = "arutha_at";
const REFRESH = "arutha_rt";

export async function simpanToken(pair: TokenPair): Promise<void> {
  await Preferences.set({ key: ACCESS, value: pair.access_token });
  await Preferences.set({ key: REFRESH, value: pair.refresh_token });
}

export async function ambilAccessToken(): Promise<string | null> {
  const { value } = await Preferences.get({ key: ACCESS });
  return value ?? null;
}

export async function ambilRefreshToken(): Promise<string | null> {
  const { value } = await Preferences.get({ key: REFRESH });
  return value ?? null;
}

export async function hapusToken(): Promise<void> {
  await Preferences.remove({ key: ACCESS });
  await Preferences.remove({ key: REFRESH });
}
