"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ClipboardCheck, Gift, ImagePlus, Send, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { NATIVE, NATIVE_API_URL } from "@/lib/platform";
import type { Quest } from "@/lib/types";
import { DIMENSION_LABEL } from "@/lib/types";
import { relativeTime } from "@/lib/utils";
import { DimensionBadge, QuestTypeBadge, StatusBadge } from "./ui/badge";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";

/** Panjang catatan bukti paling sedikit — sama dengan batas di server. */
const MIN_BUKTI = 15;

/** Ukuran gambar bukti paling besar — sama dengan batas di server (5 MB). */
const MAKS_GAMBAR = 5 * 1024 * 1024;

/** Alamat gambar bukti yang bisa dibuka peramban. */
function alamatGambar(path: string) {
  return NATIVE ? `${NATIVE_API_URL}${path}` : `/api${path}`;
}

export function QuestCard({
  quest,
  onComplete,
  onReport,
  onClaim,
  completing = false,
  claiming = false,
}: {
  quest: Quest;
  /** Mengirim bukti penyelesaian. Panel bukti hanya menutup bila janji ini tidak gagal. */
  onComplete?: (id: string, proof: string, proofImageUrl?: string) => Promise<unknown>;
  /** Mengirim laporan harian misi mingguan/bulanan. */
  onReport?: (id: string, proof: string, proofImageUrl?: string) => Promise<unknown>;
  onClaim?: (id: string) => void;
  completing?: boolean;
  claiming?: boolean;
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

  // Alamat pratinjau diturunkan dari berkasnya, bukan disimpan sebagai state.
  const pratinjau = useMemo(() => (gambar ? URL.createObjectURL(gambar) : null), [gambar]);

  // Alamat pratinjau dilepas setiap gambar berganti atau kartu dilepas, supaya
  // peramban tidak menahan berkas yang sudah tidak dipakai.
  useEffect(() => {
    return () => {
      if (pratinjau) URL.revokeObjectURL(pratinjau);
    };
  }, [pratinjau]);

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

  const sudahSelesai = quest.status !== "active";

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      className="panel panel-glow flex flex-col gap-3 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold leading-snug text-white sm:text-base">{quest.title}</h3>
        <span className="shrink-0 rounded-lg border border-aurum/40 bg-aurum/10 px-2 py-1 text-xs font-bold text-aurum">
          +{quest.xp_reward} XP
        </span>
      </div>

      {quest.description ? (
        <p className="text-sm leading-relaxed text-mist">{quest.description}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <QuestTypeBadge type={quest.type} />
        <DimensionBadge dimension={quest.dimension} />
        <StatusBadge status={quest.status} />
        {quest.completed_at ? (
          <span className="text-[11px] text-mist/70">selesai {relativeTime(quest.completed_at)}</span>
        ) : null}
      </div>

      {punyaLaporan && quest.status === "active" ? (
        <div className="space-y-2 rounded-xl border border-line bg-surface2/40 p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold text-white">Laporan harian</p>
            <span className="text-[11px] font-medium text-mist">
              {quest.jumlah_laporan} dari {quest.min_laporan} hari
            </span>
          </div>
          <Progress
            value={(quest.jumlah_laporan / quest.min_laporan) * 100}
            label={`Laporan harian ${quest.jumlah_laporan} dari ${quest.min_laporan}`}
          />
          <p className="text-[11px] leading-relaxed text-mist">
            {laporanCukup
              ? "Laporan hariannya sudah cukup — misi ini sudah bisa kamu selesaikan."
              : "Misi ini dikerjakan bertahap: kirim satu laporan setiap hari sampai laporannya cukup."}
          </p>
        </div>
      ) : null}

      {/* Misi harian yang terlewat dijelaskan apa adanya, supaya penurunan
          dimensinya tidak terasa seperti kesalahan aplikasi. */}
      {quest.status === "expired" ? (
        <p className="rounded-xl border border-raga/30 bg-raga/5 p-3 text-[11px] leading-relaxed text-mist">
          Misi harian ini terlewat, jadi misi ini sudah ditutup dan nilai dimensi{" "}
          <span className="font-semibold text-white">
            {quest.dimension ? DIMENSION_LABEL[quest.dimension] : "terkait"}
          </span>{" "}
          turun sedikit. Tidak apa-apa — mulai lagi dari misi hari ini.
        </p>
      ) : null}

      <AnimatePresence initial={false}>
        {mode !== null && quest.status === "active" ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="space-y-3 rounded-xl border border-arcana/30 bg-arcana/5 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-arcana">
                <Sparkles className="h-3.5 w-3.5" />
                {mode === "report"
                  ? "Laporan hari ini — The Arbiter menilainya"
                  : "Bukti pengerjaan — The Arbiter menilainya"}
              </p>

              <div className="space-y-1.5">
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
                  rows={3}
                  maxLength={1000}
                  autoFocus
                  placeholder={
                    mode === "report"
                      ? "Mis. hari ini latihan kekuatan 25 menit: push up 3 set dan plank 1 menit."
                      : "Mis. sudah jalan cepat 20 menit pagi ini, badan terasa lebih segar."
                  }
                  className="w-full resize-none rounded-lg border border-line bg-surface2/60 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-mist/60 focus:border-arcana/60"
                />
                <p className="text-[11px] text-mist">
                  {cukup
                    ? "Tulis apa yang benar-benar kamu kerjakan, bukan sekadar menyalin judul misinya."
                    : `Ceritakan pengerjaanmu minimal ${MIN_BUKTI} huruf (${bukti.trim().length}/${MIN_BUKTI}).`}
                </p>
              </div>

              <div className="space-y-1.5">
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
                  className="rounded-lg border border-rose-400/40 bg-rose-400/10 px-3 py-2 text-xs leading-relaxed text-rose-200"
                >
                  {galat}
                </p>
              ) : null}

              <p className="text-[11px] leading-relaxed text-mist">
                {mode === "report"
                  ? "Laporan dinilai dengan aturan yang sama seperti bukti misi — dan hanya satu laporan per hari."
                  : "Misi hanya bisa ditandai selesai setelah catatan buktinya diisi dan dinilai sesuai dengan misinya."}
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {sudahSelesai && (quest.proof || quest.proof_feedback) ? (
        <div className="space-y-2 rounded-xl border border-line bg-surface2/40 p-3">
          {quest.proof ? (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-white">Bukti yang kamu kirim</p>
              <p className="text-xs leading-relaxed text-mist">{quest.proof}</p>
            </div>
          ) : null}

          {quest.proof_image_url && !NATIVE ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={alamatGambar(quest.proof_image_url)}
              alt="Gambar bukti pengerjaan"
              className="max-h-48 w-full rounded-lg border border-line object-cover"
            />
          ) : null}

          {quest.proof_feedback ? (
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-arcana">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {quest.proof_feedback}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center justify-end gap-2 pt-1">
        {quest.status === "active" && (onComplete || onReport) ? (
          mode !== null ? (
            <>
              <Button size="sm" variant="ghost" onClick={tutup} disabled={mengirim}>
                Batal
              </Button>
              <Button size="sm" loading={mengirim} disabled={!cukup} onClick={kirim}>
                <Send className="h-4 w-4" />
                {mode === "report" ? "Kirim laporan hari ini" : "Selesaikan misi"}
              </Button>
            </>
          ) : (
            <>
              {punyaLaporan && onReport ? (
                quest.lapor_hari_ini ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-karma">
                    <Check className="h-4 w-4" />
                    Laporan hari ini sudah terkirim
                  </span>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => setMode("report")}>
                    <ClipboardCheck className="h-4 w-4" />
                    Kirim laporan hari ini
                  </Button>
                )
              ) : null}

              {onComplete ? (
                <Button
                  size="sm"
                  onClick={() => setMode("complete")}
                  disabled={completing || (punyaLaporan && !laporanCukup)}
                  title={
                    punyaLaporan && !laporanCukup
                      ? `Misi ini baru bisa diselesaikan setelah laporan hariannya cukup (${quest.jumlah_laporan} dari ${quest.min_laporan} hari).`
                      : undefined
                  }
                >
                  <Sparkles className="h-4 w-4" />
                  Kerjakan &amp; kirim bukti
                </Button>
              ) : null}
            </>
          )
        ) : null}

        {quest.status === "completed" && onClaim ? (
          <Button size="sm" loading={claiming} onClick={() => onClaim(quest.id)}>
            <Gift className="h-4 w-4" />
            Klaim hadiah
          </Button>
        ) : null}

        {quest.status === "claimed" ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-karma">
            <Check className="h-4 w-4" />
            Sudah diklaim
          </span>
        ) : null}
      </div>
    </motion.article>
  );
}
