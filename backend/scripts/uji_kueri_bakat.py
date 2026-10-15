"""Uji undian bakat langsung ke Postgres.

Kenapa skrip ini ada: sebagian kesalahan kueri bakat TIDAK PERNAH muncul saat
membangun. `sqlc` lolos, `go build` lolos, uji Go lolos, tetapi pengguna
mendapat 500 begitu menekan tombolnya. Dua contoh nyata:

  * `BakatUndi` memakai `ON CONFLICT` yang menunjuk indeks unik PARSIAL
    (`WHERE sumber = 'gacha'`). Postgres hanya mau memakai indeks parsial
    sebagai arbiter kalau predikatnya ditulis ulang di klausa `ON CONFLICT`.
  * `BakatPilih` mengerjakan tiga perubahan dalam satu pernyataan ber-CTE
    (lepas bakat lama, ambil kartu baru, tolak kartu sisanya). Apakah ketiganya
    benar-benar mengenai baris yang dimaksud hanya terbukti saat dijalankan.

Karena itu skrip ini menjalankan kueri ASLINYA — teksnya dibaca dari kode Go
hasil generate, bukan disalin ulang — dengan nilai sungguhan di dalam transaksi
yang dibatalkan. Tidak ada baris yang tersisa, tetapi perilakunya benar-benar
diuji.

Yang diperiksa:
  1. Undian pertama menyimpan satu baris 'pending'.
  2. Undian kedua pada (level, urutan) yang SAMA mengembalikan baris yang SAMA
     — inilah yang mencegah pengguna menyegarkan halaman untuk mendapat kartu
     baru.
  3. Kartu bisa ditukar, dan hanya SEKALI: percobaan kedua tidak mengubah apa pun.
  4. Memilih satu kartu menolak kartu sisanya, dan meninggalkan tepat satu bakat.
  5. Bila bakat sudah penuh, memilih sekaligus melepas bakat lama yang ditunjuk,
     sehingga jumlah akhirnya tidak pernah melebihi batas.
  6. Melewati undian menolak seluruh kartunya dan tetap memakai jatahnya.
  7. Melepas bakat tanpa undian bekerja, dan tidak bisa diulang.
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
TUKAR = ambil("bakatTukar")
PILIH = ambil("bakatPilih")
LEWATI = ambil("bakatLewati")
LEPAS = ambil("bakatLepas")

# ── Penjaga pertama: bentuk kuerinya sendiri ──────────────────────────────
# Diperiksa SEBELUM menyentuh database, supaya kegagalan yang jelas terbaca
# sebagai kalimat, bukan sebagai galat Postgres yang perlu ditafsirkan.
masalah_bentuk = []
if "WHERE sumber = 'gacha'" not in UNDI:
    masalah_bentuk.append(
        "BakatUndi kehilangan predikat `WHERE sumber = 'gacha'` pada ON CONFLICT — "
        "indeks uniknya parsial, jadi undian akan gagal 500"
    )
if "AND tukar   = 0" not in TUKAR and "AND tukar = 0" not in TUKAR:
    masalah_bentuk.append("BakatTukar kehilangan syarat `tukar = 0` — kartu bisa ditukar berkali-kali")
if "AND aksi    = 'pending'" not in TUKAR and "AND aksi = 'pending'" not in TUKAR:
    masalah_bentuk.append("BakatTukar kehilangan syarat `aksi = 'pending'`")
if "sebelum   = talent_id" not in TUKAR and "sebelum = talent_id" not in TUKAR:
    masalah_bentuk.append("BakatTukar tidak mencatat bakat yang ditukar keluar ke kolom `sebelum`")
for nama, cte in (("lepas", "aksi = 'picked'"), ("pilih", "aksi = 'picked'"), ("tolak", "aksi = 'discarded'")):
    if f"WITH {nama} AS" not in PILIH and f"{nama} AS (" not in PILIH:
        masalah_bentuk.append(f"BakatPilih kehilangan CTE `{nama}` — perubahan tidak lagi satu pernyataan")
if "AND urutan <> $4" not in PILIH and "urutan <> $4" not in PILIH:
    masalah_bentuk.append("BakatPilih tidak lagi mengecualikan kartu yang dipilih dari penolakan")
for m in masalah_bentuk:
    print("GAGAL:", m)
if masalah_bentuk:
    sys.exit(1)

# ── Nilai placeholder diganti nilai nyata; teks kuerinya tidak diubah ─────


def undi(level: int, urutan: int, talent: str, rarity: str = "common") -> str:
    return (
        UNDI.replace("$1", ":'id'::uuid")
        .replace("$2", str(level))
        .replace("$3", str(urutan))
        .replace("$4", f"'{talent}'")
        .replace("$5", f"'{rarity}'")
    )


def tukar(level: int, urutan: int, talent: str, rarity: str = "rare") -> str:
    return (
        TUKAR.replace("$1", f"'{talent}'")
        .replace("$2", f"'{rarity}'")
        .replace("$3", ":'id'::uuid")
        .replace("$4", str(level))
        .replace("$5", str(urutan))
    )


def pilih(level: int, urutan: int, lepas: list) -> str:
    daftar = "ARRAY[" + ", ".join(f"'{x}'" for x in lepas) + "]" if lepas else "ARRAY[]::text[]"
    return (
        PILIH.replace("$1", ":'id'::uuid")
        .replace("$2", daftar)
        .replace("$3", str(level))
        .replace("$4", str(urutan))
    )


def lewati(level: int) -> str:
    return LEWATI.replace("$1", ":'id'::uuid").replace("$2", str(level))


def lepas(talent: str) -> str:
    return LEPAS.replace("$1", ":'id'::uuid").replace("$2", f"'{talent}'")


BUAT_AKUN = """
INSERT INTO arutha_user (username, email, password_hash, role, level, xp)
VALUES ('uji-undian-bakat', 'uji-undian-bakat@contoh.invalid', 'x', 'user', {level}, 5000)
RETURNING id \\gset
"""

# ── Penjaga kedua: jalankan sungguhan ─────────────────────────────────────
SKRIP = f"""
BEGIN;

