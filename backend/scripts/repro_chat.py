"""Reproduksi galat POST /api/ai/chat lewat proksi web (kuki httpOnly).

Akun uji dibuat langsung di basis data dengan `password_hash` NULL dan token
ditandatangani sendiri memakai JWT_SECRET dari lingkungan, jadi tidak ada kata
sandi siapa pun yang disentuh. Akun dihapus lagi di akhir.
"""
import base64
import hashlib
import hmac
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

DB = os.environ["DATABASE_URL"]
SECRET = os.environ["JWT_SECRET"]
NAMA = "uji-chat-ai"
EMAIL = "uji-chat-ai@contoh.invalid"


def psql(sql):
    r = subprocess.run(["psql", DB, "-v", "ON_ERROR_STOP=1", "-tA", "-c", sql],
                       capture_output=True, text=True)
    if r.returncode != 0:
        print("SQL gagal:", r.stderr.strip()[:400])
        return ""
    return r.stdout.strip()


def b64(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b"=")


def token(uid, role="user"):
    now = int(time.time())
    kepala = b64(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    isi = b64(json.dumps({"uid": uid, "role": role, "sub": uid, "iat": now, "exp": now + 3600},
                         separators=(",", ":")).encode())
    tanda = b64(hmac.new(SECRET.encode(), kepala + b"." + isi, hashlib.sha256).digest())
    return (kepala + b"." + isi + b"." + tanda).decode()


def panggil(url, isi, tkn, kuki=True, metode="POST"):
    data = json.dumps(isi).encode() if isi is not None else None
    h = {"Content-Type": "application/json"}
    if kuki:
        h["Cookie"] = "arutha_at=" + tkn
    else:
        h["Authorization"] = "Bearer " + tkn
    req = urllib.request.Request(url, data=data, method=metode, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.status, r.read().decode()[:500]
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:900]
    except Exception as e:  # noqa: BLE001
        return -1, f"{type(e).__name__}: {e}"


psql(f"DELETE FROM arutha_user WHERE username = '{NAMA}';")
uid = psql(f"""
WITH baru AS (
  INSERT INTO arutha_user (username, email, password_hash, level, xp)
  VALUES ('{NAMA}', '{EMAIL}', NULL, 3, 300)
  RETURNING id
) SELECT id FROM baru;""").strip()
print("uid uji:", uid)
tkn = token(uid)

print("\n── /ai/chat (arbiter) lewat proksi web")
print(panggil("http://127.0.0.1:3000/api/ai/chat",
              {"mode": "arbiter", "message": "aku mau mulai konsisten belajar", "history": []}, tkn))

print("\n── /ai/chat (soulguard) lewat proksi web")
print(panggil("http://127.0.0.1:3000/api/ai/chat",
              {"mode": "soulguard", "message": "hari ini berat banget"}, tkn))

print("\n── /ai/mental-check lewat proksi web")
print(panggil("http://127.0.0.1:3000/api/ai/mental-check",
              {"mood": "lelah", "note": "tugas menumpuk"}, tkn))

print("\n── /ai/quests/refresh lewat proksi web")
print(panggil("http://127.0.0.1:3000/api/ai/quests/refresh", {"count": 2}, tkn))

print("\n── /ai/history lewat proksi web")
print(panggil("http://127.0.0.1:3000/api/ai/history", None, tkn, metode="GET"))

print("\n── riwayat obrolan tersimpan:")
print(psql(f"SELECT count(*) FROM chat_logs WHERE user_id = '{uid}';"))

psql(f"DELETE FROM chat_logs WHERE user_id = '{uid}';")
psql(f"DELETE FROM arutha_mood_journal WHERE user_id = '{uid}';")
psql(f"DELETE FROM arutha_quest_log WHERE user_id = '{uid}';")
psql(f"DELETE FROM arutha_user WHERE id = '{uid}';")
print("\nakun uji dihapus:", psql(f"SELECT count(*) FROM arutha_user WHERE username = '{NAMA}';"))
