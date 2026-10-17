"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { DIMENSION_LABEL, DIMENSIONS, type PenggunaAdmin } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { NAMA_LANGKA } from "../profile/talent-gacha";
import { useToast } from "../toast";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Lipat } from "../ui/lipat";
import { riwayatKey } from "./antrean-pengajuan";
import { Kelompok, Kosong, Kotak, Lencana, tanggal } from "./bagian";

/** Kunci kueri daftar pengguna. Pencarian jadi bagian kuncinya. */
export const penggunaKey = (cari: string) => ["admin-pengguna", cari] as const;

/**
 * Tab "Pengguna": cari satu akun, lalu kelola.
 *
 * Setiap akun dilipat (`Lipat`) supaya daftarnya tetap bisa dipindai: yang
 * terlihat hanya nama, tingkat, dan keadaannya. Tindakan admin baru muncul
 * setelah barisnya dibuka — halaman yang menampilkan semua formulir sekaligus
 * membuat admin mudah salah baris, dan salah baris di sini tidak bisa dibatalkan.
 */
export function KelolaPengguna() {
  const [cari, setCari] = useState("");
  const [tanya, setTanya] = useState("");

  // Menunda pencarian 350 ms supaya tidak ada satu permintaan per ketikan.
  useEffect(() => {
    const t = setTimeout(() => setTanya(cari.trim()), 350);
    return () => clearTimeout(t);
  }, [cari]);

  const { data, isFetching } = useQuery({
    queryKey: penggunaKey(tanya),
    queryFn: () => api.adminCariPengguna(tanya),
    staleTime: 15_000,
  });

  const daftar: PenggunaAdmin[] = data?.pengguna ?? [];

  return (
    <div className="space-y-6">
      <Kelompok
        judul="Cari pengguna"
        keterangan="Nama, nama pengguna, atau surel. Kosongkan untuk melihat akun terbaru."
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-mist"
            aria-hidden
          />
          <input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="mis. aruthtale atau @aruth"
            aria-label="Cari pengguna"
            className="h-11 w-full rounded-xl border border-line bg-void2/70 pr-10 pl-10 text-sm text-white placeholder:text-mist transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30"
          />
          {isFetching ? (
            <Loader2
              className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 animate-spin text-mist"
              aria-hidden
            />
          ) : null}
        </div>
        <p className="mt-2 text-xs text-mist">
          {isFetching && daftar.length === 0
            ? "Mencari…"
            : `${daftar.length} akun ditampilkan${tanya ? ` untuk “${tanya}”` : " (terbaru dulu)"}.`}
        </p>
      </Kelompok>

      <Kelompok judul="Daftar akun">
        <Kotak className="divide-y divide-line">
          {daftar.length === 0 ? (
            <Kosong>
              {isFetching ? "Mencari…" : "Tidak ada akun yang cocok. Coba kata kunci lain."}
            </Kosong>
          ) : (
            daftar.map((p) => <BarisAkun key={p.id} p={p} />)
          )}
        </Kotak>
      </Kelompok>
    </div>
  );
}

