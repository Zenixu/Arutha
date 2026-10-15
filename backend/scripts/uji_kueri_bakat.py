"""Uji undian bakat langsung ke Postgres.

Kenapa skrip ini ada: kueri `BakatUndi` memakai `ON CONFLICT` yang menunjuk
indeks unik PARSIAL (`WHERE sumber = 'gacha'`). Postgres hanya mau memakai
indeks parsial sebagai arbiter kalau predikatnya ditulis ulang di klausa
`ON CONFLICT`. Tanpa predikat itu kuerinya tetap SAH saat dibangun — `sqlc`
lolos, `go build` lolos, uji Go lolos — tetapi gagal 500 setiap kali pengguna
menekan "Undi sekarang". Kesalahan seperti itu hanya muncul saat
pernyataannya benar-benar dijalankan database, jadi di situlah ia harus diuji.

Skrip ini menjalankan kueri aslinya (teksnya dibaca dari kode Go hasil
generate) dengan nilai sungguhan di dalam satu transaksi yang dibatalkan.
Tidak ada baris yang tersisa, tetapi perilakunya benar-benar diuji.

Yang diperiksa:
  1. Undian pertama berhasil dan menghasilkan satu baris.
  2. Undian kedua pada (level, urutan) yang SAMA mengembalikan baris yang SAMA
     — inilah yang mencegah pengguna menyegarkan halaman untuk mendapat bakat
     baru.
  3. Keputusan hanya bisa diambil sekali: percobaan kedua tidak mengubah apa pun.
"""
import os
import re
import subprocess
import sys

GO = "internal/db/talent.sql.go"
src = open(GO).read()


def ambil(nama: str) -> str:
    m = re.search(r"const " + nama + r" = `(.*?)`\n", src, re.S)
    if not m:
        sys.exit(f"tidak menemukan kueri {nama}")
    return m.group(1).split("\n", 1)[1].strip()


UNDI = ambil("bakatUndi")
PUTUS = ambil("bakatPutuskan")

# ── Penjaga pertama: bentuk kuerinya sendiri ──────────────────────────────
# Diperiksa SEBELUM menyentuh database, supaya kegagalan yang jelas terbaca
# sebagai kalimat, bukan sebagai galat Postgres yang perlu ditafsirkan.
masalah_bentuk = []
if "WHERE sumber = 'gacha'" not in UNDI:
    masalah_bentuk.append(
        "BakatUndi kehilangan predikat `WHERE sumber = 'gacha'` pada ON CONFLICT — "
        "indeks uniknya parsial, jadi undian akan gagal 500"
    )
if "AND aksi = 'pending'" not in PUTUS:
    masalah_bentuk.append("BakatPutuskan kehilangan syarat `aksi = 'pending'`")
for m in masalah_bentuk:
    print("GAGAL:", m)
if masalah_bentuk:
    sys.exit(1)

# ── Penjaga kedua: jalankan sungguhan ─────────────────────────────────────
# Nilai placeholder diganti nilai nyata; teks kuerinya sendiri tidak diubah.
UNDI_SQL = (
    UNDI.replace("$1", ":'id'::uuid")
    .replace("$2", "2")
    .replace("$3", "1")
    .replace("$4", "'bakat-uji'")
    .replace("$5", "'common'")
)
PUTUS_SQL = (
    PUTUS.replace("$1", "'picked'")
    .replace("$2", ":'id'::uuid")
    .replace("$3", "2")
    .replace("$4", "1")
)

SKRIP = f"""
BEGIN;

-- Akun sementara; ikut hilang saat transaksi dibatalkan.
INSERT INTO arutha_user (username, email, password_hash, role, level, xp)
VALUES ('uji-undian-bakat', 'uji-undian-bakat@contoh.invalid', 'x', 'user', 2, 300)
RETURNING id \\gset

-- Undian #1. Kuerinya dibungkus CTE supaya teks aslinya tetap utuh, tetapi
-- hasilnya selalu satu baris — psql menolak \\gset yang tidak mengembalikan apa
-- pun, sedangkan "tidak mengembalikan apa pun" justru perilaku benar untuk
-- keputusan yang kedua kalinya.
WITH hasil AS (
{UNDI_SQL}
) SELECT id FROM hasil \\gset satu_

-- Undian #2 pada (level, urutan) yang sama
WITH hasil AS (
{UNDI_SQL}
) SELECT id FROM hasil \\gset dua_

-- Keputusan pertama: harus mengenai satu baris
WITH hasil AS (
{PUTUS_SQL}
) SELECT count(*)::int AS n FROM hasil \\gset tiga_

-- Keputusan kedua kalinya: harus mengenai NOL baris
WITH hasil AS (
{PUTUS_SQL}
) SELECT count(*)::int AS n FROM hasil \\gset empat_

SELECT
    (:'satu_id'::uuid = :'dua_id'::uuid)                       AS id_sama,
    (SELECT count(*)::int FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid)                             AS jumlah_baris,
    (SELECT aksi FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND level = 2 AND urutan = 1) AS aksi_akhir,
    :'tiga_n'::int                                             AS keputusan_pertama,
    :'empat_n'::int                                            AS keputusan_kedua;

ROLLBACK;
"""

url = os.environ["DATABASE_URL"]
r = subprocess.run(
    ["psql", url, "-v", "ON_ERROR_STOP=1", "-f", "-"],
    input=SKRIP, capture_output=True, text=True,
)
if r.returncode != 0:
    print("GAGAL menjalankan kueri undian ke Postgres:")
    print((r.stderr or "").strip())
    sys.exit(1)

# Baris hasil: | t | 1 | picked | 1 | 0 |
m = re.search(
    r"^\s*(\w+)\s*\|\s*(\d+)\s*\|\s*(\w+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*$",
    r.stdout, re.M,
)
if not m:
    print("GAGAL membaca hasil; keluaran psql:")
    print(r.stdout.strip())
    sys.exit(1)

id_sama, jumlah, aksi, pertama, kedua = m.groups()
masalah = []
if id_sama != "t":
    masalah.append("undian ulang menghasilkan baris BERBEDA — pengguna bisa mengundi berkali-kali")
if jumlah != "1":
    masalah.append(f"jumlah baris undian {jumlah}, seharusnya 1")
if aksi != "picked":
    masalah.append(f"aksi akhir '{aksi}', seharusnya 'picked'")
if pertama != "1":
    masalah.append(f"keputusan pertama mengenai {pertama} baris, seharusnya 1")
if kedua != "0":
    masalah.append(f"keputusan kedua masih mengenai {kedua} baris — keputusan tidak sekali saja")

if masalah:
    for x in masalah:
        print("GAGAL:", x)
    sys.exit(1)

print("OK  undian pertama menyimpan satu baris 'pending'")
print("OK  undian ulang mengembalikan baris yang SAMA (anti-curang utuh)")
print("OK  keputusan hanya berlaku sekali")
print("OK  predikat indeks parsial ada di BakatUndi")
