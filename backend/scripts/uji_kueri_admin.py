"""Uji cepat: apakah kueri ResetProgresAdmin benar-benar diterima Postgres.

Kueri diambil apa adanya dari kode Go hasil generate, placeholder $1 diganti
UUID kosong, lalu dijalankan di dalam transaksi yang dibatalkan. Jadi tidak ada
baris yang benar-benar terhapus, tetapi sintaksis dan seluruh rujukan tabel
benar-benar dieksekusi oleh Postgres.
"""
import os
import re
import subprocess
import sys

GO = "internal/db/admin_aksi.sql.go"
KOSONG = "'00000000-0000-0000-0000-000000000000'"

src = open(GO).read()

def ambil(nama: str) -> str:
    m = re.search(r"const " + nama + r" = `(.*?)`\n", src, re.S)
    if not m:
        sys.exit(f"tidak menemukan kueri {nama}")
    teks = m.group(1)
    # Buang baris "-- name: ..." pertama, lalu ganti setiap placeholder dengan
    # NULL. Nilainya tidak penting di sini — yang diuji adalah apakah Postgres
    # menerima bentuk kuerinya.
    teks = teks.split("\n", 1)[1]
    return re.sub(r"\$\d+", "NULL", teks)

uji = {
    "resetProgresAdmin": ambil("resetProgresAdmin"),
    "putuskanPengajuan": ambil("putuskanPengajuan"),
    "setXPAdmin": ambil("setXPAdmin"),
    "beriBakatAdmin": ambil("beriBakatAdmin"),
    "kirimSuratAdmin": ambil("kirimSuratAdmin"),
    "kirimNotifikasiAdmin": ambil("kirimNotifikasiAdmin"),
    "buatMisiSpesial": ambil("buatMisiSpesial"),
    "ubahMisiSpesial": ambil("ubahMisiSpesial"),
    "ajukanMisiSpesial": ambil("ajukanMisiSpesial"),
    "cariPenggunaAdmin": ambil("cariPenggunaAdmin"),
    "daftarMisiSpesial": ambil("daftarMisiSpesial"),
    "daftarPengajuanSpesial": ambil("daftarPengajuanSpesial"),
    "misiSpesialUntukPengguna": ambil("misiSpesialUntukPengguna"),
    "riwayatTindakanAdmin": ambil("riwayatTindakanAdmin"),
    "detailPenggunaAdmin": ambil("detailPenggunaAdmin"),
    "jumlahMenungguTinjauan": ambil("jumlahMenungguTinjauan"),
    "hadiahPengajuan": ambil("hadiahPengajuan"),
    "terapkanHadiahSpesial": ambil("terapkanHadiahSpesial"),
}

url = os.environ["DATABASE_URL"]
gagal = []
for nama, kueri in uji.items():
    skrip = "BEGIN;\n" + kueri.strip().rstrip(";") + ";\nROLLBACK;\n"
    r = subprocess.run(
        ["psql", url, "-v", "ON_ERROR_STOP=1", "-q", "-f", "-"],
        input=skrip, capture_output=True, text=True,
    )
    galat = (r.stderr or r.stdout).strip()
    # Pelanggaran NOT NULL / foreign key justru bukti kuerinya sudah sampai
    # tahap eksekusi: bentuknya diterima, hanya nilainya yang kosong karena
    # placeholder diganti NULL.
    dijalankan = "not-null constraint" in galat or "foreign key constraint" in galat
    if r.returncode == 0:
        print(f"  OK   {nama}")
    elif dijalankan:
        print(f"  OK   {nama}  (bentuk kueri diterima; nilai kosong ditolak constraint)")
    else:
        gagal.append(nama)
        print(f"  GAGAL {nama}:")
        for baris in galat.splitlines():
            print(f"        {baris}")

print()
print(f"{len(uji) - len(gagal)}/{len(uji)} kueri diterima Postgres")
sys.exit(1 if gagal else 0)