-- ── Adegan 1: membuka undian, menukar kartu, memilih ──────────────────────
{BUAT_AKUN.format(level=3)}

WITH hasil AS ({undi(2, 1, 'kartu-1')}) SELECT id FROM hasil \\gset a1_
WITH hasil AS ({undi(2, 1, 'kartu-1-lain')}) SELECT id FROM hasil \\gset a2_
WITH hasil AS ({undi(2, 2, 'kartu-2')}) SELECT id FROM hasil \\gset a3_
WITH hasil AS ({undi(2, 3, 'kartu-3')}) SELECT id FROM hasil \\gset a4_

WITH hasil AS ({tukar(2, 2, 'kartu-2-baru', 'rare')}) SELECT count(*)::int AS n FROM hasil \\gset b1_
WITH hasil AS ({tukar(2, 2, 'kartu-2-lagi', 'epic')}) SELECT count(*)::int AS n FROM hasil \\gset b2_

{pilih(2, 1, [])}
\\gset c1_

SELECT
    (:'a1_id'::uuid = :'a2_id'::uuid)                                       AS undi_sama,
    (SELECT count(*)::int FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid)                                          AS jumlah_kartu,
    :'b1_n'::int                                                            AS tukar_pertama,
    :'b2_n'::int                                                            AS tukar_kedua,
    (SELECT talent_id FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND level = 2 AND urutan = 2)             AS kartu2,
    (SELECT tukar FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND level = 2 AND urutan = 2)             AS kartu2_tukar,
    (SELECT sebelum FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND level = 2 AND urutan = 2)             AS kartu2_sebelum,
    :'c1_dipilih'::int                                                      AS dipilih,
    :'c1_dilepas'::int                                                      AS dilepas,
    :'c1_ditolak'::int                                                      AS ditolak,
    (SELECT count(*)::int FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND aksi = 'picked')                      AS dimiliki,
    (SELECT count(*)::int FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND level = 2 AND aksi = 'pending')       AS sisa_pending
;

ROLLBACK;

-- ── Adegan 2: bakat sudah penuh, memilih berarti melepas ──────────────────
BEGIN;
{BUAT_AKUN.format(level=4)}