/** Satu akun, bisa dilipat, berisi seluruh tindakan admin atasnya. */
function BarisAkun({ p }: { p: PenggunaAdmin }) {
  const { data } = useQuery({
    queryKey: ["admin-detail", p.id],
    queryFn: () => api.adminDetailPengguna(p.id),
    staleTime: 20_000,
  });
  const detail = data?.pengguna ?? p;

  return (
    <Lipat
      judul={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {p.nama || p.username}
          <Lencana tone="mist">@{p.username}</Lencana>
          {p.role === "admin" ? <Lencana tone="arcana">admin</Lencana> : null}
          {!p.sudah_perkenalan ? <Lencana tone="bahaya">belum perkenalan</Lencana> : null}
        </span>
      }
      ringkas={`Lv ${p.level} · ${formatNumber(p.xp)} XP · rentetan ${p.streak} · aktif ${
        p.terakhir_aktif || "belum pernah"
      }`}
      label={`Buka tindakan admin untuk ${p.username}`}
    >
      <div className="space-y-5">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3">
          <Fakta label="Surel" nilai={detail.email || "—"} />
          <Fakta label="Bergabung" nilai={tanggal(p.dibuat)} />
          <Fakta label="Terakhir aktif" nilai={p.terakhir_aktif || "belum pernah"} />
          <Fakta label="Bakat" nilai={formatNumber(detail.jumlah_bakat ?? 0)} />
          <Fakta label="Misi" nilai={formatNumber(detail.jumlah_misi ?? 0)} />
          <Fakta label="Surat" nilai={formatNumber(detail.jumlah_surat ?? 0)} />
        </dl>

        {/* Angka berdampingan dengan labelnya (aturan #66g): lima dimensi ini
            dibaca sebagai satu baris keadaan, bukan lima baris terpisah. */}
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-y border-line py-3">
          {DIMENSIONS.map((d) => (
            <p key={d} className="text-xs text-mist">
              {DIMENSION_LABEL[d]}{" "}
              <span className="ml-1 text-sm font-bold text-white tabular-nums">{p[d]}</span>
            </p>
          ))}
        </div>

        <AksiXP p={p} />
        <AksiBakat p={p} />
        <AksiSurat p={p} />
        <AksiBahaya p={p} />
      </div>
    </Lipat>
  );
}

function Fakta({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div>
      <dt className="text-[11px] text-mist">{label}</dt>
      <dd className="truncate text-sm text-white" title={nilai}>
        {nilai}
      </dd>
    </div>
  );
}

/** Judul kecil di dalam badan baris akun — tanpa kotak kedua. */
function JudulAksi({ children, nada }: { children: React.ReactNode; nada?: string }) {
  return (
    <h3 className={`text-[11px] font-semibold tracking-[0.14em] uppercase ${nada ?? "text-mist"}`}>
      {children}
    </h3>
  );
}

/** Pakai kunci admin yang sama supaya angka ringkasan ikut tersegarkan. */
function useSegarkanAdmin() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["admin-pengguna"] });
    queryClient.invalidateQueries({ queryKey: ["admin-detail"] });
    queryClient.invalidateQueries({ queryKey: ["admin-ringkasan"] });
    queryClient.invalidateQueries({ queryKey: riwayatKey });
  };
}

function pesanGalat(error: unknown) {
  return error instanceof ApiError ? error.message : "Periksa koneksi lalu coba lagi.";
}

// ── Tambah / kurangi XP ────────────────────────────────────

const XP_CEPAT = [10, 50, 100, 500];

