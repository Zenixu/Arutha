"use client";

import { Sparkles } from "lucide-react";
import { useRefreshQuests } from "@/hooks/use-quests";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

/**
 * Aksi sekunder "Buat misi dengan AI".
 *
 * Tombolnya dipasang di dua tempat dengan satu perilaku yang sama: di baris
 * judul halaman saat layar ponsel, dan di baris saringan saat layar lebar.
 * Sebabnya, di ponsel tombol ini dulu ikut menumpuk di area saringan sehingga
 * saringannya terpotong dan area di atas misi pertama menjadi tinggi; di layar
 * lebar sendiri keduanya memang muat berdampingan.
 */
export function BuatMisiAI({ className }: { className?: string }) {
  const refresh = useRefreshQuests();

  return (
    <Button
      size="sm"
      variant="outline"
      className={cn("shrink-0", className)}
      loading={refresh.isPending}
      title="Buat misi dengan AI"
      aria-label="Buat misi dengan AI"
      onClick={() => refresh.mutate({ count: 3, types: ["daily"] })}
    >
      <Sparkles className="h-4 w-4" />
      Buat misi dengan AI
    </Button>
  );
}