INSERT INTO arutha_talent_roll (user_id, level, urutan, talent_id, rarity, aksi, decided_at)
VALUES
    (:'id'::uuid, 2, 1, 'lama-1', 'common',    'picked', now()),
    (:'id'::uuid, 2, 2, 'lama-2', 'uncommon',  'picked', now()),
    (:'id'::uuid, 2, 3, 'lama-3', 'rare',      'picked', now()),
    (:'id'::uuid, 4, 1, 'lama-4', 'epic',      'picked', now());

WITH hasil AS ({undi(3, 1, 'baru-1')}) SELECT id FROM hasil \\gset d1_
WITH hasil AS ({undi(3, 2, 'baru-2')}) SELECT id FROM hasil \\gset d2_
WITH hasil AS ({undi(3, 3, 'baru-3')}) SELECT id FROM hasil \\gset d3_

{pilih(3, 2, ['lama-1', 'lama-3'])}
\\gset e1_

SELECT
    :'e1_dipilih'::int                                                      AS dipilih,
    :'e1_dilepas'::int                                                      AS dilepas,
    :'e1_ditolak'::int                                                      AS ditolak,
    (SELECT count(*)::int FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND aksi = 'picked')                      AS dimiliki,
    (SELECT string_agg(talent_id, ',' ORDER BY talent_id) FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND aksi = 'picked')                      AS sisa_bakat,
    (SELECT count(*)::int FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND level = 3 AND aksi = 'pending')       AS sisa_pending
;

ROLLBACK;

-- ── Adegan 3: melewati undian dan melepas bakat tanpa undian ──────────────
BEGIN;
{BUAT_AKUN.format(level=3)}

INSERT INTO arutha_talent_roll (user_id, level, urutan, talent_id, rarity, aksi, decided_at)
VALUES (:'id'::uuid, 2, 1, 'lama-1', 'common', 'picked', now());

WITH hasil AS ({undi(3, 1, 'baru-1')}) SELECT id FROM hasil \\gset f1_
WITH hasil AS ({undi(3, 2, 'baru-2')}) SELECT id FROM hasil \\gset f2_
WITH hasil AS ({undi(3, 3, 'baru-3')}) SELECT id FROM hasil \\gset f3_

{lewati(3)};

WITH hasil AS ({lepas('lama-1')}) SELECT count(*)::int AS n FROM hasil \\gset g1_
WITH hasil AS ({lepas('lama-1')}) SELECT count(*)::int AS n FROM hasil \\gset g2_

SELECT
    (SELECT count(*)::int FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND level = 3 AND aksi = 'pending')       AS sisa_pending,
    (SELECT count(*)::int FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND level = 3 AND aksi = 'discarded')     AS dilewati,
    (SELECT count(*)::int FROM arutha_talent_roll
      WHERE user_id = :'id'::uuid AND aksi = 'picked')                      AS dimiliki,
    :'g1_n'::int                                                            AS lepas_pertama,
    :'g2_n'::int                                                            AS lepas_kedua
;

