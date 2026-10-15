"""Uji ujung-ke-ujung undian bakat lewat HTTP.

Skrip `uji_kueri_bakat.py` menguji KUERINYA; skrip ini menguji JALURNYA — dari
permintaan HTTP, lewat handler, sampai baris yang benar-benar tersimpan. Keduanya
perlu: kueri yang benar bisa tetap menghasilkan 500 kalau handler salah membaca
hasilnya, dan sebaliknya.

Akun ujinya dibuat langsung di basis data dengan `password_hash` NULL dan token
aksesnya ditandatangani sendiri memakai `JWT_SECRET` dari lingkungan. Jadi tidak
ada kata sandi siapa pun yang disentuh — akun ini memang tidak bisa dimasuki
lewat halaman masuk. Akun beserta seluruh barisnya dihapus lagi di akhir.

Prasyarat: backend hidup di 127.0.0.1:8080, dan `DATABASE_URL` + `JWT_SECRET`
tersedia di lingkungan.
"""
import base64
import hashlib
import hmac
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

BASE = os.environ.get("ARUTHA_API", "http://127.0.0.1:8080")
DB = os.environ["DATABASE_URL"]
SECRET = os.environ["JWT_SECRET"]

NAMA_UJI = "uji-e2e-bakat"
EMAIL_UJI = "uji-e2e-bakat@contoh.invalid"


# ── Perkakas ──────────────────────────────────────────────────────────────
def psql(sql: str, *, sunyi: bool = False) -> str:
    r = subprocess.run(
        ["psql", DB, "-v", "ON_ERROR_STOP=1", "-tA", "-c", sql],
        capture_output=True, text=True,
    )
    if r.returncode != 0:
        print("GAGAL menjalankan SQL:")
        print(sql.strip()[:400])
        print((r.stderr or "").strip())
        sys.exit(1)
    return "" if sunyi else r.stdout.strip()


def b64(raw: bytes) -> bytes:
    return base64.urlsafe_b64encode(raw).rstrip(b"=")


