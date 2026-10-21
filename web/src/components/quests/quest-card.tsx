"use client";

import { Check, ClipboardCheck, ImagePlus, Send, ShieldAlert, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { api, ApiError } from "@/lib/api-client";
import { DIMENSION_LABEL, QUEST_TYPES, type Quest } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DIMENSION_TONE } from "../ui/badge";
import { Button } from "../ui/button";
import { Progress } from "../ui/progress";

/** Panjang catatan bukti paling sedikit — sama dengan batas di server. */
const MIN_BUKTI = 15;

/** Ukuran gambar bukti paling besar — sama dengan batas di server (5 MB). */
const MAKS_GAMBAR = 5 * 1024 * 1024;

/**
 * Kartu misi yang masih berjalan.
 *
 * Susunannya mengikuti kerangka kartu pada referensi yang dikirim pemilik
 * produk — satu kartu berbingkai garis rambut, dengan penanda hadiah di pojok
 * kanan atas, judul, keterangan, lalu satu tombol aksi yang menempel di dasar
 * kartu. Yang TIDAK diambil dari referensi adalah gambarnya: pemilik produk
 * secara tegas meminta kartu misi tetap **tanpa gambar**, isinya saja.
 *
 * Tombol aksi diletakkan di dasar kartu (`mt-auto`) supaya seluruh kartu di
 * rel sama tinggi meski panjang judul dan keterangannya berbeda — tanpa itu,
 * kartu dengan keterangan pendek menyisakan rongga kosong di bawah tombolnya.
 *
 * Saat misi dipilih, kartunya lebih dulu menandai dirinya (bingkai violet dan
 * sedikit membesar) sebelum panel bukti menutup layar — jadi terlihat jelas
 * misi mana yang sedang dibuka. Seluruh animasinya hanya `transform` dan
 * `opacity`, dan ikut mati saat pengguna memilih "kurangi gerak".
 */
