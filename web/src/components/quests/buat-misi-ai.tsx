"use client";

import { ShieldAlert, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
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

type Jenis = "daily" | "weekly" | "monthly";

const JENIS: { value: Jenis; label: string; ket: string }[] = [
  { value: "daily", label: "Harian", ket: "Selesai hari ini juga" },
  { value: "weekly", label: "Mingguan", ket: "Tenggat 7 hari, 3 laporan" },
  { value: "monthly", label: "Bulanan", ket: "Satu misi per bulan" },
];

const DURASI = [7, 14, 21, 30];

/** Besar penurunan poin per jenis — sama dengan angka di server. */
const SANKSI: Record<Jenis, number> = { daily: 2, weekly: 5, monthly: 10 };

/** Pilihan jenis pakai istilah Inggris di jalur API, jatahnya pakai Indonesia. */
const KUNCI_JATAH: Record<Jenis, "harian" | "mingguan" | "bulanan"> = {
  daily: "harian",
  weekly: "mingguan",
  monthly: "bulanan",
};

/**
 * Aksi sekunder "Buat misi dengan AI".
 *
 * Jatahnya dipisah per jenis (keputusan #88): harian sekali sehari, mingguan
 * sekali seminggu, bulanan sekali sebulan — memakai salah satunya tidak
 * memakan yang lain. Tombol di baris judul selalu jalur harian (satu tekan,
 * tiga misi), jadi ia menyala selama jatah harian belum dipakai; di dalam panel
 * tiap pilihan jenis menampilkan keadaannya sendiri.
 *
 * Dulu tombol ini langsung meminta tiga misi harian tanpa bertanya apa pun.
 * Sekarang ia membuka panel: pengguna memilih sendiri jenis misinya dan — untuk
 * yang bulanan — berapa hari tenggatnya serta apa yang ingin dikerjakan, baru
 * AI menulis isinya. Misi yang dipilih sendiri lebih mungkin dikerjakan
 * daripada tiga misi yang datang entah dari mana.
 *
 * Panel menyebut sanksinya terang-terangan sebelum misi dibuat: poin turun bila
 * tenggatnya lewat. Server menegakkan hal yang sama (misi harian terlewat turun
 * 2, mingguan 5, bulanan 10) dan menolak misi bulanan kedua pada bulan yang
 * sama, jadi peringatan di sini bukan hiasan.
 *
 * Jatahnya tetap satu kali sehari (keputusan #70), dihitung di server. Tombolnya
 * dipasang di dua tempat dengan satu perilaku: baris judul saat ponsel, baris
 * saringan saat layar lebar.
 */
export function BuatMisiAI({ className, tour }: { className?: string; tour?: string }) {
  const refresh = useRefreshQuests();
  const me = useMe();

  const [buka, setBuka] = useState(false);
  const [jenis, setJenis] = useState<Jenis>("daily");
  const [durasi, setDurasi] = useState(30);
  const [tujuan, setTujuan] = useState("");

  const jatah = me.data?.misi_ai;
  // Tombol di baris judul adalah jalur harian, jadi yang dijawab jatah harian.
  const habis = jatah ? !jatah.harian : false;
  const keterangan = habis
    ? `Jatah misi harian hari ini sudah dipakai. Jatahnya kembali ${jatahKembali(jatah?.berikutnya.harian)}.`
    : "Susun satu misi sendiri: pilih jenis dan tenggatnya, AI yang menulis isinya.";

  // Selama panel terbuka: Esc menutupnya dan halaman di belakangnya berhenti
  // bergulir — sama seperti panel bukti di kartu misi.
  useEffect(() => {
    if (!buka) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setBuka(false);
    }
    document.addEventListener("keydown", onKey);
    const sebelum = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = sebelum;
    };
  }, [buka]);

  function kirim() {
    refresh.mutate(
      {
        jenis,
        tujuan: tujuan.trim() || undefined,
        durasi_hari: jenis === "monthly" ? durasi : undefined,
      },
      {
        onSuccess: (data) => {
          // Panel hanya menutup bila misinya benar-benar dibuat. Kalau AI
          // sedang tidak bisa dipakai, isian pengguna tetap ada supaya bisa
          // diulang tanpa mengetik ulang.
          if ((data.quests?.length ?? 0) > 0) {
            setBuka(false);
            setTujuan("");
          }
        },
      },
    );
  }

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className={cn("shrink-0", className)}
        disabled={habis}
        data-tour={tour}
        title={keterangan}
        aria-label={keterangan}
        aria-haspopup="dialog"
        aria-expanded={buka}
        onClick={() => {
          setBuka(true);
          // Tutorial yang sedang menyorot tombol ini berhenti: balonnya di atas
          // panel dan akan menutupi isinya.
          window.dispatchEvent(new Event("arutha:tutup-tutorial"));
        }}
      >
        <Sparkles className="h-4 w-4" />
        {habis ? "Jatah AI habis" : "Buat misi dengan AI"}
      </Button>

      {/* Panel dipasang lewat portal ke <body>: tombolnya duduk di dalam bilah
          yang memakai backdrop-blur, dan bilah seperti itu menjadi acuan bagi
          elemen `fixed` — tanpa portal panelnya menyusut mengikuti bilah. */}
      {buka
        ? createPortal(
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-buat-misi"
        >
          {/* Latar yang diklik juga menutup panel. */}
          <button
            type="button"
            aria-label="Tutup panel"
            tabIndex={-1}
            className="absolute inset-0 cursor-default"
            onClick={() => setBuka(false)}
          />

          <div className="panel relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl p-5 sm:rounded-2xl sm:p-6">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 id="judul-buat-misi" className="text-base font-semibold text-white">
                  Buat misi dengan AI
                </h2>
                <p className="mt-0.5 text-xs text-mist">
                  Kamu yang menentukan bentuknya, AI yang menulis rinciannya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBuka(false)}
                className="shrink-0 rounded-lg p-1.5 text-mist transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Tutup</span>
              </button>
            </header>

            <div className="mt-5 space-y-4">
              <div>
                <p className="text-xs font-semibold text-white">Jenis misi</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {JENIS.map((j) => {
                    const aktif = jenis === j.value;
                    // Jatah tiap jenis diperiksa di server; di sini hanya
                    // ditunjukkan mana yang masih ada supaya pengguna tidak
                    // mengetik tujuan untuk misi yang tidak akan jadi dibuat.
                    const sisa = jatah ? jatah[KUNCI_JATAH[j.value]] : true;
                    const habisJenis = !sisa;
                    return (
                      <button
                        key={j.value}
                        type="button"
                        aria-pressed={aktif}
                        disabled={habisJenis}
                        onClick={() => setJenis(j.value)}
                        title={
                          habisJenis
                            ? `Jatah misi ${j.label.toLowerCase()} sudah dipakai. Jatahnya kembali ${jatahKembali(jatah?.berikutnya[KUNCI_JATAH[j.value]])}.`
                            : undefined
                        }
                        className={cn(
                          "rounded-xl border px-3 py-2.5 text-left transition",
                          aktif
                            ? "border-arcana/60 bg-arcana/10"
                            : "border-line bg-white/[0.02] hover:border-white/20",
                          habisJenis && "cursor-not-allowed opacity-50",
                        )}
                      >
                        <span
                          className={cn(
                            "block text-sm font-semibold",
                            aktif ? "text-white" : "text-mist",
                          )}
                        >
                          {j.label}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-tight text-mist">
                          {habisJenis ? "Jatah terpakai" : j.ket}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {jenis === "monthly" ? (
                <div>
                  <p className="text-xs font-semibold text-white">Mau dikerjakan sampai berapa hari?</p>
                  <div className="mt-2 flex gap-2">
                    {DURASI.map((d) => {
                      const aktif = durasi === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          aria-pressed={aktif}
                          onClick={() => setDurasi(d)}
                          className={cn(
                            "flex-1 rounded-xl border py-2 text-sm font-semibold transition",
                            aktif
                              ? "border-arcana/60 bg-arcana/10 text-white"
                              : "border-line bg-white/[0.02] text-mist hover:border-white/20",
                          )}
                        >
                          {d} hari
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div>
                <label htmlFor="tujuan-misi" className="text-xs font-semibold text-white">
                  Yang ingin kamu kerjakan{" "}
                  <span className="font-normal text-mist">
                    {jenis === "monthly" ? "(tulis targetnya)" : "(boleh dikosongkan)"}
                  </span>
                </label>
                <textarea
                  id="tujuan-misi"
                  value={tujuan}
                  onChange={(e) => setTujuan(e.target.value)}
                  rows={3}
                  maxLength={160}
                  placeholder={
                    jenis === "monthly"
                      ? "Contoh: belajar dasar jaringan komputer sedikit-sedikit tiap hari"
                      : "Contoh: tidur lebih awal dan bangun sebelum subuh"
                  }
                  className="mt-2 w-full resize-none rounded-xl border border-line bg-black/30 px-3 py-2.5 text-sm text-white placeholder:text-mist/60 focus:border-arcana/60 focus:outline-none"
                />
                <p className="mt-1 text-right text-[10px] text-mist">{tujuan.length}/160</p>
              </div>

              {/* Janji yang harus dibaca sebelum menekan tombol kirim. */}
              <div className="flex gap-2 rounded-xl border border-bahaya/25 bg-bahaya/5 px-3 py-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-bahaya" aria-hidden />
                <div className="text-[11px] leading-relaxed text-mist">
                  <p className="font-semibold text-white">
                    Apakah kamu yakin dan konsisten mengerjakan ini?
                  </p>
                  <p className="mt-1">
                    Kalau tidak selesai sampai tenggatnya, dimensi yang dipakai misi ini turun{" "}
                    <span className="font-semibold text-bahaya">{SANKSI[jenis]} poin</span>.
                    {jenis === "monthly"
                      ? " Misi bulanan hanya bisa dibuat satu kali per bulan."
                      : jenis === "weekly"
                        ? " Misi mingguan hanya bisa dibuat satu kali per minggu."
                        : " Misi harian yang terlewat otomatis diberi satu misi ringan pengganti."}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setBuka(false)}>
                Batal
              </Button>
              <Button size="sm" loading={refresh.isPending} onClick={kirim}>
                <Sparkles className="h-4 w-4" />
                Ya, saya konsisten
              </Button>
            </div>
          </div>
        </div>,
        document.body,
      )
        : null}
    </>
  );
}
