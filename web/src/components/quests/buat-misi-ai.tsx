"use client";

import { Sparkles } from "lucide-react";
import { useMe } from "@/hooks/use-me";
import { useRefreshQuests } from "@/hooks/use-quests";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";

/** Waktu jatah kembali, ditulis singkat untuk keterangan tombol. */
function jatahKembali(iso?: string) {
  if (!iso) return "besok";
  const waktu = new Date(iso);
  if (Number.isNaN(waktu.getTime())) return "besok";
  return waktu.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Aksi sekunder "Buat misi dengan AI".
 *
 * Jatahnya satu kali sehari (keputusan #70), jadi tombolnya tahu keadaannya
 * sendiri dari `GET /me` — bukan dari percobaan yang gagal. Begitu jatah hari
 * ini dipakai, tombolnya mati dan berubah jadi "Jatah AI habis" sampai jatah
 * itu kembali; server tetap menjaga aturan ini, jadi memanggil API berkali-kali
 * pun tidak bisa melewatinya.
 *
 * Tombolnya dipasang di dua tempat dengan satu perilaku yang sama: di baris
 * judul halaman saat layar ponsel, dan di baris saringan saat layar lebar.
 * Sebabnya, di ponsel tombol ini dulu ikut menumpuk di area saringan sehingga
 * saringannya terpotong dan area di atas misi pertama menjadi tinggi; di layar
 * lebar sendiri keduanya memang muat berdampingan.
 */
export function BuatMisiAI({ className, tour }: { className?: string; tour?: string }) {
  const refresh = useRefreshQuests();
  const me = useMe();

  const jatah = me.data?.misi_ai;
  const habis = jatah ? !jatah.boleh : false;
  const keterangan = habis
    ? `Jatah buat misi dengan AI hari ini sudah dipakai. Jatahnya kembali ${jatahKembali(jatah?.berikutnya)}.`
    : "Minta AI menyusun tiga misi harian baru untukmu (satu kali sehari).";

  return (
    <Button
      size="sm"
      variant="outline"
      className={cn("shrink-0", className)}
      disabled={habis}
      loading={refresh.isPending}
      data-tour={tour}
      title={keterangan}
      aria-label={keterangan}
      onClick={() => refresh.mutate({ count: 3, types: ["daily"] })}
    >
      <Sparkles className="h-4 w-4" />
      {habis ? "Jatah AI habis" : "Buat misi dengan AI"}
    </Button>
  );
}
