import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings-form";

export const metadata: Metadata = { title: "Pengaturan" };

export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Pengaturan</h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Kelola profil dan informasi akunmu. Butuh arti istilah? Semuanya ada di Kodex
          bagian Istilah.
        </p>
      </header>

      <SettingsForm />
    </div>
  );
}
