"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCheck, ChevronDown, Mail as MailIcon, MailOpen, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  useBacaSemuaSurat,
  useBacaSurat,
  useHapusSurat,
  useHapusSuratDibaca,
  useMail,
} from "@/hooks/use-mail";
import { MAIL_KIND_LABEL, type Mail, type Mailbox } from "@/lib/types";
import { cn, formatDateTime, relativeTime } from "@/lib/utils";
import { Memuat } from "./ui/memuat";
import { Panel, PanelHeader } from "./ui/panel";

/** Satu surat di daftar — dibuka dengan sekali tekan. */
function BarisSurat({
  surat,
  terbuka,
  onToggle,
  onHapus,
  menghapus,
  index,
}: {
  surat: Mail;
  terbuka: boolean;
  onToggle: () => void;
  onHapus: () => void;
  menghapus: boolean;
  index: number;
}) {
  const belumDibaca = !surat.dibaca;
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index, 8) * 0.03 }}
      className={cn(
        "overflow-hidden rounded-xl border transition",
        belumDibaca ? "border-arcana/35 bg-arcana/[0.06]" : "border-line bg-white/[0.02]",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={terbuka}
        className="flex w-full items-start gap-3 px-3 py-3 text-left transition hover:bg-white/[0.04]"
      >
        <span
          className={cn(
            "mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full",
            belumDibaca ? "bg-arcana/15 text-arcana" : "bg-white/5 text-mist",
          )}
        >
          {belumDibaca ? <MailIcon className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "text-sm",
                belumDibaca ? "font-semibold text-white" : "font-medium text-mist",
              )}
            >
              {surat.judul}
            </span>
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
                surat.jenis === "admin"
                  ? "border-arcana/40 bg-arcana/10 text-arcana"
                  : "border-line bg-white/5 text-mist",
              )}
            >
              {MAIL_KIND_LABEL[surat.jenis]}
            </span>
            {belumDibaca ? (
              <span className="h-1.5 w-1.5 rounded-full bg-arcana" aria-label="Belum dibaca" />
            ) : null}
          </span>
          <span className="mt-0.5 block text-[11px] text-mist">
            {relativeTime(surat.dibuat)} · {formatDateTime(surat.dibuat)}
          </span>
          {!terbuka ? (
            <span className="mt-1 block truncate text-xs text-mist">{surat.isi}</span>
          ) : null}
        </span>

        <ChevronDown
          className={cn(
            "mt-1 h-4 w-4 shrink-0 text-mist transition-transform",
            terbuka && "rotate-180",
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {terbuka ? (
          <motion.div
            key="isi"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="border-t border-line/70 px-3 py-3 pl-15">
              <p className="text-sm leading-relaxed whitespace-pre-line text-mist">
                {surat.isi}
              </p>
              {/* Hapus baru muncul setelah suratnya dibaca — server juga
                  menolak menghapus surat yang belum dibaca, jadi tombol ini
                  tidak pernah menjanjikan sesuatu yang gagal. */}
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={onHapus}
                  disabled={menghapus}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-mist transition hover:border-bahaya/40 hover:bg-bahaya/10 hover:text-bahaya disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus surat
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.li>
  );
}

/** Tengah malam hari ini — dipakai untuk memutuskan "Hari ini" dari tanggalnya,
 *  bukan dari hitungan 24 jam, supaya surat pukul 23.00 kemarin tidak ikut
 *  terbaca sebagai hari ini. */
function awalHari(zaman: number) {
  const d = new Date(zaman);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Umur surat: kelompok yang dipakai untuk memisah daftar. */
function kelompokSurat(dibuat: string): string {
  const zaman = new Date(dibuat).getTime();
  if (Number.isNaN(zaman)) return "Lebih lama";

  const hariIni = awalHari(Date.now());
  if (zaman >= hariIni) return "Hari ini";
  if (zaman >= hariIni - 6 * 86_400_000) return "Minggu ini";
  return "Lebih lama";
}

const URUTAN_KELOMPOK = ["Hari ini", "Minggu ini", "Lebih lama"];

/**
 * Kotak surat pengguna.
 *
 * `initial` berasal dari render server di web, jadi daftar surat sudah lengkap
 * saat halaman pertama kali tampil. Di Android data diambil di perangkat.
 */
export function MailView({ initial }: { initial?: Mailbox | null }) {
  const { data, isPending } = useMail(initial);
  const baca = useBacaSurat();
  const bacaSemua = useBacaSemuaSurat();
  const hapus = useHapusSurat();
  const hapusDibaca = useHapusSuratDibaca();
  const [terbuka, setTerbuka] = useState<string | null>(null);

  if (isPending || !data) {
    return <Memuat label="Menyiapkan kotak surat…" />;
  }

  const belumDibaca = data.belum_dibaca;
  const adaDibaca = data.surat.some((surat) => surat.dibaca);

  function buka(surat: Mail) {
    const berikutnya = terbuka === surat.id ? null : surat.id;
    setTerbuka(berikutnya);
    if (berikutnya && !surat.dibaca) {
      baca.mutate(surat.id);
    }
  }

  function hapusSatu(surat: Mail) {
    if (terbuka === surat.id) setTerbuka(null);
    hapus.mutate(surat.id);
  }

  // Surat yang sudah dibaca bisa menumpuk tanpa batas kalau hanya ditandai
  // "dibaca". Tombol ini membersihkannya sekaligus; surat yang belum dibaca
  // sengaja tidak ikut supaya pengumuman admin tidak hilang sebelum terbaca.
  function hapusSemuaDibaca() {
    if (!window.confirm("Hapus semua surat yang sudah dibaca? Surat yang belum dibaca tetap disimpan.")) {
      return;
    }
    setTerbuka(null);
    hapusDibaca.mutate();
  }

  return (
    <Panel>
      <PanelHeader
        icon={<MailIcon className="h-5 w-5" />}
        title="Kotak Surat"
        desc={
          belumDibaca > 0
            ? `${belumDibaca} surat belum dibaca dari ${data.jumlah} surat.`
            : `Semua ${data.jumlah} surat sudah dibaca.`
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            {adaDibaca ? (
              <button
                type="button"
                onClick={hapusSemuaDibaca}
                disabled={hapusDibaca.isPending}
                className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs font-medium text-mist transition hover:border-bahaya/40 hover:bg-bahaya/10 hover:text-bahaya disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                Hapus yang dibaca
              </button>
            ) : null}
            {belumDibaca > 0 ? (
              <button
                type="button"
                onClick={() => bacaSemua.mutate()}
                disabled={bacaSemua.isPending}
                className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs font-medium text-mist transition hover:bg-white/5 hover:text-white disabled:opacity-50"
              >
                <CheckCheck className="h-4 w-4" />
                Tandai semua dibaca
              </button>
            ) : null}
          </div>
        }
      />

      {data.jumlah === 0 ? (
        <div className="rounded-xl border border-dashed border-line px-5 py-12 text-center">
          <MailOpen className="mx-auto h-6 w-6 text-mist" />
          <p className="mt-3 text-sm font-medium text-white">Kotak suratmu masih kosong</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-mist">
            Surat dari Arutha dan pengumuman dari admin akan muncul di sini. Selesaikan
            perkenalanmu lebih dulu agar surat sambutan terkirim.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {URUTAN_KELOMPOK.map((nama) => {
            const isi = data.surat.filter((surat) => kelompokSurat(surat.dibuat) === nama);
            if (isi.length === 0) return null;

            const belumDibacaKelompok = isi.filter((surat) => !surat.dibaca).length;

            return (
              <section key={nama}>
                <h3 className="flex items-baseline gap-2 border-b border-line pb-2 text-[11px] font-semibold tracking-wider text-mist uppercase">
                  {nama}
                  <span className="ml-auto font-normal tracking-normal normal-case">
                    {belumDibacaKelompok > 0 ? `${belumDibacaKelompok} belum dibaca · ` : ""}
                    {isi.length} surat
                  </span>
                </h3>
                <ul className="mt-2 flex flex-col gap-2">
                  {isi.map((surat, i) => (
                    <BarisSurat
                      key={surat.id}
                      surat={surat}
                      index={i}
                      terbuka={terbuka === surat.id}
                      onToggle={() => buka(surat)}
                      onHapus={() => hapusSatu(surat)}
                      menghapus={hapus.isPending && hapus.variables === surat.id}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
