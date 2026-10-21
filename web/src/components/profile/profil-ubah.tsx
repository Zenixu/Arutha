"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ImageUp, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { meKey, useMe } from "@/hooks/use-me";
import { api, ApiError } from "@/lib/api-client";
import type { Me } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useToast } from "../toast";
import { Button } from "../ui/button";

/** Batas panjang bio, sejalan dengan pagar yang sama di server. */
const BATAS_BIO = 200;

function FotoProfil({ src, nama }: { src: string | null; nama: string }) {
  const [alamat, setAlamat] = useState<string | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    if (!src?.startsWith("/uploads/")) return;
    let hidup = true;
    let blob: string | null = null;
    void api.ambilGambar(src).then((url) => {
      if (hidup) {
        blob = url;
        setAlamat(url);
      } else URL.revokeObjectURL(url);
    }).catch(() => setGagal(true));
    return () => {
      hidup = false;
      if (blob) URL.revokeObjectURL(blob);
    };
  }, [src]);

  const sumber = alamat ?? (src && !src.startsWith("/uploads/") ? src : null);
  if (!sumber || gagal) return <span className="text-2xl font-black text-void">{nama.charAt(0).toUpperCase()}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={sumber} alt="Pratinjau foto profil" className="h-full w-full object-cover" />
  );
}

/**
 * Tombol "Ubah profil" beserta panelnya.
 *
 * Dipisah dari kartu karakter supaya kartunya tidak perlu tahu apa-apa soal
 * penyuntingan. Panelnya baru dipasang saat dibuka, jadi isian di dalamnya
 * selalu mulai dari nilai terkini tanpa perlu disetel ulang.
 */
export function TombolUbahProfil({ className, ringkas = false }: { className?: string; ringkas?: boolean }) {
  const [terbuka, setTerbuka] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className={className}
        onClick={() => setTerbuka(true)}
        aria-haspopup="dialog"
      >
        <ImageUp className="h-3.5 w-3.5" aria-hidden />
        {ringkas ? (
          <>
            <span className="hidden sm:inline">Ubah profil</span>
            <span className="sm:hidden">Ubah</span>
          </>
        ) : (
          "Ubah profil"
        )}
      </Button>
      {terbuka ? <PanelUbahProfil onTutup={() => setTerbuka(false)} /> : null}
    </>
  );
}

/**
 * Panel penyuntingan foto dan bio.
 *
 * Fotonya diunggah begitu dipilih, bukan saat disimpan. Alasannya: pengubahan
 * ke WebP dan pengunggahannya butuh waktu, dan kalau keduanya menunggu tombol
 * Simpan, pengguna mengira tombolnya tidak bekerja. Dengan cara ini, menekan
 * Simpan hanya menulis dua kolom teks.
 */