ROLLBACK;
"""

url = os.environ["DATABASE_URL"]
r = subprocess.run(
    ["psql", url, "-v", "ON_ERROR_STOP=1", "-f", "-"],
    input=SKRIP, capture_output=True, text=True,
)
if r.returncode != 0:
    print("GAGAL menjalankan kueri bakat ke Postgres:")
    print((r.stderr or "").strip())
    sys.exit(1)

# Tiga blok hasil, dipisah baris kosong oleh psql.
# Setiap hasil psql berdiri sebagai blok sendiri: baris judul, garis pemisah,
# lalu baris nilainya. Baris "|" TERAKHIR di sebuah blok adalah nilainya.
blok = [b for b in re.split(r"\n\s*\n", r.stdout) if "|" in b]
if len(blok) != 3:
    print(f"GAGAL membaca hasil: mengharap 3 blok, dapat {len(blok)}")
    print(r.stdout.strip())
    sys.exit(1)

masalah = []


def kolom(blok: str, nama: list) -> dict:
    """Ambil satu baris hasil psql menjadi peta nama kolom → nilai."""
    baris = [b for b in blok.strip().splitlines() if "|" in b]
    nilai = [x.strip() for x in baris[-1].split("|")]
    if len(nilai) != len(nama):
        print(f"GAGAL membaca hasil: {len(nilai)} kolom, mengharap {len(nama)}")
        print(blok.strip())
        sys.exit(1)
    return dict(zip(nama, nilai))


a = kolom(blok[0], [
    "undi_sama", "jumlah_kartu", "tukar_pertama", "tukar_kedua", "kartu2",
    "kartu2_tukar", "kartu2_sebelum", "dipilih", "dilepas", "ditolak",
    "dimiliki", "sisa_pending",
])
b = kolom(blok[1], ["dipilih", "dilepas", "ditolak", "dimiliki", "sisa_bakat", "sisa_pending"])
c = kolom(blok[2], ["sisa_pending", "dilewati", "dimiliki", "lepas_pertama", "lepas_kedua"])

if a["undi_sama"] != "t":
    masalah.append("undian ulang menghasilkan baris BERBEDA — pengguna bisa mengundi berkali-kali")
if a["jumlah_kartu"] != "3":
    masalah.append(f"jumlah kartu {a['jumlah_kartu']}, seharusnya 3")
if a["tukar_pertama"] != "1":
    masalah.append(f"tukar pertama mengenai {a['tukar_pertama']} baris, seharusnya 1")
if a["tukar_kedua"] != "0":
    masalah.append("kartu masih bisa ditukar untuk kedua kalinya")
if a["kartu2"] != "kartu-2-baru":
    masalah.append(f"kartu hasil tukar '{a['kartu2']}', seharusnya 'kartu-2-baru'")
if a["kartu2_tukar"] != "1":
    masalah.append(f"penanda tukar {a['kartu2_tukar']}, seharusnya 1")
if a["kartu2_sebelum"] != "kartu-2":
    masalah.append(f"bakat yang ditukar keluar '{a['kartu2_sebelum']}', seharusnya 'kartu-2'")
if (a["dipilih"], a["dilepas"], a["ditolak"]) != ("1", "0", "2"):
    masalah.append(f"pilih: {a['dipilih']}/{a['dilepas']}/{a['ditolak']}, seharusnya 1/0/2")
if a["dimiliki"] != "1":
    masalah.append(f"bakat dimiliki {a['dimiliki']}, seharusnya 1")
if a["sisa_pending"] != "0":
    masalah.append(f"masih ada {a['sisa_pending']} kartu menunggu setelah diputuskan")

if (b["dipilih"], b["dilepas"], b["ditolak"]) != ("1", "2", "2"):
    masalah.append(f"pilih saat penuh: {b['dipilih']}/{b['dilepas']}/{b['ditolak']}, seharusnya 1/2/2")
if b["dimiliki"] != "3":
    masalah.append(f"bakat dimiliki {b['dimiliki']}, seharusnya 3 (batas tidak boleh terlampaui)")
if b["sisa_bakat"] != "baru-2,lama-2,lama-4":
    masalah.append(f"sisa bakat '{b['sisa_bakat']}', seharusnya 'baru-2,lama-2,lama-4'")
if b["sisa_pending"] != "0":
    masalah.append(f"masih ada {b['sisa_pending']} kartu menunggu setelah diputuskan")

if c["sisa_pending"] != "0":
    masalah.append(f"undian yang dilewati masih menyisakan {c['sisa_pending']} kartu menunggu")
if c["dilewati"] != "3":
    masalah.append(f"kartu yang ditolak saat melewati {c['dilewati']}, seharusnya 3")
if c["dimiliki"] != "0":
    masalah.append(f"bakat dimiliki {c['dimiliki']}, seharusnya 0 setelah lewati + lepas")
if c["lepas_pertama"] != "1":
    masalah.append(f"lepas bakat mengenai {c['lepas_pertama']} baris, seharusnya 1")
if c["lepas_kedua"] != "0":
    masalah.append("bakat yang sama bisa dilepas dua kali")

if masalah:
    for x in masalah:
        print("GAGAL:", x)
    sys.exit(1)

print("OK  undian ulang mengembalikan baris yang SAMA (anti-curang utuh)")
print("OK  kartu bisa ditukar, dan hanya sekali")
print("OK  memilih menolak kartu sisanya dan menyisakan tepat satu bakat")
print("OK  saat bakat penuh, memilih sekaligus melepas yang ditunjuk (tetap 3)")
print("OK  melewati undian menolak seluruh kartunya")
print("OK  melepas bakat tanpa undian bekerja, dan tidak bisa diulang")
print("OK  predikat indeks parsial ada di BakatUndi")