export function QuestCard({
  quest,
  onComplete,
  onReport,
  completing = false,
  tour,
}: {
  quest: Quest;
  /** Mengirim bukti penyelesaian. Panel bukti hanya menutup bila janji ini tidak gagal. */
  onComplete?: (id: string, proof: string, proofImageUrl?: string) => Promise<unknown>;
  /** Mengirim laporan harian misi mingguan/bulanan. */
  onReport?: (id: string, proof: string, proofImageUrl?: string) => Promise<unknown>;
  completing?: boolean;
  /** Nama jangkar tutorial, bila kartu ini yang disorot saat perkenalan halaman. */
  tour?: string;
}) {
  // Panel catatan dipakai untuk dua hal: menyelesaikan misi dan mengirim
  // laporan harian. `mode` menentukan mana yang sedang terbuka.
  const [mode, setMode] = useState<"complete" | "report" | null>(null);
  const [bukti, setBukti] = useState("");
  const [gambar, setGambar] = useState<File | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const cukup = bukti.trim().length >= MIN_BUKTI;

  /** Misi mingguan/bulanan dikerjakan bertahap lewat laporan harian. */
  const punyaLaporan = quest.min_laporan > 0;
  const laporanCukup = quest.jumlah_laporan >= quest.min_laporan;

  const jenis = QUEST_TYPES.find((t) => t.value === quest.type)?.label ?? quest.type;

  // Tenggat misi berkala yang ditentukan sendiri pengguna di panel AI. Dihitung
  // dari saat misi dibuat — tanggalnya yang berguna bagi pengguna, bukan
  // angka harinya.
  const tenggat = useMemo(() => {
    if (quest.type === "daily" || !quest.durasi_hari) return null;
    const mulai = new Date(quest.created_at);
    if (Number.isNaN(mulai.getTime())) return null;
    mulai.setDate(mulai.getDate() + quest.durasi_hari);
    return mulai.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  }, [quest.created_at, quest.durasi_hari, quest.type]);

  // Alamat pratinjau diturunkan dari berkasnya, bukan disimpan sebagai state.
  const pratinjau = useMemo(() => (gambar ? URL.createObjectURL(gambar) : null), [gambar]);

  // Alamat pratinjau dilepas setiap gambar berganti atau kartu dilepas, supaya
  // peramban tidak menahan berkas yang sudah tidak dipakai.
  useEffect(() => {
    return () => {
      if (pratinjau) URL.revokeObjectURL(pratinjau);
    };
  }, [pratinjau]);

  // Selama panel bukti terbuka: tombol Esc menutupnya dan halaman di belakangnya
  // tidak ikut bergulir.
  useEffect(() => {
    if (mode === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMode(null);
        setBukti("");
        setGambar(null);
        setGalat(null);
      }
    }
    document.addEventListener("keydown", onKey);
    const sebelum = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = sebelum;
    };
  }, [mode]);

  function tutup() {
    setMode(null);
    setBukti("");
    setGambar(null);
    setGalat(null);
  }

  function pilihGambar(berkas: File | null) {
    if (!berkas) return;
    if (berkas.size > MAKS_GAMBAR) {
      setGalat("Ukuran gambar maksimal 5 MB.");
      return;
    }
    setGalat(null);
    setGambar(berkas);
  }

  /**
   * Kirim catatan: menyelesaikan misi, atau mengirim laporan harian.
   *
   * Gambar diunggah lebih dulu, baru catatannya dikirim. Bila The Arbiter
   * menilai catatannya tidak menggambarkan misi, catatan tidak hilang dan
   * misi tetap berjalan — pengguna tinggal memperbaiki tulisannya.
   */
  async function kirim() {
    const kirimKe = mode === "report" ? onReport : onComplete;
    if (!cukup || mode === null || !kirimKe) return;
    setGalat(null);
    setMengirim(true);
    try {
      let alamat: string | undefined;
      if (gambar) {
        alamat = (await api.unggahGambar(gambar)).url;
      }
      await kirimKe(quest.id, bukti.trim(), alamat);
      tutup();
    } catch (e) {
      setGalat(
        e instanceof ApiError ? e.message : "Gagal mengirim catatan. Coba lagi sebentar lagi.",
      );
    } finally {
      setMengirim(false);
    }
  }

  // Satu aksi utama sesuai keadaan misi, dipakai bersama oleh bentuk kartu dan
  // bentuk baris supaya aturannya tidak mungkin berbeda di antara keduanya.
  // Untuk misi berkala, laporan harian adalah langkah pertama — jadi tombol
  // laporannya yang menjadi aksi utama, dan penyelesaian misi menyusul setelah
  // laporannya cukup (aturannya ditegakkan server: penyelesaian dijawab 422
  // bila belum). Kemajuannya sudah terbaca di baris keterangan (mis. "laporan
  // 0/3 hari"), jadi tidak perlu kalimat penjelas tambahan.
  const aksi = (
    <>
      {punyaLaporan && !laporanCukup && onReport ? (
        <Button size="sm" onClick={() => setMode("report")}>
          <ClipboardCheck className="h-4 w-4" />
          Laporan hari ini
        </Button>
      ) : null}

      {punyaLaporan && laporanCukup && onReport && !quest.lapor_hari_ini ? (
        <Button size="sm" variant="ghost" onClick={() => setMode("report")}>
          <ClipboardCheck className="h-4 w-4" />
          Kirim laporan hari ini
        </Button>
      ) : null}

      {!punyaLaporan || laporanCukup ? (
        onComplete ? (
          <Button size="sm" onClick={() => setMode("complete")} disabled={completing}>
            <Sparkles className="h-4 w-4" />
            Kerjakan &amp; kirim bukti
          </Button>
        ) : null
      ) : null}
    </>
  );

  const terpilih = mode !== null;

  return (
    <>
      <article
        data-tour={tour}
        data-terpilih={terpilih ? "ya" : undefined}
        className={cn(
          "anim-rise flex flex-col rounded-2xl border bg-surface/84 p-4",
          "transition duration-150 ease-out",
          // Keadaan terpilih sengaja hanya bingkai + sedikit membesar: cukup
          // terlihat selama 180 ms sebelum lapisan gelap panel menutupinya.
          terpilih
            ? "scale-[1.03] border-arcana/70 bg-surface"
            : "border-line/45 hover:border-line/80",
        )}
      >
        {/* Baris kepala: dimensi di kiri, hadiah XP di pojok kanan — mengikuti
            penanda di pojok kartu referensi, dan menggantikan baris keterangan
            yang dulu mengulang nama dimensinya di bawah. */}
        <div className="flex items-start justify-between gap-3">
          <span
            className={cn(
              "pt-0.5 text-[10px] font-semibold tracking-[.14em] uppercase",
              quest.dimension ? DIMENSION_TONE[quest.dimension].text : "text-mist",
            )}
          >
            {quest.dimension ? DIMENSION_LABEL[quest.dimension] : "Umum"}
          </span>
          <span className="shrink-0 rounded-md bg-arcana/10 px-2 py-0.5 text-[11px] font-bold text-arcana tabular-nums">
            +{quest.xp_reward} XP
          </span>
        </div>

        <h3 className="mt-2.5 text-sm leading-snug font-semibold text-white">{quest.title}</h3>

        {quest.description ? (
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-mist">
            {quest.description}
          </p>
        ) : null}

        {/* Sanksi yang dijanjikan saat misi dibuat lewat panel AI. Ditulis AI
            sekali dan disimpan apa adanya, jadi yang dibaca di sini sama persis
            dengan yang disetujui pengguna. */}
        {quest.konsekuensi ? (
          <p className="mt-2 flex gap-1.5 rounded-lg border border-bahaya/25 bg-bahaya/5 px-2 py-1.5 text-[11px] leading-relaxed text-mist">
            <ShieldAlert className="mt-px h-3.5 w-3.5 shrink-0 text-bahaya" aria-hidden />
            <span>{quest.konsekuensi}</span>
          </p>
        ) : null}

        {/* Satu baris keterangan saja: jenis misi, lalu kemajuan laporan untuk
            misi berkala. Nama dimensinya sudah pindah ke baris kepala. */}
        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-mist">
          <span>{jenis}</span>
          {tenggat ? (
            <>
              <span aria-hidden>·</span>
              <span>tenggat {tenggat}</span>
            </>
          ) : null}
          {punyaLaporan ? (
            <>
              <span aria-hidden>·</span>
              <span className={cn("font-semibold", laporanCukup ? "text-karma" : "text-white")}>
                Laporan {quest.jumlah_laporan}/{quest.min_laporan} hari
              </span>
              {quest.lapor_hari_ini ? (
                <span className="inline-flex items-center gap-1 font-medium text-karma">
                  <Check className="h-3.5 w-3.5" />
                  hari ini terkirim
                </span>
              ) : null}
            </>
          ) : null}
        </p>

        {punyaLaporan ? (
          <Progress
            className="mt-2 h-1"
            value={(quest.jumlah_laporan / quest.min_laporan) * 100}
            label={`Laporan harian ${quest.jumlah_laporan} dari ${quest.min_laporan}`}
          />
        ) : null}

        {/* Aksi menempel di dasar kartu supaya semua kartu sama tinggi, dan
            tombolnya selebar kartu. */}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 [&>*]:flex-1">{aksi}</div>
      </article>

      {/* Panel bukti — muncul hanya untuk misi yang sedang dikerjakan.
          Sengaja tanpa pustaka animasi: panelnya cukup memudar naik sekali saat
          dibuka, dan begitu ditutup langsung dilepas dari halaman. Kalau
          pelepasan menunggu animasi selesai, panel bisa tertinggal menutupi
          seluruh layar ketika peramban menahan gambar (mis. tab di belakang).

          Panelnya dipasang di `document.body` lewat portal, bukan di dalam
          kartu. Kartu misi kini duduk di dalam cincin yang memakai
          `transform` (rotateY/translateZ) — dan transformasi apa pun membuat
          elemen itu jadi acuan bagi keturunan `position: fixed`. Tanpa portal,
          panelnya tidak lagi menempel di layar: diukur di 390 px ia hanya
          selebar 258 px dengan 217 px bagian atasnya berada di luar layar. */}
      {mode !== null && typeof document !== "undefined"
        ? createPortal(
            <div
              className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-void/80 sm:items-center sm:p-6"
              onClick={tutup}
              role="presentation"
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label={mode === "report" ? "Laporan hari ini" : "Bukti pengerjaan"}
                onClick={(event) => event.stopPropagation()}
                className="anim-sheet max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-line bg-surface p-4 sm:rounded-2xl sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-arcana">
                      <Sparkles className="h-3.5 w-3.5" />
                      {mode === "report" ? "Laporan hari ini" : "Bukti pengerjaan"}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-white">{quest.title}</h3>
                  </div>
                  <Button size="sm" variant="ghost" aria-label="Tutup panel bukti" onClick={tutup}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* Instruksi lengkap misi ditampilkan di sini — di kartunya cukup
                    ringkasan tiga baris, jadi tidak ada teks yang terpotong tanpa
                    bisa dibaca. */}
                <p className="mt-3 text-xs leading-relaxed text-mist">{quest.description}</p>

                <div className="mt-4 space-y-1.5">
                  <label
                    htmlFor={`bukti-${quest.id}`}
                    className="block text-xs font-semibold text-white"
                  >
                    {mode === "report" ? "Catatan laporan hari ini" : "Catatan bukti"}{" "}
                    <span className="text-arcana">(wajib)</span>
                  </label>
                  <textarea
                    id={`bukti-${quest.id}`}
                    value={bukti}
                    onChange={(e) => {
                      setBukti(e.target.value);
                      setGalat(null);
                    }}
                    rows={4}
                    maxLength={1000}
                    autoFocus
                    placeholder={
                      mode === "report"
                        ? "Mis. hari ini latihan kekuatan 25 menit: push up 3 set dan plank 1 menit."
                        : "Mis. sudah jalan cepat 20 menit pagi ini, badan terasa lebih segar."
                    }
                    className="w-full resize-none rounded-lg border border-line bg-surface2/60 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-mist focus:border-arcana/60"
                  />
                  <p className="text-[11px] text-mist">
                    {cukup
                      ? "Tulis apa yang benar-benar kamu kerjakan, bukan sekadar menyalin judul misinya."
                      : `Ceritakan pengerjaanmu minimal ${MIN_BUKTI} huruf (${bukti.trim().length}/${MIN_BUKTI}).`}
                  </p>
                </div>

                <div className="mt-3 space-y-1.5">
                  <span className="block text-xs font-semibold text-white">
                    Gambar bukti <span className="font-normal text-mist">(opsional)</span>
                  </span>

                  {pratinjau ? (
                    <div className="flex items-center gap-3 rounded-lg border border-line bg-surface2/40 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={pratinjau}
                        alt="Pratinjau gambar bukti"
                        className="h-14 w-14 rounded-md object-cover"
                      />
                      <span className="min-w-0 flex-1 truncate text-xs text-mist">{gambar?.name}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Hapus gambar"
                        onClick={() => setGambar(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <label
                      htmlFor={`gambar-${quest.id}`}
                      className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-surface2/30 px-3 py-2.5 text-xs text-mist transition hover:border-arcana/50 hover:text-white"
                    >
                      <ImagePlus className="h-4 w-4" />
                      Tambahkan gambar (JPG, PNG, atau WebP — maks 5 MB)
                    </label>
                  )}

                  <input
                    id={`gambar-${quest.id}`}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => pilihGambar(e.target.files?.[0] ?? null)}
                  />
                </div>

                {galat ? (
                  <p
                    role="alert"
                    className="mt-3 rounded-lg border border-rose-400/40 bg-rose-400/10 px-3 py-2 text-xs leading-relaxed text-rose-200"
                  >
                    {galat}
                  </p>
                ) : null}

                <p className="mt-3 text-[11px] leading-relaxed text-mist">
                  {mode === "report"
                    ? "Laporan dinilai dengan aturan yang sama seperti bukti misi — dan hanya satu laporan per hari."
                    : "Misi hanya bisa ditandai selesai setelah catatan buktinya diisi dan dinilai sesuai dengan misinya."}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={tutup} disabled={mengirim}>
                    Batal
                  </Button>
                  <Button size="sm" loading={mengirim} disabled={!cukup} onClick={kirim}>
                    <Send className="h-4 w-4" />
                    {mode === "report" ? "Kirim laporan hari ini" : "Selesaikan misi"}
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