function PanelUbahProfil({ onTutup }: { onTutup: () => void }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);

  const [bio, setBio] = useState(me.data.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(me.data.avatar_url ?? "");
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  const [mengunggah, setMengunggah] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);

  const berkasRef = useRef<HTMLInputElement>(null);

  // Alamat pratinjau menahan berkas di memori sampai dilepas; tanpa ini setiap
  // kali pengguna berganti foto, foto sebelumnya tetap tergantung di memori.
  useEffect(() => {
    return () => {
      if (pratinjau) URL.revokeObjectURL(pratinjau);
    };
  }, [pratinjau]);

  useEffect(() => {
    function onTombol(event: KeyboardEvent) {
      if (event.key === "Escape") onTutup();
    }
    document.addEventListener("keydown", onTombol);
    return () => document.removeEventListener("keydown", onTombol);
  }, [onTutup]);

  const nama = me.data.name?.trim() || me.data.username;
  const sumberFoto = pratinjau ?? (avatarUrl || null);
  const bioBersih = bio.trim();
  const terlaluPanjang = bioBersih.length > BATAS_BIO;
  const sibuk = mengunggah || menyimpan;

  async function pilihBerkas(event: ChangeEvent<HTMLInputElement>) {
    const berkas = event.target.files?.[0];
    // Dikosongkan supaya berkas yang sama bisa dipilih lagi setelah gagal.
    event.target.value = "";
    if (!berkas) return;

    setPratinjau(URL.createObjectURL(berkas));
    setMengunggah(true);
    try {
      const { url } = await api.unggahGambar(berkas);
      setAvatarUrl(url);
    } catch (error) {
      setPratinjau(null);
      push({
        kind: "error",
        title: "Gagal mengunggah foto",
        desc: error instanceof ApiError ? error.message : "Coba lagi sebentar lagi.",
      });
    } finally {
      setMengunggah(false);
    }
  }

  async function simpan() {
    if (terlaluPanjang) return;

    setMenyimpan(true);
    try {
      const hasil = await api.updateProfil({ bio: bioBersih, avatar_url: avatarUrl });
      queryClient.setQueryData<Me>(meKey, (lama) =>
        lama ? { ...lama, bio: hasil.bio, avatar_url: hasil.avatar_url } : lama,
      );
      queryClient.invalidateQueries({ queryKey: meKey });
      push({ kind: "success", title: "Profil diperbarui", desc: "Perubahannya sudah tersimpan." });
      onTutup();
    } catch (error) {
      push({
        kind: "error",
        title: "Gagal menyimpan profil",
        desc: error instanceof ApiError ? error.message : "Coba lagi sebentar lagi.",
      });
    } finally {
      setMenyimpan(false);
    }
  }

  // Panelnya dipasang di `document.body`, bukan di dalam kartu.
  //
  // Kartu karakter memakai animasi `anim-rise` yang berakhir pada
  // `transform: translateY(0)`. Transformasi apa pun — termasuk yang bernilai
  // nol — membuat elemen itu jadi acuan bagi keturunan `position: fixed`, jadi
  // latar panel ini tadinya hanya menutupi sekotak kecil di dalam kartu dan
  // sisa halaman tidak ikut meredup. Dipindah ke body, acuannya kembali ke
  // layar.
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-void/80 sm:items-center sm:p-6"
      onClick={onTutup}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ubah profil"
        onClick={(event) => event.stopPropagation()}
        className="anim-sheet max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-line bg-surface p-4 sm:rounded-2xl sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white">Ubah profil</h3>
            <p className="mt-0.5 text-xs text-mist">Foto dan bio yang tampil di halaman Karakter.</p>
          </div>
          <Button size="sm" variant="ghost" aria-label="Tutup panel ubah profil" onClick={onTutup}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Foto — persegi, bukan bulat, mengikuti gaya halaman Karakter. */}
        <div className="mt-4 flex items-center gap-4">
          <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-aurum text-2xl font-black text-void">
            <FotoProfil src={sumberFoto} nama={nama} />
          </span>

          <div className="min-w-0 space-y-2">
            <input
              ref={berkasRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={pilihBerkas}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={mengunggah}
              disabled={sibuk}
              onClick={() => berkasRef.current?.click()}
            >
              {mengunggah ? "Mengunggah…" : sumberFoto ? "Ganti foto" : "Pilih foto"}
            </Button>
            {sumberFoto ? (
              <button
                type="button"
                disabled={sibuk}
                onClick={() => {
                  setPratinjau(null);
                  setAvatarUrl("");
                }}
                className="flex items-center gap-1.5 text-xs text-mist transition hover:text-bahaya disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                Hapus foto
              </button>
            ) : null}
            <p className="text-[11px] leading-relaxed text-mist">
              Otomatis diubah ke WebP supaya ringan.
            </p>
          </div>
        </div>

        {/* Bio */}
        <div className="mt-5 space-y-1.5">
          <label htmlFor="bio-profil" className="block text-sm font-medium text-mist">
            Bio
          </label>
          <textarea
            id="bio-profil"
            rows={3}
            maxLength={BATAS_BIO}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            placeholder="Satu-dua baris tentang dirimu."
            className={cn(
              "w-full resize-none rounded-xl border bg-void2/70 px-3.5 py-2.5 text-sm text-white placeholder:text-mist",
              "transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30",
              terlaluPanjang ? "border-bahaya/60" : "border-line",
            )}
          />
          <p className={cn("text-right text-[11px]", terlaluPanjang ? "text-bahaya" : "text-mist")}>
            {bioBersih.length}/{BATAS_BIO}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onTutup} disabled={menyimpan}>
            Batal
          </Button>
          <Button type="button" size="sm" loading={menyimpan} disabled={sibuk} onClick={simpan}>
            Simpan
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