function AksiXP({ p }: { p: PenggunaAdmin }) {
  const push = useToast((s) => s.push);
  const segarkan = useSegarkanAdmin();
  const [tambah, setTambah] = useState("50");
  const [alasan, setAlasan] = useState("");

  const kirim = useMutation({
    mutationFn: () => api.adminBeriXP(p.id, { tambah: Number(tambah), alasan: alasan.trim() }),
    onSuccess: (hasil) => {
      setAlasan("");
      segarkan();
      push({
        kind: "success",
        title: hasil.turun
          ? `XP @${p.username} dikurangi`
          : `XP @${p.username} ditambah`,
        desc: `Sekarang ${formatNumber(hasil.xp)} XP · Lv ${hasil.level}${
          hasil.naik_level ? " (naik tingkat)" : ""
        }.`,
      });
    },
    onError: (error) => push({ kind: "error", title: "Gagal memberi XP", desc: pesanGalat(error) }),
  });

  const nilai = Number(tambah);
  const sah = Number.isFinite(nilai) && nilai !== 0 && Math.abs(nilai) <= 100_000;

  return (
    <div className="space-y-2.5">
      <JudulAksi>Tambah / kurangi XP</JudulAksi>
      <div className="flex flex-wrap items-end gap-2">
        <label className="w-28">
          <span className="mb-1.5 block text-xs text-mist">Jumlah XP</span>
          <input
            type="number"
            value={tambah}
            onChange={(e) => setTambah(e.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-void2/70 px-3 text-sm text-white tabular-nums transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30"
          />
        </label>
        <label className="min-w-[12rem] flex-1">
          <span className="mb-1.5 block text-xs text-mist">Alasan (ikut tercatat)</span>
          <input
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            maxLength={200}
            placeholder="mis. hadiah lomba mingguan"
            className="h-11 w-full rounded-xl border border-line bg-void2/70 px-3 text-sm text-white placeholder:text-mist transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30"
          />
        </label>
        <Button
          loading={kirim.isPending}
          disabled={!sah}
          onClick={() => kirim.mutate()}
          className="shrink-0"
        >
          {nilai < 0 ? "Kurangi" : "Tambah"} XP
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {XP_CEPAT.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setTambah(String(n))}
            className="h-11 rounded-lg border border-line px-3 text-xs text-mist tabular-nums transition hover:border-arcana/50 hover:text-white"
          >
            +{n}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setTambah(String(-Math.abs(nilai || 10)))}
          className="h-11 rounded-lg border border-line px-3 text-xs text-mist tabular-nums transition hover:border-bahaya/50 hover:text-bahaya"
        >
          −{Math.abs(nilai || 10)}
        </button>
      </div>
      <p className="text-[11px] text-mist">
        Tingkat dihitung ulang server dari XP hasil akhir, jadi XP dan tingkat tidak pernah
        berselisih. Batas sekali beri ±100.000 XP.
      </p>
    </div>
  );
}

// ── Beri bakat ─────────────────────────────────────────────

function AksiBakat({ p }: { p: PenggunaAdmin }) {
  const push = useToast((s) => s.push);
  const segarkan = useSegarkanAdmin();
  const [pilih, setPilih] = useState("");

  const { data: codex } = useQuery({ queryKey: ["codex"], queryFn: api.codex, staleTime: 600_000 });
  const bakat = codex?.talents ?? [];

  const kirim = useMutation({
    mutationFn: () => api.adminBeriBakat(p.id, pilih),
    onSuccess: (hasil) => {
      setPilih("");
      segarkan();
      push({
        kind: "success",
        title: `${hasil.nama} diberikan ke @${p.username}`,
        desc: "Bakat pemberian admin tidak memakai jatah undian gacha pengguna.",
      });
    },
    onError: (error) => push({ kind: "error", title: "Gagal memberi bakat", desc: pesanGalat(error) }),
  });

  return (
    <div className="space-y-2.5">
      <JudulAksi>Beri bakat</JudulAksi>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-[14rem] flex-1">
          <span className="mb-1.5 block text-xs text-mist">Bakat dari katalog</span>
          <select
            value={pilih}
            onChange={(e) => setPilih(e.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-void2/70 px-3 text-sm text-white transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30"
          >
            <option value="">— pilih bakat —</option>
            {bakat.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} · {NAMA_LANGKA[(b.rarity ?? "").toLowerCase()] ?? b.rarity}
              </option>
            ))}
          </select>
        </label>
        <Button
          loading={kirim.isPending}
          disabled={!pilih}
          onClick={() => kirim.mutate()}
          className="shrink-0"
        >
          Beri bakat
        </Button>
      </div>
      <p className="text-[11px] text-mist">
        Bakat yang sudah dimiliki akun ini akan ditolak server, bukan ditimpa diam-diam.
      </p>
    </div>
  );
}

// ── Surat pribadi ──────────────────────────────────────────

function AksiSurat({ p }: { p: PenggunaAdmin }) {
  const push = useToast((s) => s.push);
  const segarkan = useSegarkanAdmin();
  const [judul, setJudul] = useState("");
  const [isi, setIsi] = useState("");

  const kirim = useMutation({
    mutationFn: () => api.adminKirimSurat(p.id, { judul: judul.trim(), isi: isi.trim() }),
    onSuccess: () => {
      setJudul("");
      setIsi("");
      segarkan();
      push({ kind: "success", title: `Surat terkirim ke @${p.username}`, desc: "Hanya akun ini yang melihatnya." });
    },
    onError: (error) => push({ kind: "error", title: "Gagal mengirim surat", desc: pesanGalat(error) }),
  });

  const sah = judul.trim().length >= 3 && isi.trim().length >= 10;

  return (
    <div className="space-y-2.5">
      <JudulAksi>Surat pribadi</JudulAksi>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Input
          label="Judul surat"
          value={judul}
          maxLength={120}
          onChange={(e) => setJudul(e.target.value)}
          placeholder="mis. Selamat atas kenaikan tingkatmu"
        />
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-sm font-medium text-mist">Isi surat</span>
          <textarea
            value={isi}
            onChange={(e) => setIsi(e.target.value)}
            rows={3}
            maxLength={4000}
            placeholder="Tulis pesan untuk akun ini saja…"
            className="w-full resize-y rounded-xl border border-line bg-void2/70 px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-mist transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30"
          />
        </label>
      </div>
      <Button loading={kirim.isPending} disabled={!sah} onClick={() => kirim.mutate()}>
        Kirim surat
      </Button>
    </div>
  );
}

