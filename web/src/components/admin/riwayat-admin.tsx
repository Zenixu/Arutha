"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { AdminTindakan } from "@/lib/types";
import { riwayatKey } from "./antrean-pengajuan";
import { Baris, Kelompok, Kosong, Kotak, Lencana, NAMA_AKSI, tanggalJam } from "./bagian";

/**
 * Tab "Riwayat": jejak tindakan admin.
 *
 * Tindakan di konsol ini menyentuh data orang lain dan tidak bisa dibatalkan,
 * jadi setiap tindakan meninggalkan satu baris di sini: siapa, kepada siapa,
 * kapan, dan nilainya. Tanpa jejak, kesalahan tidak bisa ditelusuri.
 */
export function RiwayatAdmin() {
  const { data, isLoading } = useQuery({
    queryKey: riwayatKey,
    queryFn: api.adminRiwayat,
    staleTime: 20_000,
  });

  const riwayat: AdminTindakan[] = data?.riwayat ?? [];

  return (
    <Kelompok
      judul="Jejak tindakan"
      keterangan="Terbaru di atas. Tindakan yang mengubah data pengguna selalu tercatat di sini, termasuk alasan yang kamu tulis."
    >
      <Kotak className="divide-y divide-line">
        {isLoading && riwayat.length === 0 ? (
          <Kosong>Memuat riwayat…</Kosong>
        ) : riwayat.length === 0 ? (
          <Kosong>Belum ada tindakan admin yang tercatat.</Kosong>
        ) : (
          riwayat.map((a) => (
            <Baris key={a.id} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <Lencana tone={a.aksi === "hapus_akun" ? "bahaya" : "mist"}>
                  {NAMA_AKSI[a.aksi] ?? a.aksi}
                </Lencana>
                <p className="text-sm text-white">
                  <span className="font-semibold">{a.pelaku || "admin"}</span>
                  <span className="text-mist"> → </span>
                  {/* Sasaran kosong bisa berarti dua hal: tindakan yang memang
                      tidak menyasar akun (misi), atau akunnya sudah dihapus. */}
                  <span className="font-semibold">
                    {a.sasaran || (a.aksi === "hapus_akun" ? "(akun dihapus)" : "—")}
                  </span>
                </p>
                <p className="ml-auto text-[11px] text-mist">{tanggalJam(a.waktu)}</p>
              </div>

              <p className="text-[11px] leading-relaxed text-mist">{rangkumDetail(a.detail)}</p>
            </Baris>
          ))
        )}
      </Kotak>
    </Kelompok>
  );
}

/** Nama kunci JSON yang enak dibaca. */
const NAMA_KUNCI: Record<string, string> = {
  tambah: "jumlah",
  alasan: "alasan",
  xp_sebelum: "XP sebelumnya",
  xp_sesudah: "XP sesudahnya",
  level_sebelum: "tingkat sebelumnya",
  level_sesudah: "tingkat sesudahnya",
  talent_id: "bakat",
  nama: "nama",
  rarity: "tingkat kelangkaan",
  judul: "judul",
  username: "username",
  email: "surel",
  level: "tingkat",
  xp: "XP",
  misi_id: "id misi",
  xp_reward: "hadiah XP",
  pengajuan_id: "id pengajuan",
  keputusan: "keputusan",
  xp_diberikan: "XP diberikan",
  catatan: "catatan",
  aktif: "aktif",
};

/**
 * Mengubah isi `detail` menjadi satu baris yang bisa dibaca.
 *
 * Nilai kosong dibuang: yang penting hanya apa yang benar-benar tercatat, dan
 * baris "alasan: —" tidak menambah apa pun.
 */
function rangkumDetail(detail: Record<string, unknown>) {
  const bagian: string[] = [];
  for (const [kunci, nilai] of Object.entries(detail ?? {})) {
    if (nilai === null || nilai === undefined || nilai === "") continue;
    const label = NAMA_KUNCI[kunci] ?? kunci.replace(/_/g, " ");
    const teks =
      typeof nilai === "object" ? JSON.stringify(nilai) : typeof nilai === "boolean" ? (nilai ? "ya" : "tidak") : String(nilai);
    bagian.push(`${label}: ${teks}`);
  }
  return bagian.length > 0 ? bagian.join(" · ") : "tanpa rincian";
}
