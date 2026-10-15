"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { DIMENSION_LABEL, DIMENSIONS, type AdminMisiBody, type AdminMisiSpesial } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { useToast } from "../toast";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Lipat } from "../ui/lipat";
import {
  BarisPengajuan,
  misiKey,
  pengajuanKey,
  pengajuanSaringKey,
  riwayatKey,
} from "./antrean-pengajuan";
import { Baris, Kelompok, Kosong, Kotak, Lencana, tanggal } from "./bagian";

const MISI_KOSONG: AdminMisiBody = {
  judul: "",
  deskripsi: "",
  dimension: "",
  xp_reward: 100,
  min_level: 1,
  aktif: true,
};

/**
 * Tab "Misi spesial": buat misi, sunting, dan putuskan pengajuannya.
 *
 * Misi spesial seluruhnya buatan admin, dan pengajuannya juga diputus admin.
 * Tidak ada jalur AI di halaman ini — keputusan menyetujui hadiah selalu berasal
 * dari manusia yang menekan tombolnya, dan hadiahnya diambil server dari misi
 * yang bersangkutan, bukan dari data yang dikirim peramban.
 */
export function KelolaMisi() {
  const [saring, setSaring] = useState("pending");

  const { data: daftarMisi, isLoading } = useQuery({
    queryKey: misiKey,
    queryFn: api.adminDaftarMisi,
    staleTime: 20_000,
  });

  const { data: antrean } = useQuery({
    queryKey: pengajuanSaringKey(saring),
    queryFn: () => api.adminDaftarPengajuan(saring),
    staleTime: 15_000,
  });

  const misi = daftarMisi?.misi ?? [];
  const pengajuan = antrean?.pengajuan ?? [];

  const SARING = [
    { nilai: "pending", label: "Menunggu" },
    { nilai: "approved", label: "Disetujui" },
    { nilai: "rejected", label: "Ditolak" },
    { nilai: "", label: "Semua" },
  ];

  return (
    <div className="space-y-6">
      <Kelompok
        judul="Antrean pengajuan"
        keterangan="Hanya keputusanmu yang mengubah status pengajuan. Menyetujui akan memberi XP (dan satu kenaikan dimensi bila misinya menunjuk dimensi) sesuai isi misinya."
      >
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {SARING.map((s) => (
            <button
              key={s.nilai || "semua"}
              type="button"
              onClick={() => setSaring(s.nilai)}
              aria-pressed={saring === s.nilai}
              className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                saring === s.nilai
                  ? "border-arcana/60 bg-arcana/10 font-semibold text-arcana"
                  : "border-line text-mist hover:text-white"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <Kotak className="divide-y divide-line">
          {pengajuan.length === 0 ? (
            <Kosong>
              {saring === "pending"
                ? "Antrean bersih — tidak ada pengajuan yang menunggu."
                : "Tidak ada pengajuan pada saringan ini."}
            </Kosong>
          ) : (
            pengajuan.map((p) => <BarisPengajuan key={p.id} p={p} />)
          )}
        </Kotak>
      </Kelompok>

      <Kelompok
        judul="Buat misi baru"
        keterangan="Misi muncul ke pengguna yang tingkatnya sudah memenuhi syarat minimum."
      >
        <Kotak>
          <div className="p-4 sm:p-5">
            <FormMisi
              awal={MISI_KOSONG}
              labelTombol="Buat misi"
              ikon={<Plus className="h-4 w-4" />}
              buat={(body) => api.adminBuatMisi(body)}
            />
          </div>
        </Kotak>
      </Kelompok>

      <Kelompok judul="Daftar misi" keterangan={`${misi.length} misi spesial tersimpan.`}>
        <Kotak className="divide-y divide-line">
          {isLoading && misi.length === 0 ? (
            <Kosong>Memuat misi…</Kosong>
          ) : misi.length === 0 ? (
            <Kosong>Belum ada misi spesial. Buat yang pertama di atas.</Kosong>
          ) : (
            misi.map((m) => <BarisMisi key={m.id} m={m} />)
          )}
        </Kotak>
      </Kelompok>
    </div>
  );
}

function BarisMisi({ m }: { m: AdminMisiSpesial }) {
  const push = useToast((s) => s.push);
  const queryClient = useQueryClient();

  const hapus = useMutation({
    mutationFn: () => api.adminHapusMisi(m.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: misiKey });
      queryClient.invalidateQueries({ queryKey: pengajuanKey });
      queryClient.invalidateQueries({ queryKey: riwayatKey });
      push({
        kind: "success",
        title: `Misi “${m.judul}” dihapus`,
        desc:
          m.menunggu + m.disetujui > 0
            ? "Pengajuan yang sudah masuk ikut terhapus bersama misinya."
            : undefined,
      });
    },
    onError: (error) =>
      push({
        kind: "error",
        title: "Gagal menghapus misi",
        desc: error instanceof ApiError ? error.message : "Periksa koneksi lalu coba lagi.",
      }),
  });

  return (
    <Lipat
      judul={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {m.judul}
          {m.aktif ? (
            <Lencana tone="karma">aktif</Lencana>
          ) : (
            <Lencana tone="mist">nonaktif</Lencana>
          )}
          {m.menunggu > 0 ? <Lencana tone="arcana">{m.menunggu} menunggu</Lencana> : null}
        </span>
      }
      ringkas={`${formatNumber(m.xp_reward)} XP · min Lv ${m.min_level}${
        m.dimension ? ` · ${DIMENSION_LABEL[m.dimension as keyof typeof DIMENSION_LABEL] ?? m.dimension}` : ""
      } · dibuat ${tanggal(m.dibuat)}`}
      label={`Sunting misi ${m.judul}`}
    >
      <div className="space-y-5">
        {m.deskripsi ? (
          <p className="border-l-2 border-line pl-3 text-xs leading-relaxed whitespace-pre-wrap text-mist">
            {m.deskripsi}
          </p>
        ) : null}

        <dl className="flex flex-wrap gap-x-5 gap-y-2 border-y border-line py-3">
          <p className="text-xs text-mist">
            Menunggu <span className="ml-1 text-sm font-bold text-white tabular-nums">{m.menunggu}</span>
          </p>
          <p className="text-xs text-mist">
            Disetujui{" "}
            <span className="ml-1 text-sm font-bold text-white tabular-nums">{m.disetujui}</span>
          </p>
        </dl>

        <FormMisi
          awal={{
            judul: m.judul,
            deskripsi: m.deskripsi,
            dimension: m.dimension,
            xp_reward: m.xp_reward,
            min_level: m.min_level,
            aktif: m.aktif,
          }}
          labelTombol="Simpan perubahan"
          buat={(body) => api.adminUbahMisi(m.id, body)}
        />

        <div className="border-t border-line pt-4">
          <Button
            variant="danger"
            size="sm"
            loading={hapus.isPending}
            onClick={() => hapus.mutate()}
          >
            <Trash2 className="h-4 w-4" />
            Hapus misi
          </Button>
          <p className="mt-2 text-[11px] text-mist">
            Menghapus misi ikut menghapus {m.menunggu + m.disetujui} pengajuan yang terikat
            padanya. Tidak bisa dibatalkan.
          </p>
        </div>
      </div>
    </Lipat>
  );
}

/**
 * Formulir misi — dipakai untuk membuat maupun menyunting.
 *
 * Satu formulir untuk dua pekerjaan: kalau keduanya ditulis terpisah, aturan
 * panjang judul dan batas XP cepat berbeda diam-diam antara jalur buat dan jalur
 * sunting.
 */
function FormMisi({
  awal,
  labelTombol,
  ikon,
  buat,
}: {
  awal: AdminMisiBody;
  labelTombol: string;
  ikon?: React.ReactNode;
  buat: (body: AdminMisiBody) => Promise<unknown>;
}) {
  const push = useToast((s) => s.push);
  const queryClient = useQueryClient();
  const [form, setForm] = useState<AdminMisiBody>(awal);

  const simpan = useMutation({
    mutationFn: () => buat(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: misiKey });
      queryClient.invalidateQueries({ queryKey: riwayatKey });
      if (awal.judul === "") setForm(MISI_KOSONG);
      push({ kind: "success", title: `${labelTombol} berhasil`, desc: form.judul });
    },
    onError: (error) =>
      push({
        kind: "error",
        title: `${labelTombol} gagal`,
        desc: error instanceof ApiError ? error.message : "Periksa koneksi lalu coba lagi.",
      }),
  });

  const sah =
    form.judul.trim().length >= 4 &&
    form.xp_reward >= 0 &&
    form.xp_reward <= 10_000 &&
    form.min_level >= 1 &&
    form.min_level <= 99;

  return (
    <div className="space-y-3.5">
      <Input
        label="Judul misi"
        value={form.judul}
        maxLength={120}
        onChange={(e) => setForm({ ...form, judul: e.target.value })}
        placeholder="mis. Tulis satu halaman jurnal sebelum tidur"
      />

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-mist">Deskripsi</span>
        <textarea
          value={form.deskripsi}
          onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
          rows={3}
          maxLength={1000}
          placeholder="Jelaskan apa yang harus dilakukan, dan bukti seperti apa yang kamu terima."
          className="w-full resize-y rounded-xl border border-line bg-void2/70 px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-mist transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30"
        />
      </label>

      <div className="grid gap-3.5 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-mist">Dimensi</span>
          <select
            value={form.dimension}
            onChange={(e) => setForm({ ...form, dimension: e.target.value })}
            className="h-11 w-full rounded-xl border border-line bg-void2/70 px-3 text-sm text-white transition focus:border-arcana focus:outline-none focus:ring-2 focus:ring-arcana/30"
          >
            <option value="">Tanpa dimensi</option>
            {DIMENSIONS.map((d) => (
              <option key={d} value={d}>
                {DIMENSION_LABEL[d]}
              </option>
            ))}
          </select>
        </label>

        <Input
          label="Hadiah XP"
          type="number"
          value={String(form.xp_reward)}
          onChange={(e) => setForm({ ...form, xp_reward: Number(e.target.value) })}
        />
        <Input
          label="Tingkat minimum"
          type="number"
          value={String(form.min_level)}
          onChange={(e) => setForm({ ...form, min_level: Number(e.target.value) })}
        />
      </div>

      <label className="flex items-center gap-2.5 text-sm text-mist">
        <input
          type="checkbox"
          checked={form.aktif}
          onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
          className="h-4 w-4 rounded border-line bg-void2 accent-[#8b5cf6]"
        />
        Tampilkan misi ini ke pengguna
      </label>

      <Button loading={simpan.isPending} disabled={!sah} onClick={() => simpan.mutate()}>
        {ikon}
        {labelTombol}
      </Button>
    </div>
  );
}
