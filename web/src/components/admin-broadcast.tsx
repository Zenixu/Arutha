"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Megaphone, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { mailKey } from "@/hooks/use-mail";
import { meKey } from "@/hooks/use-me";
import { api, ApiError } from "@/lib/api-client";
import { useToast } from "./toast";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

const JUDUL_MIN = 3;
const JUDUL_MAKS = 120;
const ISI_MIN = 10;
const ISI_MAKS = 4000;

/**
 * Kirim surat dari admin ke seluruh peserta.
 *
 * Hanya ditampilkan untuk pemegang role admin, dan server tetap memeriksa
 * role-nya sendiri (middleware.RequireAdmin) — tampilan yang disembunyikan
 * bukan pengamanan.
 */
export function AdminBroadcast() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);
  const [judul, setJudul] = useState("");
  const [isi, setIsi] = useState("");

  const kirim = useMutation({
    mutationFn: () => api.siarkanSurat({ judul: judul.trim(), isi: isi.trim() }),
    onSuccess: ({ terkirim }) => {
      setJudul("");
      setIsi("");
      // Surat siaran juga masuk ke kotak surat sendiri, jadi daftar surat dan
      // penanda di kepala halaman ikut disegarkan.
      queryClient.invalidateQueries({ queryKey: mailKey });
      queryClient.invalidateQueries({ queryKey: meKey });
      push({
        kind: "success",
        title: `Surat terkirim ke ${terkirim} peserta`,
        desc: "Peserta akan melihatnya di kotak surat masing-masing.",
      });
    },
    onError: (error) => {
      push({
        kind: "error",
        title: "Gagal mengirim surat",
        desc: error instanceof ApiError ? error.message : "Periksa koneksi lalu coba lagi.",
      });
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (judul.trim().length < JUDUL_MIN) {
      push({ kind: "error", title: "Judul terlalu pendek", desc: "Isi minimal 3 huruf." });
      return;
    }
    if (isi.trim().length < ISI_MIN) {
      push({ kind: "error", title: "Isi surat terlalu pendek", desc: "Isi minimal 10 huruf." });
      return;
    }
    kirim.mutate();
  }

  return (
    <section className="panel p-5 sm:p-6">
      <header className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 text-arcana">
          <Megaphone className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-white">Kirim Surat ke Semua Peserta</h2>
          <p className="mt-1 text-xs text-mist">
            Khusus admin. Surat ini muncul di kotak surat setiap pengguna, termasuk akunmu
            sendiri.
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Judul surat"
          value={judul}
          maxLength={JUDUL_MAKS}
          onChange={(e) => setJudul(e.target.value)}
          placeholder="mis. Turnamen dimulai Senin"
        />

        <div className="space-y-1.5">
          <label htmlFor="isi-surat" className="block text-sm font-medium text-mist">
            Isi surat
          </label>
          <textarea
            id="isi-surat"
            value={isi}
            maxLength={ISI_MAKS}
            onChange={(e) => setIsi(e.target.value)}
            rows={5}
            placeholder="Tulis kabar atau pengumuman untuk seluruh peserta…"
            className="w-full resize-y rounded-xl border border-line bg-void2/70 px-3.5 py-3 text-sm leading-relaxed text-white placeholder:text-mist/50 transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30"
          />
          <p className="text-xs text-mist/70">
            {isi.trim().length}/{ISI_MAKS} huruf — baris baru akan tampil apa adanya di surat.
          </p>
        </div>

        <Button type="submit" loading={kirim.isPending}>
          <Send className="h-4 w-4" />
          Kirim ke semua peserta
        </Button>
      </form>
    </section>
  );
}
