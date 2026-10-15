#!/usr/bin/env python3
"""Menguji nada balasan The Arbiter lewat API, tanpa peramban.

Dipakai untuk menyetel system prompt: satu kali jalan mencetak balasan apa
adanya supaya bisa dinilai, bukan ditebak.
"""
import json
import subprocess
import sys
import time
import urllib.request

API = "http://127.0.0.1:8080"


def token() -> str:
    with open("/tmp/token-ui.txt", "r", encoding="utf-8") as f:
        return f.read().strip()


def tanya(pesan: str, mode: str = "arbiter", riwayat=None) -> dict:
    body = json.dumps(
        {"mode": mode, "message": pesan, "history": riwayat or []}
    ).encode()
    req = urllib.request.Request(
        f"{API}/ai/chat",
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token()}",
        },
        method="POST",
    )
    mulai = time.time()
    with urllib.request.urlopen(req, timeout=180) as res:
        data = json.loads(res.read().decode())
    data["_detik"] = round(time.time() - mulai, 1)
    return data


def main():
    kasus = json.loads(sys.argv[1]) if len(sys.argv) > 1 else [
        ["arbiter", "aku nunda tugas besar terus, gimana?"],
        ["arbiter", "menurutmu aku harus mulai dari mana buat belajar coding?"],
        ["soulguard", "hari ini berat banget, nggak tahu kenapa"],
    ]
    for mode, pesan in kasus:
        print("=" * 72)
        print(f"[{mode}] {pesan}")
        print("-" * 72)
        try:
            d = tanya(pesan, mode)
            print(d.get("reply", "(kosong)"))
            print(f"-- provider={d.get('provider')} model={d.get('model')} "
                  f"fallback={d.get('fallback')} {d['_detik']}s")
        except Exception as e:
            print(f"GAGAL: {type(e).__name__}: {e}")


if __name__ == "__main__":
    main()