def token_untuk(uid: str, role: str = "user") -> str:
    """Menandatangani token akses HS256 yang sama bentuknya dengan yang dibuat
    server (klaim `uid` + `role` + `sub`/`iat`/`exp`)."""
    now = int(time.time())
    kepala = b64(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    isi = b64(json.dumps(
        {"uid": uid, "role": role, "sub": uid, "iat": now, "exp": now + 3600},
        separators=(",", ":"),
    ).encode())
    inti = kepala + b"." + isi
    tanda = b64(hmac.new(SECRET.encode(), inti, hashlib.sha256).digest())
    return (inti + b"." + tanda).decode()


def panggil(method: str, path: str, body=None, token: str = "") -> tuple:
    """Kembalikan (status, isi). Isi sudah diubah dari JSON bila bisa."""
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            teks = r.read().decode()
            status = r.status
    except urllib.error.HTTPError as e:
        teks = e.read().decode()
        status = e.code
    try:
        return status, json.loads(teks)
    except ValueError:
        return status, teks


# ── Persiapan ─────────────────────────────────────────────────────────────
bersihkan = (
    f"DELETE FROM arutha_user WHERE username = '{NAMA_UJI}' OR email = '{EMAIL_UJI}';"
)
psql(bersihkan, sunyi=True)
# Dibungkus CTE supaya keluarannya benar-benar hanya nilai id — `psql -tA`
# masih mencetak tag "INSERT 0 1" untuk pernyataan INSERT ... RETURNING.
uid = psql(
    "WITH baru AS (INSERT INTO arutha_user (username, email, level, xp) "
    f"VALUES ('{NAMA_UJI}', '{EMAIL_UJI}', 3, 5000) RETURNING id) SELECT id FROM baru;"
)
if not re.fullmatch(r"[0-9a-f-]{36}", uid):
    print(f"GAGAL membuat akun uji; id yang terbaca: {uid!r}")
    akhiri()
token = token_untuk(uid)

masalah = []
sudah = []


def periksa(syarat: bool, pesan: str):
    if syarat:
        sudah.append(pesan)
    else:
        masalah.append(pesan)


def akhiri():
    """Selalu bersihkan, apa pun hasilnya."""
    psql(bersihkan, sunyi=True)
    for x in masalah:
        print("GAGAL:", x)
    if masalah:
        sys.exit(1)
    for x in sudah:
        print("OK ", x)
    print(f"\n{len(sudah)} pemeriksaan lulus; akun uji sudah dihapus.")


# ── 1. Keadaan awal: level 3, belum pernah mengundi ───────────────────────
kode, t = panggil("GET", "/talents", token=token)
periksa(kode == 200, f"GET /talents menjawab {kode}")
periksa(t.get("batas") == 3, f"batas bakat {t.get('batas')}, seharusnya 3")
periksa(t["jatah"]["total"] == 2, f"jatah total {t['jatah']['total']}, seharusnya 2 (level 3)")
periksa(t["jatah"]["sisa"] == 2, f"jatah sisa {t['jatah']['sisa']}, seharusnya 2")
periksa(t["kartu"] is None, "kartu kosong sebelum undian dibuka")
periksa(t["sesi"] == {"level": 2, "terbuka": False, "sisa_tukar": 0},
        f"sesi awal {t['sesi']}, seharusnya level 2 belum terbuka")

# ── 2. Membuka undian: tiga kartu sekaligus ──────────────────────────────
kode, t = panggil("POST", "/talents/roll", token=token)
periksa(kode == 200, f"POST /talents/roll menjawab {kode}")
kartu = t.get("kartu") or []
periksa(len(kartu) == 3, f"undian menampilkan {len(kartu)} kartu, seharusnya 3")
periksa([k["slot"] for k in kartu] == [1, 2, 3], f"slot kartu {[k['slot'] for k in kartu]}")
periksa(all(k["tukar"] == 0 and k["boleh_tukar"] for k in kartu),
        "tiap kartu baru masih boleh ditukar")
periksa(t["sesi"]["terbuka"] and t["sesi"]["sisa_tukar"] == 3,
        f"sesi terbuka dengan sisa_tukar {t['sesi']['sisa_tukar']}, seharusnya 3")
periksa(t["jatah"]["terpakai"] == 0,
        "undian yang belum diputuskan tidak boleh dihitung terpakai")
periksa(len({k["bakat"]["id"] for k in kartu}) == 3, "tiga kartu harus bakat yang berbeda")

# ── 3. Menyegarkan halaman tidak memberi kartu baru ──────────────────────
kode, t2 = panggil("POST", "/talents/roll", token=token)
periksa(kode == 200, f"roll kedua menjawab {kode}")
periksa([k["bakat"]["id"] for k in t2["kartu"]] == [k["bakat"]["id"] for k in kartu],
        "roll kedua mengembalikan kartu yang SAMA (anti-curang utuh)")

# ── 4. Menukar kartu: sekali, lalu ditolak ───────────────────────────────
id_kartu2 = kartu[1]["bakat"]["id"]
kode, t = panggil("POST", "/talents/swap", {"slot": 2}, token=token)
periksa(kode == 200, f"POST /talents/swap menjawab {kode}")
k2 = t["kartu"][1]
periksa(k2["tukar"] == 1 and k2["boleh_tukar"] is False,
        f"kartu 2 setelah tukar: tukar={k2['tukar']} boleh={k2['boleh_tukar']}")
periksa(k2["bakat"]["id"] != id_kartu2, "kartu 2 benar-benar berganti bakat")
periksa(t["sesi"]["sisa_tukar"] == 2, f"sisa_tukar {t['sesi']['sisa_tukar']}, seharusnya 2")
periksa(k2["bakat"]["id"] not in [k["bakat"]["id"] for k in t["kartu"] if k["slot"] != 2],
        "bakat hasil tukar tidak bentrok dengan kartu lain")

# Galatnya ditampung di variabel lain supaya `t` tetap memuat keadaan undian
# yang sah — kalau tidak, pemeriksaan berikutnya membaca badan galat.
kode, g = panggil("POST", "/talents/swap", {"slot": 2}, token=token)
periksa(kode == 409, f"tukar kedua pada kartu yang sama menjawab {kode}, seharusnya 409")

# ── 5. Mengambil satu kartu menutup undiannya ────────────────────────────
id_pilihan = t["kartu"][0]["bakat"]["id"]
kode, t = panggil("POST", "/talents/select", {"slot": 1, "lepas": []}, token=token)
periksa(kode == 200, f"POST /talents/select menjawab {kode}")
periksa([d["id"] for d in t["dimiliki"]] == [id_pilihan],
        f"bakat dimiliki {[d['id'] for d in t['dimiliki']]}, seharusnya hanya kartu 1")
periksa(t["kartu"] is None, "kartu hilang setelah undian diputuskan")
periksa(t["jatah"]["terpakai"] == 1 and t["jatah"]["sisa"] == 1,
        f"jatah {t['jatah']['terpakai']}/{t['jatah']['sisa']}, seharusnya 1 terpakai 1 sisa")
periksa(t["sesi"]["level"] == 3 and not t["sesi"]["terbuka"],
        f"undian berikutnya level {t['sesi']['level']}, seharusnya level 3")

# ── 6. Undian berikutnya membuka level 3 ─────────────────────────────────
kode, t = panggil("POST", "/talents/roll", token=token)
periksa(kode == 200 and t["sesi"]["level"] == 3, f"undian kedua di level {t['sesi']['level']}")
periksa(len(t["kartu"]) == 3, "undian kedua juga menampilkan tiga kartu")
periksa(all(k["bakat"]["id"] != id_pilihan for k in t["kartu"]),
        "bakat yang sudah dimiliki tidak terundi lagi")

# ── 7. Melewati undian: jatahnya tetap terpakai ──────────────────────────
kode, t = panggil("POST", "/talents/skip", token=token)
periksa(kode == 200, f"POST /talents/skip menjawab {kode}")
periksa(t["kartu"] is None, "kartu hilang setelah undian dilewati")
periksa(t["jatah"]["terpakai"] == 2 and t["jatah"]["sisa"] == 0,
        f"jatah setelah lewati {t['jatah']['terpakai']}/{t['jatah']['sisa']}, seharusnya 2/0")
periksa(len(t["dimiliki"]) == 1, "melewati undian tidak memberi bakat")

kode, t = panggil("POST", "/talents/roll", token=token)
periksa(kode == 409, f"roll tanpa jatah menjawab {kode}, seharusnya 409")

# ── 8. Naik level membuka jatah baru ─────────────────────────────────────
psql(f"UPDATE arutha_user SET level = 5 WHERE id = '{uid}';", sunyi=True)
kode, t = panggil("GET", "/talents", token=token)
periksa(t["jatah"]["total"] == 4 and t["jatah"]["sisa"] == 2,
        f"setelah naik ke level 5: total {t['jatah']['total']} sisa {t['jatah']['sisa']}, "
        "seharusnya 4/2")
periksa(t["sesi"]["level"] == 4, f"undian berikutnya level {t['sesi']['level']}, seharusnya 4")

# ── 9. Bakat penuh: memilih berarti menunjuk yang dilepas ────────────────
# Isi bakat sampai penuh lewat undian asli, supaya jalurnya benar-benar teruji.
for level_harap in (4, 5):
    kode, t = panggil("POST", "/talents/roll", token=token)
    periksa(kode == 200 and t["sesi"]["level"] == level_harap,
            f"undian level {level_harap} terbuka (jawaban {kode})")
    kode, t = panggil("POST", "/talents/select", {"slot": 1, "lepas": []}, token=token)
    periksa(kode == 200, f"mengambil kartu di level {level_harap} menjawab {kode}")

periksa(len(t["dimiliki"]) == 3, f"bakat dimiliki {len(t['dimiliki'])}, seharusnya penuh (3)")

psql(f"UPDATE arutha_user SET level = 6 WHERE id = '{uid}';", sunyi=True)
kode, t = panggil("POST", "/talents/roll", token=token)
periksa(kode == 200, f"undian level 6 terbuka (jawaban {kode})")

kode, g = panggil("POST", "/talents/select", {"slot": 1, "lepas": []}, token=token)
periksa(kode == 409, f"memilih tanpa melepas saat penuh menjawab {kode}, seharusnya 409")
periksa("lepas" in json.dumps(g).lower() or "penuh" in json.dumps(g).lower(),
        f"pesan galat saat penuh menjelaskan soal melepas: {g}")

id_lama = t["dimiliki"][0]["id"]
id_kartu = t["kartu"][0]["bakat"]["id"]
kode, t = panggil("POST", "/talents/select", {"slot": 1, "lepas": [id_lama]}, token=token)
periksa(kode == 200, f"memilih sambil melepas menjawab {kode}")
periksa(len(t["dimiliki"]) == 3, f"bakat tetap {len(t['dimiliki'])}, seharusnya 3")
periksa(id_lama not in [d["id"] for d in t["dimiliki"]], "bakat yang ditunjuk benar-benar dilepas")
periksa(id_kartu in [d["id"] for d in t["dimiliki"]], "kartu yang diambil benar-benar dimiliki")

kode, g = panggil("POST", "/talents/select", {"slot": 1, "lepas": ["bukan-milikku"]}, token=token)
periksa(kode == 409, f"melepas bakat yang bukan milik menjawab {kode}, seharusnya 409")

# ── 10. Sisa aturan lama (4 bakat) bisa dirapikan lewat /release ─────────
# Bakatnya harus bakat ASLI dari katalog: balasan server hanya memuat bakat
# yang dikenal, jadi id karangan akan tersembunyi dari daftar dan ujian ini
# tidak menguji apa pun.
kode, katalog = panggil("GET", "/codex", token=token)
semua_id = [x["id"] for x in (katalog.get("talents") or [])]
periksa(len(semua_id) > 0, f"katalog bakat terbaca ({len(semua_id)} bakat)")

milik = [d["id"] for d in t["dimiliki"]]
kandidat_lepas = next((x for x in semua_id if x not in milik), None)
periksa(kandidat_lepas is not None, "ada bakat katalog yang belum dimiliki, untuk diuji")

terpakai_sebelum = t["jatah"]["terpakai"]
psql(
    "INSERT INTO arutha_talent_roll (user_id, level, urutan, talent_id, rarity, aksi, sumber) "
    f"VALUES ('{uid}', 2, 1, '{kandidat_lepas}', 'common', 'picked', 'admin');",
    sunyi=True,
)
kode, t = panggil("GET", "/talents", token=token)
periksa(len(t["dimiliki"]) == 4, f"bakat dimiliki {len(t['dimiliki'])}, seharusnya 4")
periksa(kandidat_lepas in [d["id"] for d in t["dimiliki"]],
        "bakat pemberian admin ikut terbaca sebagai milik")
periksa(t["jatah"]["terpakai"] == terpakai_sebelum,
        f"jatah terpakai {t['jatah']['terpakai']} (sebelum {terpakai_sebelum}) — "
        "bakat pemberian admin tidak boleh memakai jatah undian")

kode, t = panggil("POST", "/talents/release", {"talent_id": kandidat_lepas}, token=token)
periksa(kode == 200, f"POST /talents/release menjawab {kode}")
periksa(len(t["dimiliki"]) == 3, f"bakat setelah dilepas {len(t['dimiliki'])}, seharusnya 3")
periksa(kandidat_lepas not in [d["id"] for d in t["dimiliki"]], "bakat yang dilepas hilang")

kode, g = panggil("POST", "/talents/release", {"talent_id": kandidat_lepas}, token=token)
periksa(kode == 409, f"melepas dua kali menjawab {kode}, seharusnya 409")

# ── 11. Tanpa token ──────────────────────────────────────────────────────
kode, _ = panggil("GET", "/talents")
periksa(kode == 401, f"GET /talents tanpa token menjawab {kode}, seharusnya 401")

akhiri()