// ── Tindakan merusak ───────────────────────────────────────

/**
 * Atur ulang progres dan hapus akun.
 *
 * Keduanya menuntut admin mengetik ulang username sasaran. Kesalahan termahal di
 * konsol admin bukan salah nilai, melainkan salah baris — dan itu tidak bisa
 * dicegah oleh dialog "yakin?".
 */
function AksiBahaya({ p }: { p: PenggunaAdmin }) {
  const push = useToast((s) => s.push);
  const segarkan = useSegarkanAdmin();
  const [konfirmasi, setKonfirmasi] = useState("");

  const cocok = konfirmasi.trim().toLowerCase() === p.username.trim().toLowerCase();

  const reset = useMutation({
    mutationFn: () => api.adminResetProgres(p.id, konfirmasi.trim()),
    onSuccess: () => {
      setKonfirmasi("");
      segarkan();
      push({
        kind: "success",
        title: `Progres @${p.username} diatur ulang`,
        desc: "XP, misi, dan catatan harian dikosongkan. Akunnya tetap ada.",
      });
    },
    onError: (error) => push({ kind: "error", title: "Gagal mengatur ulang", desc: pesanGalat(error) }),
  });

  const hapus = useMutation({
    mutationFn: () => api.adminHapusPengguna(p.id, konfirmasi.trim()),
    onSuccess: () => {
      setKonfirmasi("");
      segarkan();
      push({
        kind: "success",
        title: `Akun @${p.username} dihapus`,
        desc: "Seluruh datanya ikut terhapus. Tindakan ini tercatat di riwayat.",
      });
    },
    onError: (error) => push({ kind: "error", title: "Gagal menghapus akun", desc: pesanGalat(error) }),
  });

  return (
    <div className="space-y-2.5 border-t border-line pt-4">
      <JudulAksi nada="text-bahaya">Tindakan merusak</JudulAksi>
      <p className="text-xs leading-relaxed text-mist">
        Ketik <span className="font-semibold text-white">@{p.username}</span> untuk membuka
        tombolnya. Salah ketik = ditolak, jadi akun yang salah tidak mungkin tersentuh.
      </p>

      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-[12rem] flex-1">
          <span className="mb-1.5 block text-xs text-mist">Ketik username sasaran</span>
          <input
            value={konfirmasi}
            onChange={(e) => setKonfirmasi(e.target.value)}
            placeholder={p.username}
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-line bg-void2/70 px-3 text-sm text-white placeholder:text-mist/60 transition focus:border-bahaya/60 focus:outline-none focus:ring-2 focus:ring-bahaya/25"
          />
        </label>

        <Button
          variant="outline"
          disabled={!cocok}
          loading={reset.isPending}
          onClick={() => reset.mutate()}
          className="shrink-0"
        >
          Atur ulang progres
        </Button>
        <Button
          variant="danger"
          disabled={!cocok || p.role === "admin"}
          loading={hapus.isPending}
          onClick={() => hapus.mutate()}
          className="shrink-0"
        >
          <Trash2 className="h-4 w-4" />
          Hapus akun
        </Button>
      </div>

      {p.role === "admin" ? (
        <p className="text-[11px] text-mist">
          Akun admin tidak bisa dihapus dari konsol ini — supaya admin terakhir tidak terhapus
          tidak sengaja.
        </p>
      ) : null}
    </div>
  );
}
