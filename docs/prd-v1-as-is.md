# PRD — ARUTHA (Aruthtale Chronicles)

|                          |                                                                                    |
| ------------------------ | ---------------------------------------------------------------------------------- |
| **Status**               | Dokumen hidup (baseline aplikasi yang sudah berjalan)                              |
| **Versi aplikasi**       | 1.0.0 — *The Awakening*                                                            |
| **Tanggal**              | 13 Oktober 2026                                                                    |
| **Jenis dokumen**        | PRD lengkap (as-is) — menjadi dasar sebelum perombakan (rework)                    |
| **Pemilik produk**       | Aruthtale/Ibnu Rch (pengembang tunggal / solo developer)                           |
| **Platform**             | Web (PWA) + Android native (Capacitor)                                             |
| **Bahasa produk**        | Indonesia/Inggris                                                                  |
| **Dokumen acuan format** | `2026-10-01-prd-kantin-skoolia.md` & `2026-10-01-prd-kantin-skoolia-non-teknis.md` |

> **Cara membaca dokumen ini.** PRD ini menggambarkan **kondisi aplikasi Arutha yang SUDAH ADA saat ini** (apa adanya / *as-is*), bukan rencana fitur baru. Tujuannya agar sebelum aplikasi dirombak, seluruh logika, alur, aturan, dan perilaku sistem terdokumentasi lengkap dan tidak ada yang terlewat.
>
> Dokumen ini ditulis dengan bahasa sederhana dan menghindari istilah ambigu. Setiap istilah teknis dijelaskan saat pertama muncul.

---

## Daftar Isi

1. Latar Belakang & Tujuan
2. Ringkasan Produk
3. Konsep Inti (RPG-ifikasi Kehidupan)
4. Glosarium
5. Aktor & Peran
6. Arsitektur Teknologi & Integrasi
7. Model Data (Skema Database)
8. Sistem Inti (Mekanik Permainan)
9. Mesin AI (Google Gemini/OpenRouter/Grok)
10. Alur Pengguna Menyeluruh (End-to-End)
11. Halaman & Fitur — Pengenalan (Landing, Login, Register, Lupa Password)
12. Halaman & Fitur — Onboarding & Character Reveal
13. Halaman & Fitur — Dashboard (Pusat Misi)
14. Halaman & Fitur — Profil (Character Sheet)
15. Halaman & Fitur — Pengaturan (Settings)
16. Halaman & Fitur — Papan Peringkat (Leaderboard)
17. Halaman & Fitur — Codex (Ensiklopedia)
18. Halaman & Fitur — Surat (Mail)
19. Halaman & Fitur — Soul Guard (Konseling AI)
20. Halaman & Fitur — Admin Sanctum
21. Komponen Bersama (Navbar, Widget Chat, Splash, dll.)
22. Kebutuhan Non-Fungsional
23. Keamanan & Privasi Data
24. Deployment, Build & Distribusi
25. Metrik Keberhasilan
26. Risiko, Utang Teknis & Keputusan Terbuka
27. Ruang Lingkup Perombakan (Rekomendasi)
28. Penutup

---

# 1. Latar Belakang & Tujuan

## 1.1 Permasalahan Awal — Kenapa Aplikasi Ini Dibuat

Arutha lahir dari satu masalah pribadi yang sangat nyata dan umum dialami banyak orang: **pengembangan diri terasa membosankan, tidak konsisten, dan tidak ada yang "menghargai" usaha kita.**

Penjabaran masalahnya:

1. **Perbaikan diri tidak punya sistem umpan balik yang memuaskan.** Ketika seseorang berniat memperbaiki hidup (olahraga, belajar, menabung, menjaga hubungan, mengelola emosi), tidak ada yang langsung "membayar" usahanya. Tidak ada XP, tidak ada level, tidak ada progres yang terlihat. Akibatnya motivasi cepat habis.

2. **Nasihat self-improvement bersifat generik.** Aplikasi produktivitas biasa memberi daftar tugas (to-do) yang kaku dan sama untuk semua orang. Padahal setiap orang punya titik lemah berbeda: ada yang jiwanya kosong, ada yang raganya lemah, ada yang hartanya berantakan, ada yang ilmunya jalan di tempat, ada yang karma (hubungan/empati)-nya diabaikan.

3. **Kesehatan mental sering diabaikan atau tabu.** Orang butuh tempat bercerita yang aman, tidak menghakimi, dan selalu tersedia — bukan hanya saat sedang krisis. Belum ada teman bicara yang sekaligus memahami konteks hidup pengguna.

4. **Tidak ada catatan perjalanan (journey) yang membanggakan.** Perubahan hidup yang dicapai berbulan-bulan sering tidak terdokumentasi, sehingga pengguna tidak bisa melihat seberapa jauh ia sudah melangkah.

**Kesimpulan masalah:** orang butuh cara mengubah hidup yang terasa **seperti bermain game** — seru, punya progres nyata, punya "dunia" dan identitas, punya teman pendamping — sehingga perbaikan diri menjadi kegiatan yang dinanti, bukan beban.

## 1.2 Tujuan Aplikasi

Arutha dibuat untuk:

1. **Mengubah hidup menjadi sebuah RPG (Role-Playing Game).** Setiap pengguna menjadi "pahlawan" dengan karakter, statistik, level, dan perjalanan yang berkembang dari kebiasaan nyata sehari-hari.

2. **Mengubah tugas perbaikan diri menjadi "misi" (quest) yang personal.** Setiap hari, Arutha memberi misi yang **disesuaikan dengan titik terlemah pengguna** dan **suasana hati** pengguna hari itu. Jadi nasihat tidak lagi generik.

3. **Menyediakan "Game Master" berbasis AI.** AI (Google Gemini) berperan sebagai pengarah permainan yang: membuat soal kalibrasi, menganalisis kepribadian, menyusun misi harian, **memverifikasi bukti** penyelesaian misi, dan memberi wawasan harian.

4. **Menyediakan pendamping kesehatan mental yang aman.** Melalui "Soul Guard", pengguna bisa bercerita tentang perasaannya kapan saja, dengan deteksi tingkat risiko (hijau/kuning/merah) dan saran tindakan.

5. **Membuat progres terasa nyata dan terlihat.** Lewat level, XP, streak (rentetan hari aktif), radar statistik, lencana pencapaian, kartu pahlawan (hero card), dan papan peringkat.

6. **Mendokumentasikan perjalanan pengguna** sebagai "Character Sheet" (lembar karakter) dan "Chronicle of Identity" (kisah identitas) yang bisa dibanggakan dan ditinjau kembali.

## 1.3 Sasaran Pengguna

- **Pengguna utama:** individu yang ingin memperbaiki diri (produktivitas, kesehatan fisik, keuangan, pengetahuan, dan hubungan sosial/emosional) dan menyukai nuansa game/fantasi.
- **Rentang usia (data yang dikumpulkan):** diisi saat pendaftaran (usia & gender) — aplikasi meminta usia dan gender secara eksplisit.
- **Pengguna kedua:** admin/pengembang (satu akun khusus) yang mengelola konten misi dunia dan memantau pemain melalui **Admin Sanctum**.

## 1.4 Prinsip Desain Produk

1. **Mobile-first.** Dioptimalkan untuk Android (Capacitor) dan layar kecil; web juga sangat wajib untuk di optimalkan.
2. **AI sebagai narator, bukan pengganti pengguna.** AI memandu, memverifikasi, dan menarasikan; keputusan tetap milik pengguna.
3. **Personal, bukan generik.** Misi dibuat berdasarkan statistik terendah + mood pengguna.
4. **Jujur & terverifikasi.** Bukti penyelesaian misi diverifikasi AI; bukti asal-asalan ditolak.
5. **Konsisten lebih penting daripada keras.** Sistem streak, decay, dan recovery mendorong kebiasaan berkelanjutan, bukan hukuman yang mematikan.
6. **Estetika "Dark RPG" premium.** Tema gelap, efek kaca (glassmorphism), animasi halus (Framer Motion), dan nuansa sinematik.
7. **Gratis untuk pemilik tunggal.** Dijalankan dengan biaya minimal (Supabase + Gemini/openrouter/grok + hosting + domain).

---

# 2. Ringkasan Produk

**ARUTHA** adalah aplikasi pengembangan diri berbasis AI yang mengubah kehidupan nyata pengguna menjadi sebuah permainan peran (RPG). Deskripsi resmi dari metadata aplikasi:

> *"Ubah hidupmu menjadi RPG. Bangun stat Jiwa, Raga, Harta, Ilmu, dan Karma melalui quest harian berbasis AI."*

Inti pengalaman:

- Pengguna **mendaftar** dan mengisi data diri (username, email, password, tanggal lahir, gender).
- Pengguna melewati **kalibrasi jiwa (Onboarding)**: menjawab 10 pertanyaan psikologis yang dibuat AI, lalu (opsional) 5 pertanyaan lanjutan yang lebih spesifik.
- AI **menganalisis** jawaban dan menghasilkan: tipe kepribadian (gaya MBTI), gelar kepribadian (*Personality Title*), ringkasan karakter, distribusi 5 dimensi stat, wawasan harian (*Oracle*), bakat awal, dan **misi pertama**.
- Hasil ini ditampilkan di layar **Character Reveal** yang sinematik, lalu pengguna masuk ke **Dashboard**.
- Di **Dashboard**, setiap hari pengguna mendapat **misi harian** berdasarkan stat terendah & mood, bisa mencatat mood, menarik **kartu tarot harian**, melihat **event musiman**, dan mengklaim **streak**.
- Pengguna menyelesaikan misi dengan mengirim **bukti (catatan + foto opsional)** yang **diverifikasi AI**; jika lolos, pengguna mendapat **XP** dan stat naik.
- Perjalanan pengguna tercatat di **Profil** (Character Sheet), **Codex** (ensiklopedia), dan **Leaderboard**.
- Pengguna dapat berbincang dengan **The Arbiter** (asisten data) dan **Soul Guard** (konselor AI).
- Jika pengguna tidak aktif lebih dari 3 hari, terjadi **decay** (penalti stat) dan muncul **Recovery Quest** untuk memulihkan diri.

---

# 3. Konsep Inti (RPG-ifikasi Kehidupan)

Berikut konsep-konsep yang menjadi "aturan dunia" Arutha:

| Konsep | Padanan di kehidupan nyata | Padanan di Arutha |
|---|---|---|
| **Karakter** | Diri pengguna | Profil pahlawan (username, gelar, level) |
| **Statistik** | Aspek hidup yang dibangun | 5 Dimensi: JIWA, RAGA, HARTA, ILMU, KARMA |
| **XP (Experience Point)** | "Poin usaha" | Diberikan setiap misi selesai & streak diklaim |
| **Level** | Tingkat kemajuan | Naik setiap XP melewati ambang `level × 1000` |
| **Quest (Misi)** | Tugas perbaikan diri | Daily, Weekly, Monthly, Global, Recovery |
| **Bukti** | Usaha nyata | Catatan teks + foto, diverifikasi AI |
| **Talent (Bakat)** | Kekuatan/kebiasaan positif | Pasif yang menambah stat atau XP |
| **Streak** | Konsistensi | Rentetan hari aktif berturut-turut |
| **Decay** | Kemunduran karena lalai | Penalti stat jika tidak aktif > 3 hari |
| **Event Musiman** | Momentum/spirit tertentu | Bonus XP harian per dimensi |
| **Gelar** | Identitas | Personality Title hasil analisis AI |
| **Codex** | Buku catatan/ensiklopedia | Kumpulan pengetahuan, arketipe, refleksi |

---

# 4. Glosarium

| Istilah                           | Arti                                                                                                                                                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Arutha / Aruthtale Chronicles** | Nama aplikasi dan nama "dunia" naratifnya                                                                                                                                                                            |
| **Dimensi**                       | Salah satu dari 5 statistik utama: JIWA, RAGA, HARTA, ILMU, KARMA                                                                                                                                                    |
| **Stat**                          | Nilai angka tiap dimensi (0–100)                                                                                                                                                                                     |
| **XP**                            | Poin pengalaman; bahan bakar naik level                                                                                                                                                                              |
| **Level**                         | Tingkat pahlawan; ambang naik = `level × 1000` XP                                                                                                                                                                    |
| **Streak**                        | Jumlah hari berturut-turut aktif/menyelesaikan misi                                                                                                                                                                  |
| **Quest / Misi**                  | Tugas yang harus diselesaikan untuk mendapat XP                                                                                                                                                                      |
| **Rites**                         | Nama tema untuk misi **Harian (Daily)**                                                                                                                                                                              |
| **Trials**                        | Nama tema untuk misi **Mingguan (Weekly)**                                                                                                                                                                           |
| **Sagas**                         | Nama tema untuk misi **Bulanan (Monthly)**                                                                                                                                                                           |
| **World / Anomaly**               | Misi **Global** yang dibuat admin dan dikerjakan bersama semua pemain dan hanya 5-10 user yang bisa mengerjakan misinya, setelah itu maka misi akan hilang                                                           |
| **Recovery Quest**                | Misi pemulihan yang muncul setelah masa tidak aktif (decay)                                                                                                                                                          |
| **Decay**                         | Penurunan stat otomatis akibat tidak aktif lebih dari 3 hari                                                                                                                                                         |
| **Fatigue**                       | "Kelelahan" karakter yang menumpuk saat tidak aktif (`fatigue_days`)                                                                                                                                                 |
| **Talent / Bakat**                | Kemampuan pasif yang dipilih saat naik level (milestone tertentu)                                                                                                                                                    |
| **Milestone**                     | Level tertentu yang memberi kesempatan memilih bakat: 1, 3, 5, 10, 15, 20, 25, 30, dan user hanya bisa memiliki 3 stat saja, dan bisa di reroll/skip jika user inginkan, agar tidak terjadi nya kerusakan dan cheat. |
| **Oracle**                        | Pesan wawasan harian dari AI di Dashboard                                                                                                                                                                            |
| **The Arbiter**                   | Teman/ asisten AI berbasis data statistik pengguna                                                                                                                                                                   |
| **Soul Guard**                    | Konselor AI untuk kesehatan mental                                                                                                                                                                                   |
| **Character Reveal**              | Layar pengungkapan identitas karakter setelah onboarding                                                                                                                                                             |
| **Character Sheet**               | Halaman Profil (lembar karakter)                                                                                                                                                                                     |
| **Chronicle of Identity**         | Narasi kisah identitas pengguna hasil AI                                                                                                                                                                             |
| **Codex**                         | Ensiklopedia dalam aplikasi (arketipe, dimensi, refleksi, dll.)                                                                                                                                                      |
| **Hero Card**                     | Gambar kartu pahlawan hasil komposisi kanvas                                                                                                                                                                         |
| **Mail / Surat**                  | Kotak pesan dalam aplikasi (personal & broadcast)                                                                                                                                                                    |
| **Broadcast**                     | Pesan massal admin ke semua pengguna                                                                                                                                                                                 |
| **Mood Journal**                  | Jurnal suasana hati harian (skala 1–5)                                                                                                                                                                               |
| **Seasonal Event**                | Event harian bergilir dengan bonus XP per dimensi                                                                                                                                                                    |
| **Admin Sanctum**                 | Panel kontrol admin                                                                                                                                                                                                  |
| **RLS**                           | Row Level Security — aturan akses baris data di Supabase                                                                                                                                                             |
| **Decay System**                  | Modul yang mengatur penalti ketidakaktifan                                                                                                                                                                           |
| **generateWithFallback**          | Fungsi AI yang mencoba beberapa model & cache                                                                                                                                                                        |

---

# 5. Aktor & Peran

| Aktor                                  | Deskripsi                             | Hak/aktivitas utama                                                                                                            |
| -------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Pengguna (Pahlawan)**                | Pemain terdaftar                      | Onboarding, mengerjakan misi, klaim streak, ganti nama, atur tema, baca surat, chat AI, lihat profil/leaderboard/codex         |
| **Pengguna Baru (belum terdaftar)**    | Calon pemain                          | Melihat Landing Page, mendaftar/masuk                                                                                          |
| **Admin (Pemilik)**                    | Email khusus `aruthtale@gmail.com`    | Semua hak pengguna + Admin Sanctum (kelola pemain, misi global, review bukti, broadcast, bonus XP, reset cooldown, hapus data) |
| **Sistem AI (Gemini)/Openrouter/Grok** | Mesin Google Gemini, Openrouter, Grok | Membuat soal, menganalisis, menyusun misi, memverifikasi bukti, menarasikan, menjadi teman chat                                |
| **Backend (Supabase)**                 | Layanan basis data & autentikasi      | Menyimpan semua data, autentikasi, dan RLS                                                                                     |

Catatan: **tidak ada sistem multi-role formal** (RBAC). Admin ditentukan hanya dengan **whitelist email** (`APP_CONFIG.ADMIN_EMAILS = ['aruthtale@gmail.com']`) yang dicek fungsi `isAdmin(email)`.

---

# 6. Arsitektur Teknologi & Integrasi

## 6.1 Tumpukan Teknologi (Tech Stack)

**Frontend:**
- **React 19** + **TypeScript** — kerangka antarmuka.
- **Vite 6** — alat build & dev server (dev di port 3000).
- **Tailwind CSS v4** (`@tailwindcss/vite`) — sistem gaya/tema.
- **Framer Motion 12** — animasi & transisi halaman (durasi transisi ~500 ms).
- **Zustand 5** — manajemen state global (store `useStore`, store toast `useToast`).
- **Recharts 3** — grafik radar (stat) dan grafik lain.
- **lucide-react** — ikon.
- **react-markdown** — menampilkan teks berformat dari AI.
- **html2canvas** — membuat gambar (untuk hero card).
- **react-dropzone** — unggah berkas (foto bukti).
- **clsx + tailwind-merge** — utilitas penggabung kelas CSS (`cn`).

**Backend & Layanan:**
- **Supabase** — autentikasi (email/password + Google OAuth) dan basis data (Postgres) dengan RLS. Koneksi dibuat di `src/lib/supabase.ts` memakai `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`.
- **Google Gemini** (`@google/genai`) — mesin AI. Kunci dari `VITE_GEMINI_API_KEY`.

**Mobile & Distribusi:**
- **Capacitor 8** (`@capacitor/core|cli|android`, `@capacitor/app`) — membungkus web menjadi aplikasi Android. `appId: com.aruthtale.arutha`, `appName: Arutha`, `webDir: dist`.
- **vite-plugin-pwa** — menjadikan web sebagai PWA (bisa dipasang & punya manifest).
- **Prisma 7** — skema basis data versi pengembang (datasource MySQL), dipakai untuk merancang/mendorong skema.

**Pengujian:**
- **Vitest 4** + **jsdom** + **@testing-library/react** — unit test. Berkas uji di folder `__tests__/`: `useStore.test.ts`, `decaySystem.test.ts`, `dateUtils.test.ts`.

**Skrip npm (package.json):**
- `dev` → `vite --port=3000 --host=0.0.0.0`
- `build` → `vite build`
- `preview` → `vite preview`
- `clean` → `rm -rf dist`
- `lint` → `tsc --noEmit`

## 6.2 Diagram Arsitektur (Sederhana)

```
┌──────────────────────────── PERANGKAT PENGGUNA ────────────────────────────┐
│  Web Browser (PWA)              │        Aplikasi Android (Capacitor)      │
│  React 19 + Vite + Tailwind     │        (membungkus web "dist")           │
└───────────────┬─────────────────┴──────────────────┬───────────────────────┘
                │                                     │
                │  (1) Login / data pemain            │  Deep link:
                │      (Supabase JS SDK)              │  com.aruthtale.arutha://login-callback
                ▼                                     ▼
        ┌───────────────────────┐            ┌──────────────────────┐
        │  SUPABASE             │            │  Google OAuth        │
        │  • Auth (email/Google)│◄──────────►│  (untuk login Google)│
        │  • Database (Postgres)│            └──────────────────────┘
        │  • RLS (keamanan baris)│
        └───────────────────────┘
                ▲
                │ (2) Simpan/baca data (arutha_user, quest, mail, dsb.)
                │
        ┌───────┴───────────────────────────────────────────────────────────┐
        │  MESIN AI — Google Gemini (@google/genai)                          │
        │  • Fungsi: onboarding, analisis karakter, misi harian, verifikasi  │
        │  • Fallback multi-model + cache di tabel ai_cache                  │
        └───────────────────────────────────────────────────────────────────┘
```

## 6.3 Integrasi Eksternal

| Layanan | Dipakai untuk | Keterangan |
|---|---|---|
| **Supabase Auth** | Login/registrasi (email+password, Google OAuth), reset password | Sesi disimpan; dipantau via `onAuthStateChange` |
| **Supabase Database** | Semua tabel aplikasi | Diakses lewat Supabase JS SDK; sebagian dilindungi RLS |
| **Google Gemini** | Semua fitur AI | Dipanggil dari browser (`lib/gemini.ts`) |
| **Google OAuth** | Login via Google | Redirect balik ke aplikasi Android lewat skema `com.aruthtale.arutha` |
| **Capacitor Android** | Aplikasi native | `server`/`webDir` menunjuk ke folder `dist` (mode Local Web Dir) |

**Catatan penting integrasi:**
- Aplikasi berjalan dengan **mode Local Web Dir** (bukan memuat URL Vercel) agar tetap bisa dibuka tanpa jaringan; background Android diset hitam pekat (`#000000`) untuk menghindari kedipan putih saat aplikasi dibuka.
- **Deep link** `com.aruthtale.arutha://login-callback` dipakai agar login Google (yang terjadi di browser) bisa kembali ke aplikasi Android.
- **Refresh sesi** dilakukan sebelum operasi data sensitif untuk mencegah error `AuthSessionMissing`.
- **Fail-safe update**: jika pembaruan metadata Auth gagal, aplikasi tetap memprioritaskan pembaruan ke tabel `arutha_user` agar nama pengguna tetap tersimpan.

---

# 7. Model Data (Skema Database)

## 7.1 Catatan Sumber Skema

Skema basis data Arutha didefinisikan di **dua tempat**:
1. **`prisma/schema.prisma`** (datasource MySQL) — memuat definisi lengkap sebagian besar tabel.
2. **`supabase/migrations/*.sql`** (7 berkas, Postgres) — menambah kolom & membuat 3 tabel (`arutha_quest_log`, `ai_cache`, `arutha_mood_journal`).

> **Temuan penting (utang teknis):** ada **inkonsistensi tipe ID** — migration SQL memakai `UUID` (Postgres) sedangkan Prisma memakai `VARCHAR(36)` default `uuid()`; sebagian kolom enum di Prisma ditulis sebagai `TEXT + CHECK` di SQL. Ini harus diselesaikan saat perombakan.

## 7.2 Daftar Tabel

| Tabel | Fungsi |
|---|---|
| `arutha_user` | Data utama pemain (akun, level, XP, streak, quest aktif, bakat, dll.) |
| `character_profile` | Hasil analisis AI (tipe kepribadian, gelar, ringkasan, 5 stat, rationale) |
| `stat_history` | Riwayat snapshot statistik (untuk grafik perkembangan) |
| `quest_logs` | Riwayat misi (versi ringkas) |
| `arutha_quest_log` | Tabel pusat riwayat & progres semua misi (dengan bukti & feedback AI) |
| `dimension_reflections` | Catatan refleksi per dimensi |
| `arutha_global_quests` | Misi dunia (global) buatan admin |
| `arutha_global_quest_submissions` | Bukti pengiriman misi global oleh pemain (menunggu review admin) |
| `arutha_mail` | Kotak surat (personal ke 1 user, atau broadcast `user_id = null`) |
| `arutha_broadcasts` | Tabel broadcast (didefinisikan; broadcast aktif memakai `arutha_mail`) |
| `chat_logs` | Riwayat chat dengan AI (Arbiter / Soul Guard) |
| `ai_cache` | Cache respons AI (agar hemat kuota & cepat) |
| `arutha_mood_journal` | Jurnal mood harian (1 entri per user per hari) |

## 7.3 Detail Kolom Tiap Tabel

### 7.3.1 `arutha_user` (model `User`)
Kolom: `id`, `supabase_id` (unik, tautan ke Auth), `email` (unik), `password`, `username` (unik), `usia`, `gender`, `level` (default 1), `xp` (default 0), `active_quests` (JSON), `last_quest_update`, `refresh_count` (default 0), `last_refresh_date`, `created_at`, `updated_at`, `fatigue_days` (default 0), `last_active_date`, `name_change_count` (default 0), `last_name_change`, `streak` (default 0), `last_streak_date`, `talents` (JSON), `birth_date`, `zodiac`, `last_evolution_date`, `available_weekly_quests` (JSON), `active_weekly_quests` (JSON), `last_weekly_reset`, `talent_choices_available` (default 0), `pending_talent_pool` (JSON), `total_choices_granted` (default 0).

Relasi: ke `character_profile[]`, `stat_history[]`, `arutha_quest_log[]`, `arutha_global_quest_submissions[]`, `dimension_reflections[]`, `quest_logs[]`.

### 7.3.2 `character_profile` (model `CharacterProfile`)
Kolom: `id`, `user_id` (FK → `arutha_user`), `personality_type`, `personality_title`, `personality_desc`, `character_summary`, `jiwa`, `raga`, `harta`, `ilmu`, `karma`, `created_at`, `rationale`.

### 7.3.3 `stat_history` (model `StatHistory`)
Kolom: `id`, `user_id` (FK), `jiwa`, `raga`, `harta`, `ilmu`, `karma` (semua `Int` default 0), `created_at`.

### 7.3.4 `quest_logs` (model `QuestLog`)
Kolom: `id`, `user_id` (FK), `title`, `description`, `stat_type`, `xp_gained`, `user_note`, `completed_at`.

### 7.3.5 `arutha_quest_log` (tabel pusat riwayat misi)
Kolom: `id` (UUID), `user_id` (UUID, FK → `arutha_user(id)` ON DELETE CASCADE), `quest_id`, `quest_type` (enum: `DAILY`, `WEEKLY`, `RECOVERY`, `GLOBAL`, `WORLD`), `title`, `stat_type`, `xp_reward` (default 0), `proof_note`, `proof_photo_url`, `ai_feedback`, `status` (enum: `IN_PROGRESS`, `COMPLETED`, `FAILED`; default `IN_PROGRESS`), `current_step` (default 0), `total_steps` (default 1), `created_at`, `updated_at`.

Tambahan: trigger `update_arutha_quest_log_updated_at` (memperbarui `updated_at` otomatis), indeks `idx_quest_log_user_id` & `idx_quest_log_created_at`.

### 7.3.6 `dimension_reflections` (model `DimensionReflection`)
Kolom: `id`, `user_id` (FK), `dimension`, `reflection_text`, `created_at`.

### 7.3.7 `arutha_global_quests` (misi dunia)
Kolom: `id`, `title`, `description`, `stat_type` (default "JIWA"), `reward_xp` (default 500), `expires_at`, `is_claimed` (default false), `claimed_by`, `claimed_at`, `created_at`.

### 7.3.8 `arutha_global_quest_submissions` (bukti misi global)
Kolom: `id`, `quest_id` (FK → `arutha_global_quests`), `user_id` (FK → `arutha_user`), `proof_photo`, `proof_note`, `status` (default "PENDING"; nilai: `PENDING`/`APPROVED`/`REJECTED`), `created_at`.

### 7.3.9 `arutha_mail` (kotak surat)
Kolom: `id`, `user_id` (boleh `null` = broadcast ke semua), `message`, `is_read` (default false), `created_at`.

### 7.3.10 `arutha_broadcasts`
Kolom: `id`, `message`, `active` (default true), `created_at`.

### 7.3.11 `chat_logs` (riwayat chat AI)
Kolom: `id`, `user_id`, `role` (enum: `user`, `assistant`), `content`, `created_at`, `category` (default "arbiter"; nilai lain "soulguard").

### 7.3.12 `ai_cache` (cache AI)
Kolom: `id` (UUID), `cache_key` (unik), `model`, `prompt`, `response` (JSONB), `created_at`, `expires_at`. Indeks: `idx_ai_cache_key`, `idx_ai_cache_expires_at`.

### 7.3.13 `arutha_mood_journal` (jurnal mood)
Kolom: `id` (UUID), `user_id` (UUID, FK → `auth.users(id)` ON DELETE CASCADE), `mood` (`smallint`, 1–5), `note`, `date` (default hari ini), `created_at`. Unik: `(user_id, date)`. Indeks: `idx_mood_journal_user_date`.

## 7.4 Enum & Aturan Nilai

| Enum | Nilai |
|---|---|
| `quest_type` | `DAILY`, `WEEKLY`, `RECOVERY`, `GLOBAL`, `WORLD` |
| `status` (quest log) | `IN_PROGRESS`, `COMPLETED`, `FAILED` |
| `status` (submission global) | `PENDING`, `APPROVED`, `REJECTED` |
| `role` (chat) | `user`, `assistant` |
| `category` (chat) | `arbiter`, `soulguard` |
| `gender` | `Male`, `Female`, `Other` |
| `mood` | bilangan bulat 1–5 |

## 7.5 Keamanan Baris (RLS)

| Tabel | Policy yang diketahui |
|---|---|
| `arutha_quest_log` | SELECT/INSERT/UPDATE hanya untuk pemilik: `user_id IN (SELECT id FROM arutha_user WHERE supabase_id = auth.uid())` |
| `ai_cache` | SELECT untuk semua; INSERT hanya pengguna terautentikasi (tanpa policy UPDATE/DELETE) |
| `arutha_mood_journal` | Semua operasi (ALL) hanya untuk pemilik: `auth.uid() = user_id` |
| Tabel lain | Policy-nya tidak ada di folder migration (kemungkinan dibuat manual di dashboard Supabase) — **perlu diaudit** |

---

# 8. Sistem Inti (Mekanik Permainan)

## 8.1 Lima Dimensi

Arutha mengukur kehidupan lewat **5 dimensi**, masing-masing dipetakan ke atribut RPG klasik:

| Dimensi | Atribut RPG | Warna (tema gelap) | Makna |
|---|---|---|---|
| **JIWA** | Spirit | `#ff0080` (magenta) | Kekuatan batin, emosi, ketenangan, makna hidup |
| **RAGA** | Vitality | `#ff4d4d` (merah) | Kesehatan fisik, energi, olahraga, tidur |
| **HARTA** | Fortune | `#ffcc00` (kuning) | Keuangan, karier, kemandirian materi |
| **ILMU** | Wisdom | `#00ccff` (biru) | Pengetahuan, keterampilan, belajar |
| **KARMA** | Empathy | `#00ffaa` (hijau) | Hubungan sosial, empati, kebaikan |

Setiap dimensi punya warna yang berbeda di tiap tema visual (lihat §8.10).

## 8.2 Statistik & Batas Nilai

- Nilai awal tiap stat: **50** (default di store).
- Rentang nilai: **0–100** (grafik radar memakai domain 0–100).
- Stat berubah karena: hasil analisis onboarding (awal), penyelesaian misi (naik), decay (turun), hadiah admin, dan penyelesaian misi global (naik +2).
- **Peringkat dimensi** (dihitung dari rata-rata 5 stat) — fungsi `getDimensionRank`:

| Rata-rata | Peringkat |
|---|---|
| < 20 | NEOPHYTE |
| 20–39 | INITIATE |
| 40–59 | ADEPT |
| 60–79 | MASTER |
| 80–99 | ASCENDED |
| ≥ 100 | DIVINE |

- Tampilan Navbar menampilkan "INITIATE" bila peringkat terhitung "DISCIPLE".

## 8.3 XP & Level

- **XP** didapat dari: menyelesaikan misi, klaim streak (+100 XP), hadiah admin, misi global disetujui.
- **Ambang naik level = `level × 1000` XP.** Contoh: level 1 butuh 1.000 XP untuk naik ke level 2; level 2 butuh 2.000 XP; dst.
- Rumus XP akhir saat menyelesaikan misi (fungsi `addXp`):

```
XP akhir = bulatkan( XP dasar × bonusTalent × bonusStreak × bonusEvent )
```

  - **bonusTalent** = `1 + total xpBoost dari semua bakat yang dimiliki`.
  - **bonusStreak** = 3 (streak ≥ 30) / 2 (streak ≥ 14) / 1,5 (streak ≥ 7) / 1 (selainnya).
  - **bonusEvent** = pengali event musiman hari itu untuk dimensi terkait (lihat §8.8), default 1.
  - Ketiga bonus ini **saling dikalikan (stack)**, bukan dijumlahkan.

- Saat XP melewati ambang, level naik. Sisa XP "dibawa" ke level berikutnya (loop pengurangan `level × 1000`).
- **Milestone bakat** pada level: **1, 3, 5, 10, 15, 20, 25, 30** — di level-level ini pemain mendapat kesempatan memilih bakat.

## 8.4 Streak (Konsistensi)

- Streak = jumlah hari berturut-turut pemain aktif/menyelesaikan aktivitas.
- Disimpan di `arutha_user.streak` & `arutha_user.last_streak_date`.
- Di Dashboard ada tombol **"Klaim Streak"**; hanya bisa diklaim **sekali per hari** (dicek lewat `isTodayDate(lastStreakDate)`).
- Klaim streak memberi **+100 XP**.
- Streak memengaruhi **pengali XP** (lihat §8.3): ≥7 hari = 1,5×, ≥14 hari = 2×, ≥30 hari = 3×. DashboardHUD menampilkan badge "XP Aura" dengan label `1.5x/2x/3x`.

## 8.5 Talent (Bakat)

- Bakat adalah **kemampuan pasif** yang memberi bonus stat atau bonus XP bersyarat.
- Data bakat berasal dari `src/data/talents.json` (dibaca `src/lib/talents.ts`, tipe `Talent`).
- Setiap bakat punya: id, nama, deskripsi, **rarity**, dan efek (`statBoost` dan/atau `xpBoost`).
- **Rarity:** Common, Uncommon, Rare, Epic, Legendary (masing-masing punya warna & ikon berbeda; Legendary berkilau emas).
- **Cara memilih bakat:**
  - Saat onboarding, AI memberi **bakat awal** (`newTalents`) yang langsung ditampilkan di Character Reveal.
  - Saat naik level di **milestone**, pemain mendapat "choice": dipilih lewat **TalentModal**.
  - Setiap kali pemilihan, sistem menawarkan **3 bakat acak** (fungsi `getRandomTalents(3, forceRarePlus)`).
  - Setiap kelipatan 5 level (`level % 5 === 0`), penawaran **dijamin Rare+** (Rare 70% / Epic 25% / Legendary 5%).
  - Pemain hanya punya **3 slot bakat**; jika penuh, pemain harus memilih bakat lama yang akan diganti.
  - Pemain boleh **melewati (skip)** pilihan bakat.
- State terkait: `talents` (bakat aktif), `talentChoicesAvailable`, `totalChoicesGranted`, `pendingTalentPool` (3 kandidat yang menunggu dipilih).

## 8.6 Sistem Quest (Misi)

Misi dikelompokkan menjadi beberapa jenis. Dashboard menampilkannya lewat tab:

| Tab (tema) | Jenis | Rentang XP | Cara dapat | Catatan |
|---|---|---|---|---|
| **Rites** (Harian) | `DAILY` | 100–200 | Dibuat AI tiap hari dari stat terendah + mood | Bisa di-refresh 1×/hari |
| **Trials** (Mingguan) | `WEEKLY` | 500–1000 | Dipilih dari daftar tantangan mingguan ("Ambil Misi") | Progres bertahap (`steps`) |
| **Sagas** (Bulanan) | `MONTHLY` | 2500–5000 | Misi jangka panjang | — |
| **World** (Anomaly) | `GLOBAL` / `WORLD` | Hadiah admin (default 500) | Dibuat admin; semua pemain bisa kirim bukti | Maks. 3 pengiriman/hari; direview admin |
| **Recovery** | `RECOVERY` | — | Muncul otomatis setelah decay | Untuk memulihkan stat |

**Aturan umum misi:**
- Setiap misi punya: id, judul, deskripsi, dimensi (`stat_type`), XP, status selesai, dan (untuk mingguan) progres langkah.
- Untuk menyelesaikan misi, pemain mengirim **bukti** berupa **catatan teks** dan/atau **foto**.
- Bukti diverifikasi oleh AI (`verifyQuestCompletion`). Bukti asal-asalan (mis. "qwerty", "ok", "done") **ditolak**.
- Misi harian punya panel "Progres Ritual Harian"; menyelesaikan **semua** Rites memberi bonus **+300 XP**.
- Tombol **REFRESH HUB** untuk membuat ulang misi harian: hanya boleh **1× per hari** (`refreshCount >= 1` mematikan tombol) dan **tidak boleh** saat ada misi RECOVERY.
- Misi mingguan punya bagian "Available Weekly Challenges" dengan tombol **"Ambil Misi"** (memindahkan dari `available_weekly_quests` ke `active_weekly_quests`).
- **Misi Global:** pemain mengirim bukti → tersimpan sebagai submission `PENDING` → admin menyetujui (`APPROVED`) → pemain mendapat XP & stat +2 pada dimensi terkait. Menyetujui satu submission **tidak menutup** misi global, agar pemain lain tetap bisa mengerjakannya. Batas **3 submission global per hari per pemain**.

## 8.7 Decay & Fatigue (Ketidakaktifan)

- Jika pemain **tidak aktif lebih dari 3 hari**, terjadi **decay**: statistik diturunkan otomatis (penalti).
- Penalti dicatat di `decayResult` (store) dan `fatigue_days` (tabel `arutha_user`).
- Setelah decay, muncul **Recovery Quest** (misi pemulihan) yang bisa diambil lewat `handleTakeRecovery` untuk memulihkan statistik.
- Logika decay di `src/lib/decaySystem.ts`.

## 8.8 Event Musiman (Seasonal Event / XP Multiplier)

- Ada **7 event mingguan**, satu untuk setiap hari (0 = Minggu … 6 = Sabtu). Data di `WEEKLY_EVENTS` (komponen `SeasonalEventBanner.tsx`):

| Hari | Event | Dimensi yang di-boost | Pengali |
|---|---|---|---|
| 0 (Minggu) | Festival Karma | KARMA | ×2 |
| 1 (Senin) | Hari Jiwa | JIWA | ×2 |
| 2 (Selasa) | Puncak Raga | RAGA | ×2 |
| 3 (Rabu) | Hari Ilmu | ILMU | ×2 |
| 4 (Kamis) | Festival Harta | HARTA | ×2 |
| 5 (Jumat) | Hari Keseimbangan | SEMUA (ALL) | ×1,5 |
| 6 (Sabtu) | Hari Refleksi | SEMUA (ALL) | ×1,5 |

- Fungsi `getActiveEvent()` memilih event berdasarkan hari kalender; `getEventXpMultiplier(dimension)` mengembalikan pengali bila event berlaku untuk dimensi tersebut (atau `ALL`), jika tidak mengembalikan 1.
- Pengali event **dipakai oleh `addXp`** (lihat §8.3) dan **dikalikan** dengan bonus talent & streak.
- Banner menampilkan emoji, "EVENT AKTIF", badge `{pengali}× XP`, nama, deskripsi, dan hitung mundur "Berakhir …".

## 8.9 Ganti Nama (Kuota & Cooldown)

- Pemain punya **kuota 3× ganti nama** (`name_change_count`).
- Setelah perubahan **ke-3**, fitur terkunci **3 hari** (`last_name_change`); setelah 3 hari, kuota **di-reset kembali ke 1**.
- Badge status menampilkan "X SISA PERUBAHAN" dengan animasi halus.
- Admin bisa **reset cooldown** (mengembalikan `last_name_change = null` dan `name_change_count = 0`).
- Logika di `handleUpdateName` (useAppCore).

## 8.10 Tema Visual

Tema disimpan di store (`theme`) dan di-persist ke `localStorage` (`arutha_theme`). Tema diterapkan dengan mengeset atribut `data-theme` pada `<html>`; CSS mengatur ulang variabel warna per tema.

| Tema | Nuansa |
|---|---|
| **VOID** (default) | Gelap pekat (hitam), teks putih |
| **DIVINE** | Terang (mode siang), teks gelap |
| **CYBER** | Gelap dengan aksen neon hijau (`#00ff41`) |
| **EMERALD** | Gelap kehijauan |

Setiap tema meng-override variabel: `--rpg-black, --rpg-card, --rpg-border, --rpg-primary, --rpg-text`, warna 5 dimensi (`--dim-*`), dan warna permukaan (`--surf-100/200/300`).

## 8.11 Surat (Mail) & Broadcast

- **Surat personal:** pesan untuk satu pengguna (`arutha_mail.user_id = <id user>`).
- **Broadcast:** pesan untuk **semua** pengguna (`arutha_mail.user_id = null`), dibuat admin.
- Navbar menampilkan **jumlah surat belum dibaca** (`unreadMailCount`) dan toast "📬 Kamu mendapat surat baru!" saat ada surat baru (dipolling tiap 15 detik).
- Waktu surat "terakhir dilihat" disimpan di `localStorage` (`arutha_mail_seen_${dbUserId}`).
- Halaman Mail menampilkan daftar surat dan menandainya sudah dibaca (`is_read`).

## 8.12 Mood Journal (Jurnal Suasana Hati)

- Pemain mencatat mood harian dengan **skala 1–5** + catatan (maks. 200 karakter):

| Nilai | Emoji | Label |
|---|---|---|
| 1 | 😔 | Berat |
| 2 | 😕 | Lesu |
| 3 | 😐 | Biasa |
| 4 | 😊 | Baik |
| 5 | 🤩 | Luar Biasa |

- Disimpan di tabel `arutha_mood_journal` (upsert unik per `user_id`+`date`); jika gagal, **fallback** ke `localStorage` (`arutha_mood_${userId}`, maks 30 entri).
- Menampilkan rata-rata 7 hari, sparkline, dan riwayat terbaru.
- **Mood berfungsi menyesuaikan misi harian** (gaya bahasa & kesulitan misi menyesuaikan mood) — secara teknis prompt `generateDailyQuests` menerima `moodContext`.
  > *Catatan implementasi saat ini:* pipa "mood → prompt AI" sudah tersedia di kode, tetapi pemanggil `generateDailyQuests` saat ini mengirim `undefined` untuk mood, sehingga sambungan ini **belum aktif penuh** dan perlu diperbaiki saat perombakan.

## 8.13 Tarot Harian

- Setiap hari pemain bisa **menarik 1 kartu tarot** dari dek **Major Arcana**.
- Kartu ditentukan **secara deterministik** dari `userId` + tanggal (`seed % jumlah kartu`), sehingga kartu hari itu tetap sama meski halaman dimuat ulang.
- Interpretasi kartu dibuat AI (`generateWithFallback`) dan **di-cache** di `localStorage` (`arutha_tarot_${userId}_${YYYY-MM-DD}`) dan di tabel `ai_cache`.
- Data kartu dari `src/lib/tarotData.ts` (tipe `MAJOR_ARCANA`).

## 8.14 Zodiak

- Saat pendaftaran, pemain memilih/mengisi tanggal lahir → zodiak dihitung otomatis (`getZodiacFromDate(day, month)`), termasuk penanganan khusus **Capricorn** yang menyeberang tahun (22 Des–19 Jan).
- Data zodiak dari `src/data/zodiacs.json`. Tiap zodiak punya: id, nama, elemen (`FIRE`/`EARTH`/`AIR`/`WATER`), ikon, rentang tanggal, deskripsi, **buff**, dan **rpgEffect** (efek dalam permainan).

## 8.15 Arketipe & Codex

- **Arketipe** (`src/data/archetypes.json`) — pengelompokan kepribadian/gaya pahlawan.
- **Codex** (`src/data/codex.json`) — ensiklopedia berisi pengetahuan dalam aplikasi.
- Halaman **Codex** menampilkan materi ini kepada pemain (detail di §17).

---

# 9. Mesin AI (Google Gemini)

## 9.1 Arsitektur AI

- Mesin AI ada di `src/lib/gemini.ts` memakai SDK resmi **`@google/genai`**.
- Kunci API dibaca dari `VITE_GEMINI_API_KEY` (dan di-`define` sebagai `process.env.GEMINI_API_KEY` di Vite).
- **Rantai fallback multi-model**: jika satu model gagal/penuh, sistem mencoba model berikutnya. Daftar model stabil (`MODELS_STABLE`) meliputi seri `gemini-3.5-flash`, `gemini-3.1-flash-lite-preview`, `gemini-3.1-flash-lite`, `gemini-3.1-pro-preview`; dokumentasi internal juga menyebut rantai lama (`gemini-2.5-flash` → `gemini-1.5-flash` → dst.).
- **Strategi retry:** setiap model dicoba hingga 2 kali (`retries = 2`) dengan **exponential backoff** (jeda dikali 2) untuk error 503/overloaded/high demand; untuk error **429 (kuota habis)** sistem **langsung pindah ke model berikutnya**. Saat memakai model cadangan, prompt ditambah `"(Beri respon singkat dan langsung)."`.

## 9.2 Cache AI (`ai_cache`)

- Semua respons AI (yang punya `cache_key`) disimpan ke tabel **`ai_cache`** agar hemat kuota & cepat.
- Alur: `getFromCache(cacheKey)` (SELECT `response, expires_at`; valid bila `expires_at > sekarang`) → jika tidak ada, panggil model → `saveToCache(cacheKey, model, prompt, response, ttlHours)` (upsert dengan `expires_at`).
- **TTL (masa berlaku) default 24 jam** (beberapa fitur memakai TTL berbeda).
- Fungsi pembungkus: `generateWithFallback(prompt, cacheKey, ttlHours)` → `generateWithFallbackAndCache(...)`.

## 9.3 Daftar Fungsi AI & Perannya

| Fungsi | Kegunaan | Keluaran penting |
|---|---|---|
| `generateOnboardingQuestions(userContext)` | Membuat 10 pertanyaan kalibrasi awal | Daftar pertanyaan |
| `generateSpecificQuestions(answers)` | Membuat 5 pertanyaan lanjutan yang lebih spesifik | Daftar pertanyaan |
| `analyzeCharacter(answers, userContext)` | Menganalisis jawaban → profil karakter | `personality_type`, `personality_title`, `personality_desc`, `character_summary`, `stats` (5 dimensi), `rationale`, `daily_oracle`, `starter_quest`, `newTalents` |
| `generateDailyQuests(stats, moodContext?, forceRefresh?)` | Membuat misi harian dari stat terendah (+mood) | Daftar misi harian |
| `verifyQuestCompletion(title, desc, note, photoBase64, mimeType)` | Memverifikasi bukti misi | Status lolos/tidak + feedback |
| `generateRecoveryQuests(...)` | Membuat misi pemulihan setelah decay | Daftar misi recovery |
| `chatWithArbiter(message, riwayat, stats, username)` | Chat dengan The Arbiter | Balasan teks |
| `chatWithSoulGuard(message, riwayat, ...)` | Chat konseling dengan Soul Guard | Balasan teks |
| `analyzeMentalState(...)` | Analisis kondisi mental | Kondisi dominan, tingkat risiko (`GREEN`/`YELLOW`/`RED`), rekomendasi |
| `generateWithFallback(prompt, cacheKey, ttlHours)` | Pemanggil AI umum dengan fallback & cache | Teks/JSON |

## 9.4 The Arbiter (Teman AI Berbasis Data)

- **The Arbiter** adalah karakter AI yang menemani pengguna, memahami **statistik pengguna** (dipetakan ke prompt), dan menjawab pertanyaan seputar perjalanan/keadaan karakter.
- Diakses lewat **widget chat mengambang** (`AIChatWidget`), tersedia di seluruh aplikasi.
- Riwayat chat disimpan di tabel `chat_logs` (kategori `arbiter`) + fallback `localStorage` (`arutha_chat_${userId}`). Sistem memuat 20 pesan terakhir dan mengirim 10 pesan terakhir sebagai konteks.
- Pesan balasan AI terakhir dianimasikan seperti mesin tik (efek *typewriter*).

## 9.5 Soul Guard (Konselor AI & Analisis Kesehatan Mental)

- **Soul Guard** adalah AI khusus kesehatan mental yang menjadi teman bercerita yang aman dan tidak menghakimi.
- **Tiga fase percakapan** (berdasarkan jumlah pesan):
  1. **Pesan 1–3 — Validasi:** memvalidasi dan menenangkan perasaan pengguna.
  2. **Pesan 4–8 — Eksplorasi:** menggali akar masalah dengan lembut.
  3. **Pesan 9+ — Penguatan:** memberi penguatan, saran praktis, dan langkah berikutnya.
- **Analisis kondisi mental** (`analyzeMentalState`) menghasilkan:
  - **Kondisi dominan** (mis. cemas, lelah, sedih),
  - **Tingkat risiko**: `GREEN` (aman), `YELLOW` (perlu perhatian), `RED` (butuh bantuan segera),
  - **Rekomendasi** tindakan.
- Riwayat chat Soul Guard disimpan di `chat_logs` (kategori `soulguard`).
- Halaman **Soul Guard** dibuka dari Navbar (detail di §19).

---

# 10. Alur Pengguna Menyeluruh (End-to-End)

Bagian ini menyatukan semua bagian sebelumnya menjadi **satu cerita utuh** tentang apa yang dialami pengguna, dari pertama kali membuka aplikasi sampai menjadi pahlawan yang aktif setiap hari.

## 10.1 Peta Perjalanan Pengguna Baru

| # | Langkah | Halaman | Apa yang terjadi | Data yang tersimpan |
|---|---|---|---|---|
| 1 | Membuka aplikasi | **Landing** | Melihat hero, penjelasan 5 dimensi, preview 3 pemain teratas. Belum login. | — |
| 2 | Menekan "MULAI PETUALANGAN" | **Register** | Mengisi username, email, password, tanggal lahir (3 dropdown), gender. | Data masuk ke **metadata Auth** (`signUp.options.data`). Email konfirmasi dikirim. |
| 3 | Verifikasi email & login | **Login** | Masuk dengan email/password atau Google. | Sesi Supabase dibuat. |
| 4 | (Jika login Google & data diri kosong) | **CompleteGoogleProfile** | Melengkapi username, gender, tanggal lahir. | **UPDATE `arutha_user`** (`username, usia, gender, birth_date, zodiac`). |
| 5 | Sesi terdeteksi → `initializeUserData` | — | Sistem mencari/membuat baris `arutha_user`. Jika `usia`/`gender`/`birth_date` kosong → diarahkan ke **COMPLETE_PROFILE**. Jika sudah lengkap tapi belum ada profil karakter → **ONBOARDING**. | Baris `arutha_user` (level 1, xp 0, streak 0). |
| 6 | Kalibrasi jiwa | **Onboarding** | AI membuat 10 pertanyaan; pengguna menjawab satu per satu; opsional menambah 5 pertanyaan spesifik. | Jawaban disimpan sementara di `localStorage` (`arutha_onboarding_*`). |
| 7 | Kirim jawaban → analisis AI | — | `handleOnboardingComplete` → `analyzeCharacter` (AI) → hasil disimpan. | **INSERT `character_profile`** + **UPDATE `arutha_user`** (quest harian, tanggal evolusi, kuota bakat). |
| 8 | Pengungkapan karakter | **Character Reveal** | Animasi sinematik bertahap: tipe kepribadian, radar 5 stat, ringkasan, bakat awal, quest pertama. | — |
| 9 | Masuk dunia | **Dashboard** | Pusat misi harian dimulai. | — |

## 10.2 Alur Pengguna Lama (Kembali Membuka Aplikasi)

1. Aplikasi dibuka → `supabase.auth.getSession()` mencari sesi tersimpan.
2. Jika ada sesi → `initializeUserData(session)` dijalankan:
   - Membaca `arutha_user`, memuat level/XP/streak/bakat/achievements.
   - **Reset kuota refresh harian** bila hari sudah berganti (`isNewDay`).
   - **Catch-up milestone bakat**: bila jumlah pilihan bakat yang seharusnya didapat (berdasarkan level) lebih banyak dari yang sudah diberikan, sistem menambahkan selisihnya.
   - **Cek decay**: `checkAndApplyDecay` menghitung selisih hari sejak `last_active_date` dan menerapkan penalti bila > 3 hari.
   - Memuat profil karakter, quest harian (regenerasi bila hari baru), riwayat statistik, dan quest global.
   - **Reset weekly quest** bila pekan berganti (`isNewWeek`, Senin) atau pool weekly kosong.
3. Halaman terakhir dipulihkan dari `sessionStorage` (`arutha_page`) — hanya untuk halaman yang diizinkan (`DASHBOARD, SETTINGS, PROFILE, ADMIN, LEADERBOARD, CODEX, MAIL, SOUL_GUARD`). Jika tidak, kembali ke `LANDING`.
4. Splash screen sinematik ditampilkan sekali per sesi (`arutha_splash_shown`).

## 10.3 Alur Harian Inti (Loop Permainan)

Ini adalah "loop" yang diharapkan dijalankan pengguna setiap hari:

1. **Lihat Oracle harian** (kutipan wawasan) + **banner event** hari itu.
2. **Klaim streak** (sekali per hari, +100 XP).
3. **Catat mood** di Mood Journal (skala 1–5).
4. **Tarik kartu tarot** harian (1 kartu, interpretasi AI).
5. **Kerjakan misi harian (Rites)** → kirim bukti (catatan + foto opsional) → **diverifikasi AI**:
   - Jika lolos → dapat XP (dikalikan bonus talent/streak/event) + stat naik (+2 dasar × pengali stat, maks 100).
   - Jika semua Rites selesai → bonus **+300 XP**.
6. **(Opsional) Refresh Hub** misi harian (1× per hari, jika tidak ada Recovery Quest).
7. **Ambil misi mingguan (Trials)** dari daftar, lapor progres harian (misi progresif).
8. **Kerjakan misi dunia (World/Anomaly)** → kirim bukti → menunggu review admin → jika disetujui dapat XP + stat.
9. Jika naik level pada **milestone** → pilih **bakat** baru.
10. Lihat progres di **Profil** (Character Sheet) dan posisi di **Leaderboard**.
11. Bila lewat > 3 hari tidak aktif → **decay** (−5 semua stat) + muncul **Recovery Quest**.

## 10.4 Alur Admin (Pemilik)

Admin (email `aruthtale@gmail.com`) masuk lewat halaman **Admin Sanctum** dan dapat:
- Melihat & mencari pemain, melihat profil karakter mereka.
- Memberi hadiah XP, menaikkan/menurunkan level, mereset cooldown ganti nama, mereset level.
- Mengirim surat personal ke satu pemain, atau **broadcast** ke semua pemain.
- Membuat/mengubah/menghapus **misi global**.
- Meninjau (approve/reject) bukti misi global; approve otomatis memberi XP + stat.
- Menghapus akun pemain (cascade).

## 10.5 Ringkasan "Siapa Menulis ke Mana"

| Aksi pengguna | Ditulis ke |
|---|---|
| Menyelesaikan misi | `arutha_quest_log`, `arutha_user` (xp/level/stat via `character_profile`), `stat_history` |
| Klaim streak | `arutha_user` (streak, last_streak_date) + XP |
| Ganti nama | `arutha_user` (username, name_change_count, last_name_change) |
| Pilih bakat | `arutha_user` (talents, talent_choices_available, pending_talent_pool) |
| Catat mood | `arutha_mood_journal` (fallback `localStorage`) |
| Chat Arbiter/Soul Guard | `chat_logs` (fallback `localStorage`) |
| Analisis mental | `dimension_reflections` |
| Kirim bukti misi global | `arutha_global_quest_submissions` (status PENDING) |
| Admin approve misi global | `arutha_global_quest_submissions` + `arutha_user` + `character_profile` |
| Admin broadcast/surat | `arutha_mail` |
| Membaca surat | `arutha_mail` (is_read = true) |
| Hapus akun (Settings) | Hapus `chat_logs`, `stat_history`, `character_profile`, `arutha_mail`, `arutha_user` + `auth.signOut` |

---

# 11. Halaman & Fitur — Pengenalan (Landing, Login, Register, Lupa Password)

## 11.1 Landing Page — `src/pages/Landing.tsx`

**Tujuan:** beranda publik yang memperkenalkan Arutha dan mendorong pengunjung mendaftar. Ini satu-satunya halaman yang bisa dilihat tanpa login (selain Login/Register).

**Props:** `session` (sesi Supabase atau null), `hasProfile` (apakah sudah punya profil), `setPage` (fungsi pindah halaman).

**State & ref lokal:**
- `leaderboardRef` — penanda untuk menggulir ke bagian leaderboard.
- `isMounted` — menunda render RadarChart 500 ms (mencegah grafik gagal gambar).
- `activeObject` — indeks objek animasi "scanner" (0–2).

**Efek:**
- `setInterval` 3000 ms mengganti `activeObject` (animasi objek bergilir).
- `setTimeout` 500 ms menandai `isMounted = true`.

**Handler:**
- `scrollToLeaderboard()` — menggulir halus ke bagian leaderboard.
- `handleCtaClick()` — bila belum login → `REGISTER`; bila sudah login & punya profil → `DASHBOARD`; bila login tanpa profil → `ONBOARDING`.

**Bagian-bagian halaman:**
1. **Hero** — "The Soul Orb" (orb berputar dengan glow), logo `Arutha.png`, judul besar "Arutha", subjudul "Your Life, Legendary.", kutipan *"The only game truly worth playing is your own life."*, tombol CTA utama (label dinamis: "KE DASHBOARD" / "MULAI PETUALANGAN") dan tombol sekunder "Global Ranking", serta petunjuk gulir.
2. **Bagian Info Asimetris** ("Melihat Yang Tak Terlihat") — daftar 5 dimensi (Jiwa→Mental Clarity, Raga→Physical Power, Harta→Financial Logic, Ilmu→Knowledge, Karma→Social Impact) + **RadarChart** contoh dengan data statis.
3. **Bagian Fitur** ("Senjata Untuk Pemenang Hidup") — dua kartu AI ("The Arbiter", "Soul Guard") + bento grid (Daily Quest AI, Mind Check, Anti-P2W, "The Arbiter's Proof" dengan animasi scanner).
4. **Preview Leaderboard** ("The Pantheon") — menampilkan komponen `Leaderboard` dalam mode `isPreview` (3 teratas).
5. **CTA Penutup** — "Tulis Ulang Takdirmu." + tombol "MULAILAH SEKARANG".
6. **Footer** — "© 2026 Aruthtale Studios".

**Kondisi tampilan:** tidak ada loading/empty/error; RadarChart ditunda sampai `isMounted`; label CTA berubah sesuai `session`/`hasProfile`.

## 11.2 Login — `src/pages/Login.tsx`

Halaman pembungkus (wrapper) yang hanya menyiapkan tampilan latar + tombol "Back to Home" (`onBack`), lalu merender komponen inti `<Auth initialIsRegister={false} />`. Jadi seluruh logika login ada di `Auth.tsx` (§11.4).

## 11.3 Register — `src/pages/Register.tsx`

Sama seperti Login, tetapi merender `<Auth initialIsRegister={true} />`.

## 11.4 Komponen Inti Autentikasi — `src/components/Auth.tsx`

**Tujuan:** satu form untuk **masuk** dan **daftar**, dengan dukungan email/password dan Google OAuth, sekaligus mengumpulkan data karakter RPG (username, tanggal lahir, gender, zodiak).

**State lokal:** `loading`, `isRegister` (mode daftar/masuk), `formData` = `{ email, password, username, day, month, year, gender: 'Other' }`.

**Field yang diisi pengguna:**
- `username` (hanya saat daftar).
- `email` (selalu).
- `password` (selalu).
- Saat daftar: **Tanggal Lahir** lewat 3 dropdown (hari 1–31, bulan Jan–Des, tahun 100 tahun terakhir).
- **Gender**: Male / Female / Other (default Other).

**Logika daftar (`handleSubmit` mode register):**
1. Validasi tanggal lahir lengkap; jika tidak → peringatan.
2. Susun `birthDateStr` (`YYYY-MM-DD`).
3. Hitung **usia** aktual (menyesuaikan apakah ulang tahun sudah lewat).
4. Hitung **zodiak** dari hari & bulan (`getZodiacFromDate`).
5. Panggil `supabase.auth.signUp({ email, password, options: { data: { username, usia, gender, birth_date, zodiac } } })`.
6. Sukses → peringatan "Check your email for confirmation!".

**Logika masuk:** `supabase.auth.signInWithPassword({ email, password })`. Error → peringatan.

**Logika Google (`handleGoogleLogin`):** `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: <native ? 'com.aruthtale.arutha://login-callback' : window.location.origin> } })`.

**Perilaku UI:** judul dinamis "Join Guild"/"Welcome Back"; tombol submit berubah label ("CREATE CHARACTER"/"ENTER WORLD"/"PROCESSING..."); ada pemisah "OR" + tombol "CONTINUE WITH GOOGLE"; tombol bawah untuk berpindah mode masuk/daftar.

> **Catatan penting:** data diri dari pendaftaran email disimpan di **metadata Auth**, sedangkan untuk Google disimpan langsung ke tabel `arutha_user` (lewat `CompleteGoogleProfile`). Perlu didefinisikan **satu sumber kebenaran** saat perombakan.

## 11.5 Reset Password — `src/pages/ResetPassword.tsx`

**Tujuan:** mengganti password setelah pengguna mengeklik tautan pemulihan dari email.

**State:** `password`, `loading`, `message` (pesan sukses/gagal).

**Field:** hanya **Password Baru**.

**Logika:** `supabase.auth.updateUser({ password })`; sukses → pesan sukses lalu kembali ke beranda setelah 3 detik; gagal → pesan error.

> **Catatan penting:** **tidak ada** halaman "Lupa Password" yang meminta email untuk mengirim tautan. Halaman ini hanya bekerja bila sesi pemulihan sudah aktif (pengguna sudah mengeklik tautan email). Ini celah yang perlu diperhatikan saat perombakan.

## 11.6 Complete Google Profile — `src/pages/CompleteGoogleProfile.tsx`

**Tujuan:** melengkapi data diri bagi pengguna yang mendaftar/masuk lewat Google (yang tidak mengisi tanggal lahir & gender).

**Props:** `userId`, `initialUsername`, `onComplete(data)`.

**Field:** username, gender (label Indonesia: Laki-laki/Perempuan/Lainnya), tanggal lahir (dropdown).

**Logika:** validasi terisi → hitung `birthDateStr`, usia, zodiak → **UPDATE `arutha_user`** (`username, usia, gender, birth_date, zodiac`) → `onComplete(...)`.

---

# 12. Halaman & Fitur — Onboarding & Character Reveal

## 12.1 Onboarding — `src/pages/Onboarding.tsx` ("Kalibrasi Jiwa / Soul Initialization")

**Tujuan:** mengumpulkan jawaban pengguna untuk dianalisis AI menjadi profil RPG. Halaman ini **hanya mengumpulkan jawaban**; analisis AI dilakukan di induk (`handleOnboardingComplete`).

**Props:** `onComplete(answers)`, `userContext?` (usia/gender/username/zodiak), `questions?` (selalu dikirim `[]` dari App).

**Konstanta:** `FALLBACK_QUESTIONS` — 10 pertanyaan cadangan statis bila AI gagal.

**State lokal:** `step` (posisi pertanyaan; `-1` = layar intro), `questions`, `isLoadingQuestions`, `currentAnswer`, `answers`, `isAnalyzing`, `showDecision`, `isGeneratingSpecific`, `analyzeError`, `inputRef`.

**Efek:**
- Auto-fokus textarea tiap pertanyaan berganti.
- **Persistensi** jawaban/step/pertanyaan ke `localStorage` (`arutha_onboarding_answers`, `arutha_onboarding_step`, `arutha_onboarding_questions`) — agar tidak hilang bila halaman tertutup di tengah jalan.

**Handler utama:**
- `handleStart()` — memanggil AI `generateOnboardingQuestions(userContext)` untuk membuat 10 pertanyaan; jika gagal, pakai `FALLBACK_QUESTIONS`; lalu mulai dari pertanyaan pertama.
- `handleSubmit()` — menyimpan jawaban; lanjut ke pertanyaan berikutnya; jika pertanyaan terakhir: tampilkan **layar keputusan** (tawaran menambah 5 pertanyaan spesifik), atau langsung menyelesaikan dan memanggil `onComplete(answers)`.
- `handleContinue()` — "LANJUT (LEBIH SPESIFIK)": AI `generateSpecificQuestions(answers)` menambah 5 pertanyaan lanjutan.
- `handleFinish()` — "SUDAHI SAJA": langsung selesaikan.
- `handleKeyDown()` — Enter (tanpa Shift) mengirim jawaban.

**Empat layar:**
1. **Intro** (`step === -1`) — penjelasan 5 dimensi + tombol "START CALIBRATION".
2. **Decision** (`showDecision`) — "Kalibrasi Dasar Selesai": tombol lanjut spesifik atau sudahi.
3. **Analyzing** — layar "Analyzing Soul Pattern..." (**praktis tidak tercapai** dari alur normal; lihat catatan).
4. **Question** (default) — bar progres, counter `{step+1} / {total}`, 2 jawaban terakhir sebagai riwayat, kartu pertanyaan, textarea + tombol kirim.

**Alur data:** ke AI (`generateOnboardingQuestions`, `generateSpecificQuestions`, tanpa cache); ke induk (`onComplete` → `handleOnboardingComplete`); ke `localStorage` (dibersihkan saat selesai).

> **Catatan (utang teknis):** state `isAnalyzing` dan `analyzeError` **praktis dead code** — tidak pernah diaktifkan pada alur normal. Layar "Analyzing" dan blok error tidak benar-benar muncul.

## 12.2 Character Reveal — `src/pages/CharacterReveal.tsx`

**Tujuan:** layar "pengungkapan identitas" sinematik setelah analisis AI. Muncul **satu kali** setelah onboarding.

**Props:** `analysis` (hasil `analyzeCharacter`), `onContinue()`.

**State lokal:** `isMounted`, `phase` (0, 1, 2).

**Efek:** saat mount → `setPhase(1)` setelah 2,5 detik, `setPhase(2)` setelah 5 detik (reveal bertahap otomatis).

**Isi per fase:**
- **Fase 0** — "Identity Detected": `personality_type` (mis. INFJ), `personality_title`, `personality_desc`.
- **Fase 1** — "Distribusi Stat Awal": RadarChart 5 stat + grid nilai per dimensi.
- **Fase 2** — Ringkasan karakter (`character_summary`), "Logika Arbiter" (`rationale`), "Bakat Terbuka" (`newTalents` → dicocokkan ke `TALENTS`), "Quest Pertamamu" (`starter_quest`), dan tombol **BEGIN JOURNEY** → `onContinue` (masuk Dashboard).

**Alur data:** murni dari props `analysis` (tidak ada panggilan AI/Supabase di dalam komponen ini).

## 12.3 Peran AI pada Tahap Ini

| Fungsi AI | Kapan dipanggil | Hasil |
|---|---|---|
| `generateOnboardingQuestions(userContext)` | Saat menekan "START CALIBRATION" | 10 pertanyaan kalibrasi |
| `generateSpecificQuestions(answers)` | Saat memilih "lanjut spesifik" | 5 pertanyaan lanjutan |
| `analyzeCharacter(answers, userContext)` | Saat jawaban dikirim (`handleOnboardingComplete`) | Tipe kepribadian, gelar, deskripsi, ringkasan, 5 stat (maks 50), `rationale`, `starter_quest` |

---

# 13. Halaman & Fitur — Dashboard (Pusat Misi)

## 13.1 Tujuan

Halaman beranda utama setelah onboarding. Bertema "Mission Hub": menampilkan kutipan **Oracle** harian, hitung mundur menuju "evolusi" berikutnya, HUD (level/XP/streak), banner **event musiman**, daftar misi ber-tab (Rites/Trials/Sagas/World), radar statistik, widget **tarot harian**, dan **mood journal**. Halaman ini **tidak menerima props** (`export default function Dashboard()`); semua data dari store global & hook.

## 13.2 Data & Hook

- Dari `useAppCore()`: `refreshQuests, handleClaimStreak, completeQuest, handleClaimWeeklyQuest, handleClaimGlobalQuest`.
- Dari `useStore()`: `level, xp, streak, lastStreakDate, stats, quests, characterAnalysis, dbUserId, name, lastEvolutionDate, isRefreshing, refreshCount, globalQuests, activeWeeklyQuests, availableWeeklyQuests, theme, session`.

## 13.3 State Lokal

| Variabel | Tipe | Fungsi |
|---|---|---|
| `questFilter` | `'DAILY'\|'WEEKLY'\|'MONTHLY'\|'WORLD'` | Tab misi aktif (default DAILY) |
| `activeQuestInput` | `string \| null` | ID misi yang sedang dibuka di modal bukti |
| `userNote` | `string` | Catatan bukti |
| `photoData` | `{base64, mimeType} \| null` | Foto bukti (base64) |
| `photoPreview` | `string \| null` | Pratinjau foto (data-URL) |
| `isVerifying` | `boolean` | Status verifikasi berjalan |
| `verificationFeedback` | `{success, text} \| null` | **Dead code** — dideklarasikan tapi tidak pernah dipakai |

## 13.4 Nilai Turunan

- `isLight` — mode terang bila tema DIVINE.
- `filteredQuests` — misi sesuai tab aktif.
- `chartData` — data radar dari 5 stat.
- `dominantColor` — warna stat tertinggi (untuk aksen).
- `avgStats` — rata-rata seluruh stat.
- `daysLeft` — sisa hari menuju "evolusi" berikutnya (`30 - selisih hari` sejak `lastEvolutionDate`).
- Helper: `getRankGlow(avg)`, `isTodayDate(dateString)`, `getStatColorClass(statName)`.

## 13.5 Struktur & Fitur Interaktif

1. **HUD (`DashboardHUD`)** — badge "Pusat Misi", bar XP (`xp / level×1000`), tombol **Klaim Streak** (nonaktif bila sudah diklaim hari ini).
2. **Oracle of Arutha** — kutipan harian `characterAnalysis.daily_oracle.quote` + hitung mundur `daysLeft`.
3. **Banner Event Musiman (`SeasonalEventBanner`)** — event hari itu + pengali XP + hitung mundur.
4. **Mission Hub** — header + tombol **REFRESH HUB** (nonaktif bila sedang refresh, sudah 1× hari ini, atau ada Recovery Quest).
5. **Tab misi** — 4 tab: Rites (Harian), Trials (Mingguan), Sagas (Bulanan), World (Anomaly).
6. **Area daftar misi** (bergantung tab):
   - **World**: kartu misi global; kosong → "Dunia Sedang Tenang".
   - **Weekly**: misi aktif + blok "Available Weekly Challenges" dengan tombol **"Ambil Misi"**.
   - **Daily/Monthly**: panel "Progres Ritual Harian" (bar + "bonus +300 XP bila semua selesai") + daftar misi; kosong → "Semua Misi Selesai".
7. **Aside kanan** — Radar statistik (`StatRadar`), bar per dimensi, `DailyTarotWidget` (bila data siap), `MoodJournal` (bila sesi ada).

## 13.6 Modal Verifikasi Bukti (inline)

Dipicu `activeQuestInput`. Isi: judul "Bukti Keberanian", textarea catatan, unggah foto (opsional, dibaca via `FileReader` → base64), tombol Batal, dan tombol **"Selesaikan Misi"**.
- Validasi: minimal ada catatan **atau** foto (jika kosong → peringatan).
- Memanggil `completeQuest(id, note, photoBase64, photoMimeType)`; bila sukses → modal tertutup.

> **Catatan:** ada komponen `VerificationModal.tsx` yang dibuat untuk fungsi ini, tetapi **tidak dipakai** — UI verifikasi yang aktif adalah modal inline di dalam `Dashboard.tsx`. Komponen tersebut "orphan".

## 13.7 Alur Data Keluar (via `useAppCore`)

- `completeQuest` → menentukan jenis misi: **Global** → kirim ke `arutha_global_quest_submissions` (PENDING); **Weekly** → update `active_weekly_quests` + `arutha_quest_log`; **Daily** → verifikasi AI → update `arutha_quest_log` + `addXp`.
- `refreshQuests` → buat ulang misi harian + update `arutha_user`.
- `handleClaimStreak` → update `arutha_user` + `addXp(100)`.
- `handleClaimWeeklyQuest` → pindahkan misi dari tersedia ke aktif + catat log.

## 13.8 Komponen Anak

`DashboardHUD`, `QuestCard`, `StatRadar`, `DailyTarotWidget`, `MoodJournal`, `SeasonalEventBanner` (semua dari `../components/dashboard/*`). Rinciannya di §21.

## 13.9 Kondisi Tampilan

- Tidak ada state loading eksplisit; indikator muncul lewat `isRefreshing` (ikon berputar) dan `is_verifying` pada kartu misi.
- Empty state: "Dunia Sedang Tenang", "Semua Misi Selesai".
- Error: peringatan sederhana saat modal tanpa bukti; feedback AI/penolakan lewat sistem toast global.

## 13.10 Catatan (utang teknis)

- `verificationFeedback` tidak dipakai (dead code).
- `handleClaimGlobalQuest` di-import tetapi tidak dipanggil langsung dari JSX (aksi World memakai `completeQuest`).

---

# 14. Halaman & Fitur — Profil (Character Sheet)

**Berkas:** `src/pages/Profile.tsx` (884 baris) — halaman **paling kompleks**, pusat identitas pemain.

## 14.1 Tujuan

Menampilkan "Character Sheet" lengkap: avatar pahlawan, level/XP, gelar kepribadian, 5 atribut RPG, narasi AI ("Chronicle of Identity"), koleksi bakat, grafik evolusi statistik, daftar pencapaian ("Hall of Fame"), dan arsip refleksi ("Memory Archive"). Halaman ini juga pusat fitur **berbagi kartu pahlawan (hero card)** ke media sosial.

## 14.2 Props

`userId, name, level, xp, stats, analysis, onBack, talents, achievements, statHistory?, zodiac?, usia?` (prop `achievements` di-rename lokal menjadi `unlockedAchievements`).

## 14.3 State Lokal (14 state)

| Variabel | Fungsi |
|---|---|
| `isMounted` | Menunda render grafik 800 ms agar container punya ukuran |
| `reflections` | 5 refleksi terakhir dari tabel `dimension_reflections` |
| `isLoadingReflections` | Status memuat refleksi |
| `isSharing` | Proses membuat/mengunggah kartu pahlawan |
| `pregeneratedFile` | Hasil pra-generate kartu pahlawan (File PNG) |
| `showShareModal` | Kontrol tampilnya modal berbagi |
| `shareLink` | URL gambar hasil unggah |
| `copied` / `copiedImage` | Umpan balik tombol "Salin" (link portal / link gambar) |
| `localBlobUrl` | URL lokal cadangan (offline/download) |
| `uploadError` | Penanda semua penyedia unggah gagal |
| `shareMessage` | Teks pesan berbagi default |
| `generatedBlob` | Blob gambar untuk berbagi native |
| `fallbackNotice` | Banner notifikasi di dalam modal (info/warning/success) |

## 14.4 Fungsi / Handler

- **Efek #1** — menandai `isMounted` setelah 800 ms (untuk grafik).
- **Efek #2** — **pra-generate** kartu pahlawan (`generateHeroCard`) → `pregeneratedFile`.
- **`handleShareClick()`** — alur berlapis membuat gambar lalu mengunggahnya ke **tiga penyedia berantai**:
  1. **tmpfiles.org** (`/api/v1/upload`) → diubah ke tautan langsung.
  2. **0x0.st** (cadangan).
  3. **Supabase Storage** bucket `shares` (`upload` + `getPublicUrl`).
  Jika semua gagal → pakai URL lokal (`localBlobUrl`) + tandai `uploadError`. Lalu menyiapkan pesan berbagi dan membuka modal.
- **`handleNativeShare(target)`** — berbagi gambar via `navigator.share` (bila didukung) atau menyalin pesan + membuka Instagram/WhatsApp.
- **Efek #3** — membaca 5 refleksi terakhir dari `dimension_reflections` (filter `user_id`, urut terbaru, limit 5).

## 14.5 Data Statis/Turunan

- `zodiacInfo` — info zodiak dari `ZODIACS` (cocok dengan `zodiac`).
- `achievementsData` — 3 pencapaian: "Langkah Pertama" (`LANGKAH_PERTAMA`), "Integritas Tinggi" (`INTEGRITAS_TINGGI`), "Pelajar Tekun" (`PELAJAR_TEKUN`).
- `RPG_ATTRIBUTES` — 5 atribut: JIWA (Spirit), RAGA (Vitality), HARTA (Fortune), ILMU (Wisdom), KARMA (Empathy).

## 14.6 Alur Data

- **Baca Supabase:** `dimension_reflections` (limit 5); **Storage:** bucket `shares`.
- **Unggah eksternal:** tmpfiles.org, 0x0.st.
- **AI:** tidak ada panggilan langsung; data AI dikonsumsi via prop `analysis`.
- **Store/Toast:** tidak dipakai (umpan balik lewat banner `fallbackNotice`).

## 14.7 Fitur Interaktif

1. **Header** — tombol kembali + tombol berbagi.
2. **Hero Profile Card** — avatar (2 huruf awal nama), badge level, glow adaptif (warna stat tertinggi), badge zodiak, badge gelar kelas (dihitung dari stat tertinggi: SOUL ASCENDANT / VITALITY PARAGON / FORTUNE TYCOON / WISDOM SAGE / DESTINY WEAVER), usia + tipe kepribadian, gelar kepribadian, dan bar XP (`xp / level×1000`).
3. **CORE ATTRIBUTES** — grid 5 atribut dengan nilai %, peringkat (`getDimensionRank`), dan bar progres.
4. **Chronicle of Identity (AI)** — narasi `analysis.character_summary`.
5. **TALENT COLLECTION** — daftar bakat dari `TALENTS` (warna & ikon per rarity).
6. **STATISTIC EVOLUTION (Last 30 Days)** — grafik 5 garis (jiwa/raga/harta/ilmu/karma) dari `statHistory`.
7. **Hall of Fame** — 3 pencapaian; yang terkunci tampil "???".
8. **Memory Archive** — daftar refleksi (maks 5).
9. **Modal Berbagi (RPG Share)** — pratinjau kartu, **Link Portal** & **Link Gambar** (dengan tombol Salin), serta **4 tombol**: WA Chat, WA Story, IG Story, IG Chat/DM; plus "Bagikan Sistem" (native share) dan "Simpan Gambar" (unduh).

## 14.8 Kondisi Tampilan

- Grafik hanya tampil bila `isMounted` **dan** ada `statHistory`; jika tidak → "No Historical Data Found".
- Bakat kosong → "No talents awakened yet".
- Pencapaian terkunci → judul "???", gaya pudar.
- Refleksi kosong → "No memories found".
- Tombol berbagi nonaktif + ikon berputar saat `isSharing`.

---

# 15. Halaman & Fitur — Pengaturan (Settings)

**Berkas:** `src/pages/Settings.tsx` (442 baris).

## 15.1 Tujuan

Mengelola akun (ganti nama tampilan, lihat email), preferensi sistem (integrasi Android: push, suara, sinkronisasi latar), memilih **tema visual** (VOID/DIVINE/CYBER/EMERALD), logout, hapus akun (zona bahaya), dan lembar info mobile.

## 15.2 Props

`userId, initialName, email, nameChangeCount, lastNameChange, onUpdateName, onLogout, onBack, setPage`.

## 15.3 State Lokal

`theme` (dari store), `name`, `isUpdatingName`, `message` (banner sukses/error), `showDeleteModal`, `deleteConfirmText`, `isDeleting`, `showInfoModal`.

## 15.4 Fungsi / Handler

- **Efek** — menyinkronkan `name` bila prop `initialName` berubah.
- **`getCooldown()`** — menghitung cooldown ganti nama (3 perubahan, 3 hari). **Sudah ditulis tetapi TIDAK DIPAKAI.**
- **`handleUpdateProfile()`** — bila nama berbeda dari awal → panggil `onUpdateName(name)`; tampilkan pesan sukses/gagal.
- **`handleDeleteAccount()`** — verifikasi teks konfirmasi = email, lalu hapus berurutan: `chat_logs`, `stat_history`, `character_profile`, `arutha_mail`, `arutha_user` (filter `supabase_id`), lalu `auth.signOut()`.
- **`ToggleItem`** (komponen lokal) — sakelar on/off untuk 3 preferensi.

## 15.5 Alur Data

- **Store:** `theme`, `setTheme`.
- **Supabase (hapus akun):** 4 tabel + `arutha_user`; **Auth:** `getUser`, `signOut`.
- **`onUpdateName`** — logika kuota/cooldown ada di induk (`handleUpdateName`), bukan di halaman ini.

## 15.6 Fitur Interaktif

1. **Header** — tombol kembali + judul "Settings".
2. **Account Profile** — input Display Name + tombol SAVE; Email (read-only). Badge status: **selalu "UNLIMITED CHANGES"**.
3. **Preferences & System** — kartu info "Android Native Integration" + 3 sakelar: Push Notifications (aktif), Adaptive Soundscapes (aktif), Background Sync (mati).
4. **Gaya Visual (Semesta)** — 4 pilihan tema:
   - **VOID** "Void Dark" (RPG Klasik)
   - **DIVINE** "Divine Light" (Kesan Suci)
   - **CYBER** "Cyber Neon" (Futuristik)
   - **EMERALD** "Emerald Forest" (Mistik Alam)
   Klik → `setTheme(...)`.
5. **Danger Zone** — Logout; Hapus Akun (buka modal konfirmasi).
6. **Modal Hapus** — instruksi mengetik email untuk konfirmasi; tombol BATAL / HAPUS PERMANEN.
7. **Bottom Sheet Info (mobile)** — info aplikasi dipindah ke Codex; tombol "BUKA CODEX" → `setPage('CODEX')`.

## 15.7 Kondisi Tampilan & Catatan Penting

- Banner pesan hanya tampil saat ada `message`.
- **Bug/logika belum aktif (penting untuk perombakan):** `cooldownDays = 0` dan `isLocked = false` **hardcoded**, sehingga meskipun `getCooldown()` sudah ada, UI **selalu** menampilkan "UNLIMITED CHANGES" dan nama tidak pernah terkunci. Kuota 3× + cooldown 3 hari **tidak berjalan di UI Settings** (walau logika `handleUpdateName` di induk menghitungnya).
- Error hapus akun memakai `alert()`.

---

# 16. Halaman & Fitur — Papan Peringkat (Leaderboard)

**Berkas:** `src/pages/Leaderboard.tsx` (295 baris).

## 16.1 Tujuan

Menampilkan peringkat pemain berdasarkan **Overall** (level + XP) atau salah satu dari 5 dimensi. Mendukung mode penuh dan mode **preview** (3 teratas, untuk Landing).

## 16.2 Props

`currentUserId?, onBack?, isPreview = false, onJoin?`.

## 16.3 State Lokal

`entries` (daftar terformat & tersort), `loading`, `category` (`OVERALL` default).

## 16.4 Fungsi / Handler

- **Efek** — memuat ulang papan setiap `category` berubah.
- **`fetchLeaderboard()`**:
  1. Query `arutha_user` dengan embed `character_profile(jiwa, raga, harta, ilmu, karma, id, created_at)`.
  2. Urut `level` (OVERALL, lalu `xp`) atau `id` (dimensi), lalu **re-sort di klien** untuk kategori dimensi.
  3. Limit `3` (preview) atau `50`; setelah diproses diambil `3` atau `20`.
  4. Hanya menyertakan pemain yang punya profil karakter.
- **`getRankIcon(index)`** — mahkota (peringkat 1), medali (2 & 3), atau nomor.

## 16.5 Alur Data

Baca `arutha_user` + embed `character_profile`. Tidak memakai AI/store/toast.

## 16.6 Fitur Interaktif & Tampilan

- **Header** (mode penuh) — tombol kembali, judul "Hall of Fame", subtitle "Pahlawan Terpilih Arutha".
- **Grid kategori** — 6 tombol filter: OVERALL, JIWA, RAGA, HARTA, ILMU, KARMA.
- **Daftar peringkat** — animasi masuk bertahap; **top 3 disorot** (mahkota emas, perak, perunggu); baris pemain sendiri diberi badge **"YOU"**; avatar atau ikon bintang; nama, level, XP; nilai dimensi (bila kategori bukan OVERALL).
- **Footer (mode penuh)** — kutipan motivasi.
- **Footer (preview)** — "Dan ratusan pahlawan lainnya..." + tombol "Lihat Seluruh Peringkat".
- **Loading** — spinner + "Membuka Gulungan Takdir...". **Empty/error** — tidak ada tampilan khusus (hanya log).

---

# 17. Halaman & Fitur — Codex (Ensiklopedia)

**Berkas:** `src/pages/Codex.tsx` (34.141 byte).

## 17.1 Tujuan

"ARUTHA CODEX — The Divine Encyclopedia": ensiklopedia dalam aplikasi yang menjelaskan seluruh sistem permainan dalam satu halaman berpindah kategori. **Read-only** (tidak menulis ke Supabase); murni konten statis dari berkas JSON + konfigurasi lib.

## 17.2 Props

`onBack` — tombol "KEMBALI".

## 17.3 State Lokal

`activeCategory` (kategori aktif, default `PANDUAN`), `isDropdownOpen` (kontrol dropdown kategori). Tidak ada `useEffect`/fetch/store.

## 17.4 Sumber Data

| Data | Sumber |
|---|---|
| `DIMENSIONS` | `src/data/codex.json` → `dimensions` |
| `RULES` | `codex.json` → `rules` (7 hukum) |
| `MYSTIC_ITEMS` | `codex.json` → `mysticItems` (3 item) |
| `ACHIEVEMENTS` | `codex.json` → `achievements` (4) |
| `ARCHETYPES` | `src/data/archetypes.json` (16 arketipe MBTI) |
| `TALENTS` | `src/lib/talents.ts` → `talents.json` (43 bakat) |
| `ZODIACS` | `src/lib/zodiacs.ts` → `zodiacs.json` (12 zodiak) |

## 17.5 Kategori (8 tab)

1. **Panduan Arutha** — penjelasan aplikasi, cara bermain (4 langkah), fitur utama, versi.
2. **Sistem Dimensi** — 5 dimensi + contoh aktivitas.
3. **Mistik & Soul** — 3 item mistik.
4. **Katalog Bakat** — semua bakat, diurutkan rarity menurun.
5. **Daftar Arketipe** — 16 arketipe MBTI.
6. **Daftar Pencapaian** — pencapaian + rarity.
7. **Rasi Bintang** — 12 zodiak (elemen, rentang tanggal, deskripsi, buff, efek RPG).
8. **Hukum Semesta** — 7 hukum + panel "Misi Arutha".

## 17.6 Interaksi & Tampilan

- Dropdown pemilih kategori (buka/tutup, panah berputar).
- Area konten beranimasi (`AnimatePresence mode="wait"`); satu kategori dirender pada satu waktu.
- Ikon dipetakan dari string JSON ke komponen lucide (`ICON_MAP` + `resolveIcon`).
- Tidak ada loading/empty/error.

> **Catatan:** pada kategori "Katalog Bakat", `.sort()` dipanggil langsung pada array `TALENTS` yang diimpor → **memutasi array tingkat modul** (efek samping yang sebaiknya dihindari).

---

# 18. Halaman & Fitur — Surat (Mail)

**Berkas:** `src/pages/Mail.tsx`.

## 18.1 Tujuan

"Kotak Surat — Pesan dari Semesta": menampilkan pesan masuk pengguna. Ada 2 jenis: **PESAN PRIBADI** (personal, `user_id` terisi) dan **PENGUMUMAN GLOBAL** (broadcast, `user_id` NULL).

## 18.2 Props

`userId` (id internal Arutha, untuk filter & key localStorage), `supabaseId` (id Supabase, untuk `.eq('user_id', ...)`), `onBack`.

## 18.3 State Lokal & Store

`mails`, `loading`, `error`; dari store: `setUnreadMailCount`, `setLastMailSeenAt`.

## 18.4 Efek & Fungsi

- **Efek** — saat mount/`userId` berubah: bersihkan pesan lama lalu ambil pesan.
- **`cleanupOldMails()`** — hapus pesan lebih lama dari **3 hari** dari `arutha_mail`.
- **`fetchMails()`**:
  1. Ambil `created_at` pendaftaran pengguna dari `arutha_user`.
  2. Ambil **pesan personal** (`user_id = supabaseId`).
  3. Ambil **pesan global** (`user_id IS NULL`) — hanya yang dibuat **setelah** pengguna mendaftar.
  4. Gabung & urutkan terbaru dulu.
  5. **Tandai pesan personal sudah dibaca** (`is_read = true`). (Pesan global tidak ditandai dibaca di sini.)
  6. Simpan waktu "terakhir buka" ke `localStorage` (`arutha_mail_seen_{userId}`) + reset `unreadMailCount` ke 0.
- **`getTimeLeft(createdAt)`** — menghitung sisa masa berlaku (TTL 3 hari): "Kedaluwarsa" / "X hari lagi" / "X jam lagi".

## 18.5 Tampilan

- Loading → "MEMUAT PESAN...".
- Error → panel merah + tombol **"COBA LAGI"**.
- Kosong → panel "Kotak Surat Kosong".
- Normal → daftar kartu: pesan global bergaya amber dengan ikon megafon ("PENGUMUMAN GLOBAL"); pesan personal dengan ikon surat ("PESAN PRIBADI"); menampilkan tanggal, isi pesan, dan waktu kedaluwarsa.

## 18.6 Alur Data

- Baca: `arutha_user` (`created_at`), `arutha_mail` (personal/global).
- Tulis: `arutha_mail` (UPDATE `is_read`, DELETE > 3 hari).
- `localStorage`: `arutha_mail_seen_{userId}`. Store: `setLastMailSeenAt`, `setUnreadMailCount`.
- Tidak ada AI; tidak ada tombol aksi per pesan (read-only).

---

# 19. Halaman & Fitur — Soul Guard (Konseling AI)

**Berkas:** `src/pages/MentalHealthChat.tsx`.

## 19.1 Tujuan

Chat pendamping kesehatan mental "Soul Guard": percakapan AI empatik dengan **3 fase**, deteksi risiko (GREEN/YELLOW/RED), penyimpanan riwayat, analisis psikologis latar belakang, dan kartu Tarot dalam gelembung chat.

## 19.2 Props

`userId`, `username`, `onBack`.

## 19.3 State Lokal & Ref

`messages`, `input`, `isLoading`, `analysis`, `showCrisisBar`, `currentPhase`, `isTyping`, `showResetConfirm`, `communicationStyle` ('concise' | 'deep' | null), `scrollRef`, `inputRef`.

**Turunan:** `userMessageCount` (jumlah pesan pengguna), `currentPhaseInfo`, `PhaseIcon`.

## 19.4 Efek

1. **Pelacakan fase** berdasarkan jumlah pesan pengguna.
2. **Muat riwayat & gaya** dari `localStorage` (`arutha_soulguard_{userId}`, `arutha_soulguard_style_{userId}`); jika kosong → salam pembuka.
3. **Muat analisis tersimpan** (`arutha_soulguard_analysis_{userId}`).
4. **Auto-scroll** ke pesan terbaru.
5. **Cek krisis** — bila `riskLevel === 'RED'` → tampilkan bar bantuan.

## 19.5 Fungsi Utama

- **`handleSend(forcedInput?)`** — alur lengkap:
  1. Tambahkan pesan pengguna.
  2. Kirim ke AI `chatWithSoulGuard` (maks 16 pesan terakhir sebagai konteks) + jeda 400 ms agar terasa alami.
  3. Deteksi pemicu tarot `[TAROT:xxx]` dalam balasan → tampilkan kartu.
  4. Simpan riwayat ke `localStorage`.
  5. Simpan ke Supabase `chat_logs` (2 baris: `user` + `assistant`, kategori `soulguard`).
  6. **Setiap 4 pesan pengguna**: jalankan `analyzeMentalState` (senyap) → simpan hasil + tulis refleksi ke `dimension_reflections` (dimensi `JIWA`).
- **`handleClearHistory()`** — hapus 3 key localStorage + reset state & pesan.
- **`selectStyle(style)`** — pilih gaya komunikasi (Singkat/Mendalam) → memicu respons pertama.
- **`TarotCardUI({ cardId })`** — menampilkan kartu dari `MAJOR_ARCANA`.

## 19.6 Tiga Fase Percakapan

| Fase | Rentang pesan pengguna | Nama | Fokus |
|---|---|---|---|
| 1 | ≤ 3 | "Membangun Konteks" | Membangun kepercayaan & validasi |
| 2 | 4–8 | "Eksplorasi Perasaan" | Menggali emosi dengan pertanyaan reflektif |
| 3 | ≥ 9 | "Pendamping Jiwa" | Pendampingan penuh & afirmasi |

## 19.7 Deteksi Risiko (GREEN/YELLOW/RED)

- Dihitung oleh AI (`analyzeMentalState`) setiap 4 pesan pengguna.
- Bila **RED** → tampilkan **Crisis Bar** (gradien karma) dengan nomor bantuan: **"119 ext 8 (24 jam)"**.
- Titik status di header berubah warna sesuai tingkat risiko (default GREEN).

## 19.8 Penyimpanan

- **localStorage:** `arutha_soulguard_{userId}` (riwayat), `arutha_soulguard_analysis_{userId}` (analisis), `arutha_soulguard_style_{userId}` (gaya).
- **Supabase:** `chat_logs` (kategori `soulguard`) & `dimension_reflections` (dimensi `JIWA`).

## 19.9 UI / Interaksi

- Header dengan avatar + titik risiko + tombol "Reset".
- Modal konfirmasi reset.
- Pemilih gaya (Singkat/Mendalam) saat chat masih baru.
- Gelembung pesan kiri/kanan; indikator "sedang mengetik" (3 titik).
- 3 chip saran cepat saat belum ada pesan.
- Input (maks 500 karakter, counter) + tombol kirim.
- Disclaimer: "Soul Guard bukan alat diagnosis. Jika kamu dalam kondisi darurat, hubungi 119 ext 8."

---

# 20. Halaman & Fitur — Admin Sanctum

**Berkas:** `src/pages/Admin.tsx` (61.183 byte) — halaman paling besar.

## 20.1 Tujuan

Panel admin "Admin Sanctum / Control Center" untuk manajemen pemain, misi global (World Anomaly), review bukti, broadcast, dan aksi langsung ke data Supabase. **Akses digate** oleh `isAdmin(session?.user.email)` (whitelist: `aruthtale@gmail.com`).

## 20.2 Props & Tipe

`onBack`; `interface UserData` = `id, supabase_id, username, email, level, xp, name_change_count, last_name_change, usia, gender, created_at`.

## 20.3 State Lokal

`users`, `loading`, `searchQuery`, `actionLoading`, `broadcastMessage`, `isBroadcasting`, `selectedUser`, `userProfile`, `loadingProfile`, `confirmModal`, `activeTab` (PLAYERS / GLOBAL_QUESTS / SUBMISSIONS), `globalQuests`, `editingQuest`, `submissions`.

## 20.4 Tabel Supabase yang Diakses

`arutha_user`, `arutha_global_quests`, `arutha_global_quest_submissions`, `character_profile`, `stat_history`, `arutha_mail` (baca/tulis/hapus langsung tanpa lewat `useAppCore`).

## 20.5 Kemampuan Admin (fungsi)

**A. Manajemen Pemain (tab PLAYERS):**
- `fetchUsers()`, pencarian (`filteredUsers`), `handleViewProfile(user)`.
- `handleSendMail(userId, username)` — kirim surat personal.
- `handleGiveReward(userId, xp, level)` — beri bonus XP + **loop naik level** (`while nextXp >= nextLevel*1000`).
- `handleResetLevel(userId)` — level → 1, xp → 0.
- `handleLevelUp(userId, level)` — naikkan level +1.
- `handleResetCooldown(userId)` — reset cooldown ganti nama.
- `handleDeleteUser(userId, supabaseId)` — hapus `character_profile`, `stat_history`, `arutha_user` (menangani kasus RLS).

**B. Broadcast / Pesan:**
- `handleBroadcast()` — insert ke `arutha_mail` dengan `user_id = null` → pesan ke **semua** pengguna.

**C. Manajemen Misi Global (tab GLOBAL_QUESTS):**
- `fetchGlobalQuests()`, tombol "Create New Quest", `handleSaveGlobalQuest(questData)` (normalisasi + insert/update), `handleDeleteGlobalQuest(id)`.

**D. Review Bukti (tab SUBMISSIONS):**
- `fetchSubmissions()` — ambil pengajuan + nama pengguna.
- `handleReviewSubmission(subId, status, userId, xp, stat, questId?)` — update status; jika **APPROVED** → beri XP (dengan loop naik level) + tambah **+2** pada dimensi terkait. **Tidak menutup** misi global agar pemain lain tetap bisa mengerjakan.
- Tombol "Approve & Grant Reward" dan "Reject".

**E. Statistik Ringkas (StatCard):**
- Total Players = jumlah pengguna; Active Sessions = pengguna dengan username; High Levels = level > 5; Reports = **0 (hardcoded)**.

## 20.6 Struktur UI

Header (kembali, judul, pencarian, refresh); tab nav; kotak broadcast; 4 kartu statistik; tabel pemain (desktop) + kartu (mobile); grid misi global; kartu submission (dengan bukti catatan/foto) + tombol approve/reject; 3 modal: **Profil Pemain**, **Aksi/Konfirmasi** (mendukung prompt), **Edit Misi Global**.

## 20.7 Kondisi Tampilan

- Loading: `loading`, `loadingProfile`, `actionLoading`.
- Empty: "No pending submissions", "No Profile Data Found".
- Error: seluruh kegagalan dilaporkan lewat modal `alert` (khusus delete menampilkan pesan RLS/Service Role).

## 20.8 Catatan (utang teknis)

- `handleResetCooldown` meng-update DB dengan `supabase_id` tetapi state lokal dengan `id` (potensi tidak sinkron).
- `handleReviewSubmission` memakai `.eq('id', userId)` (id internal), berbeda dengan fungsi lain; parameter `questId` tidak dipakai.
- Statistik "Reports" hardcoded 0.

---

# 21. Komponen Bersama

Berikut komponen antarmuka yang dipakai lintas halaman.

## 21.1 `Navbar.tsx` — Navigasi Utama

- **Props:** `session`, `userName`, `onNavigate`, `currentPage`, `stats?`, `talentChoicesAvailable?`.
- **Peran:** sidebar kiri (desktop), navbar atas + navigasi bawah (mobile), dan notifikasi toast surat baru.
- **Turunan:** rata-rata stat → `getDimensionRank` (peringkat ditampilkan di kartu "Ascension Phase").
- **Fitur:** menu Dashboard, Leaderboard, Codex, Profil, Soul Guard, Settings, Admin (kondisional), Mail; **badge** pada ikon Home bila ada pilihan bakat; **badge surat belum dibaca**; **polling tiap 15 detik** untuk mendeteksi surat baru → toast "📬 Kamu mendapat surat baru!"; tombol logout "Keluar Dimensi".
- Catatan: import `User` dan `Map` tidak dipakai.

## 21.2 `AIChatWidget.tsx` — Widget Chat "The Arbiter"

- **Props:** `userId`, `username`, `stats`.
- **Peran:** widget chat mengambang (FAB) dengan AI The Arbiter di seluruh aplikasi.
- **Fitur:** memuat riwayat dari `chat_logs` (kategori `arbiter`, 20 terakhir) + fallback `localStorage` (`arutha_chat_{userId}`); mengirim 10 pesan terakhir sebagai konteks ke `chatWithArbiter`; menyimpan balasan; **efek mesin tik** pada balasan terakhir; indikator "The Arbiter is reflecting...".

## 21.3 `Auth.tsx` — Form Login/Registrasi

Sudah dijelaskan di §11.4.

## 21.4 `SplashScreen.tsx` — Layar Pembuka

- **Props:** `isReady`.
- **Peran:** overlay sinematik dengan kutipan acak ("Menimbang berat jiwamu...", dst.), ditampilkan **sekali per sesi** (`arutha_splash_shown`).
- **Versi:** "V 1.0.4 - THE AWAKENING".

## 21.5 `TalentSelector.tsx` — Pemilih Bakat

- **Props:** `level`, `onSelect(talent)`.
- **Peran:** menampilkan **3 bakat acak** untuk dipilih; setiap kelipatan 5 level dijamin **Rare+** (`getRandomTalents(3, level % 5 === 0)`).
- **Tampilan:** header "PILIH BERKAHMU"; kartu per bakat (rarity, ikon, nama, deskripsi); Legendary berkilau emas.

## 21.6 `PullToRefresh.tsx` — Tarik untuk Menyegarkan

- **Props:** `onRefresh`, `children`, `disabled?`.
- **Peran:** gestur tarik-ke-bawah di mobile untuk memuat ulang data (dipakai di `App.tsx` untuk `initializeUserData`); dinonaktifkan di halaman Soul Guard & Codex.

## 21.7 `Skeleton.tsx` — Placeholder Loading

- Menyediakan `Skeleton` (rect/circle/text) dan `PageSkeleton` (layout bawaan) sebagai fallback saat halaman dimuat (Suspense).

## 21.8 `ErrorBoundary.tsx` — Penangkap Error Global

- **Class component**; menampilkan layar "Koneksi Terputus ke Server Kerajaan" bila terjadi error tak terduga; tombol "COBA LAGI" (muat ulang) dan "BERANDA". Dipasang di `main.tsx` sebagai pembungkus akar.

## 21.9 `ToastContainer.tsx` — Notifikasi Toast

- Menampilkan daftar toast dari store `useToast`; 3 tipe (success/error/info); **auto-hilang 4 detik**; tombol X untuk menutup. Dipasang di bagian bawah `App.tsx`.

## 21.10 Komponen Dashboard (`src/components/dashboard/*`)

| Komponen | Peran |
|---|---|
| `DashboardHUD` | HUD level/XP/streak + tombol klaim streak; badge aura XP (1.5x/2x/3x) bila streak ≥ 7 |
| `QuestCard` | Kartu misi dengan 3 varian: **Global** (kirim bukti), **Weekly** (progres "Discipline Progress"), **Daily** (default); tingkat kesulitan dari XP (Easy/Hard/Epic) |
| `StatRadar` | Radar chart 5 dimensi (Recharts), render ditunda 500 ms |
| `DailyTarotWidget` | Tarik kartu tarot harian deterministik + interpretasi AI (cache 24 jam) |
| `MoodJournal` | Jurnal mood harian (skala 1–5) + rata-rata 7 hari + sparkline; simpan ke `arutha_mood_journal` (fallback localStorage) |
| `SeasonalEventBanner` | Banner event harian + pengali XP; **mengekspor** `getActiveEvent()` & `getEventXpMultiplier()` yang dipakai `addXp` |
| `TalentModal` | Modal memilih/mengganti bakat saat milestone |
| `VerificationModal` | **Tidak terpakai (orphan)** — UI verifikasi aktif ada inline di `Dashboard.tsx` |

## 21.11 Komponen & Kunci Penyimpanan Lintas Aplikasi

- **Store global:** `useStore` (session, dbUserId, name, level, xp, streak, stats, quests, globalQuests, activeWeeklyQuests, talents, theme, dsb.).
- **Store toast:** `useToast` (toasts, addToast, removeToast).
- **Kunci localStorage:** `arutha_theme`, `arutha_mail_seen_{userId}`, `arutha_chat_{userId}`, `arutha_mood_{userId}`, `arutha_tarot_{userId}_{date}`, `arutha_offline_queue`, `arutha_soulguard_*`, `arutha_onboarding_*`.
- **Kunci sessionStorage:** `arutha_page`, `arutha_splash_shown`, `page-has-been-force-refreshed`.

---

# 22. Kebutuhan Non-Fungsional

## 22.1 Performa

- **Target waktu muat awal:** < 3 detik pada koneksi 4G. Bundle dipisah per-halaman (`React.lazy`) sehingga hanya kode halaman aktif yang diunduh.
- **Grafik berat ditunda:** semua RadarChart (Landing, Dashboard, Profile) ditunda render (500–800 ms) agar container punya dimensi sebelum Recharts menggambar.
- **Polling surat** tiap 15 detik (Navbar) — ringan, hanya menghitung jumlah surat baru.
- **AI:** setiap panggilan Gemini memakai fallback model berurutan (`MODELS_STABLE`) dan **cache** di `localStorage`/Supabase (`ai_cache`) untuk mengurangi biaya & latensi.

## 22.2 Ketersediaan & Ketahanan (Resiliensi)

- **ErrorBoundary** global menangkap error render tak terduga.
- **Fallback berlapis**: pertanyaan onboarding (AI → statis), riwayat chat (Supabase → localStorage), jurnal mood (Supabase → localStorage), unggah gambar (tmpfiles → 0x0.st → Supabase Storage → lokal), quest (AI → fallback).
- **Antrean offline** (`arutha_offline_queue`) untuk aksi yang gagal saat jaringan putus.
- **Pull-to-refresh** di mobile.

## 22.3 Kompatibilitas & Platform

- **Web PWA** (Vite + React) — deploy Vercel / Docker+nginx / Cloud Run.
- **Android native** via Capacitor (`webDir: dist`), dengan skema kustom `com.aruthtale.arutha://` untuk callback OAuth.
- **Responsif**: mobile-first; Navbar berubah bentuk (sidebar ↔ bottom nav); tabel admin ↔ kartu.
- Bahasa antarmuka: **Indonesia** (dengan istilah Inggris bergaya RPG).

## 22.4 Pemeliharaan & Keterbacaan

- TypeScript ketat; struktur folder jelas (`pages`, `components`, `components/dashboard`, `hooks`, `lib`, `data`, `store`).
- Zustand untuk state; Prisma untuk skema DB; Supabase untuk backend.

## 22.5 Aksesibilitas

- Belum ada audit a11y formal. Beberapa tombol mengandalkan ikon + teks; kontras mengikuti tema (perlu ditinjau di tema DIVINE terang).

---

# 23. Keamanan & Privasi Data

## 23.1 Autentikasi & Otorisasi

- **Autentikasi:** Supabase Auth (email/password + Google OAuth).
- **Otorisasi admin:** whitelist email (`ADMIN_EMAILS = ['aruthtale@gmail.com']`) — **hardcoded di klien**. Ini **bukan** pengamanan kuat: siapa pun yang bisa mengubah klien dapat memalsukan UI admin, walaupun RLS DB tetap menjadi garis pertahanan terakhir.
- **RLS (Row Level Security)** di Supabase: sebagian tabel punya policy (mis. `arutha_quest_log`, `arutha_mood_journal`, `ai_cache`), namun **beberapa policy dibuat manual** dan tidak ada di folder migration → perlu diaudit.

## 23.2 Rahasia & Kunci

- **`VITE_GEMINI_API_KEY` terekspos ke klien** (di-`define` oleh Vite). Ini berarti kunci API Gemini **dapat dilihat siapa pun** melalui bundle JavaScript. **Risiko tinggi**: kunci dapat disalahgunakan.
- Konfigurasi Supabase (`src/lib/supabase.ts`) memuat URL & anon key.
- **Semua nilai kredensial pada dokumen ini ditulis [REDACTED] dan tidak boleh dipreservasi apa adanya.**

## 23.3 Data Sensitif

- Aplikasi menyimpan **data pribadi & sensitif**: nama, email, usia, gender, tanggal lahir, zodiak, jurnal mood, catatan refleksi dimensi, dan **transkrip percakapan kesehatan mental** (`chat_logs`, kategori `soulguard`).
- **Soul Guard** menangani topik kesehatan mental → perlu perlakuan khusus (privasi, disclaimer, protokol krisis).

## 23.4 Kelemahan yang Wajib Diperbaiki saat Perombakan

1. **Pindahkan panggilan Gemini ke backend** (mis. Supabase Edge Function) agar kunci API tidak terekspos.
2. **Ganti gate admin klien dengan RLS/klaim peran** di server (mis. tabel `admins` atau custom claim JWT).
3. **Lengkapi & audit policy RLS** untuk semua tabel; jangan andalkan policy manual yang tak tercatat.
4. **Konfirmasi hapus akun** saat ini hanya memverifikasi teks = email di klien → tambahkan verifikasi server.
5. **Rate limiting** untuk pemanggilan AI (mencegah penyalahgunaan biaya).
6. **HTTPS & CSP** untuk halaman web (mengurangi risiko injeksi).

---

# 24. Deployment, Build & Distribusi

## 24.1 Skrip Build (`package.json`)

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan dev server Vite |
| `npm run build` | `tsc -b && vite build` → hasil di `dist/` |
| `npm run preview` | Pratinjau hasil build |
| `npm run lint` | ESLint |
| `npm run db:push` / `db:pull` / `db:generate` / `db:studio` | Perintah Prisma (dorong/tarik skema, generate client, studio) |

## 24.2 Konfigurasi Vite

- Plugin: `@vitejs/plugin-react`, PWA (`VitePWA`), `vite-plugin-svgr`.
- `define`: menyuntikkan `VITE_GEMINI_API_KEY` (lihat risiko §23.2).
- Build: `esbuild` drop console/debugger; manual chunking (vendor-react, vendor-ai, vendor-ui, vendor-charts, vendor-supabase, vendor-motion, vendor-utils).

## 24.3 Target Deploy

- **Vercel** — `rewrites` SPA (semua rute → `index.html`).
- **Docker + nginx** — `try_files` SPA fallback.
- **Google Cloud Run** — region `asia-southeast1`, `--allow-unauthenticated`.
- **Android** — Capacitor (`webDir: dist`), dibangun via Android Studio; deep link `com.aruthtale.arutha://`.

## 24.4 Basis Data

- Skema dikelola **Prisma** (`prisma/schema.prisma`); migrasi disimpan di `prisma/migrations/`.
- **Perbedaan tipe** antara skema Prisma dan SQL (mis. `UUID` vs `VARCHAR(36)`, enum vs CHECK) → **risiko inkonsistensi** yang harus disatukan saat perombakan.

---

# 25. Metrik Keberhasilan

> Karena belum ada analitik formal, metrik berikut adalah **usulan** untuk mengukur apakah Arutha berhasil (bukan angka yang sudah tercatat).

## 25.1 Metrik Keterlibatan (Engagement)

- **DAU/MAU** (pengguna aktif harian/bulanan).
- **Retensi D1/D7/D30** — apakah pemain kembali keesokan hari, pekan depan, bulan depan.
- **Rata-rata streak** dan berapa banyak pemain dengan streak ≥ 7 (indikator kebiasaan).
- **Rasio penyelesaian misi harian** (misi selesai / misi ditawarkan).

## 25.2 Metrik Dampak (Tujuan Inti)

- Perubahan rata-rata stat **JIWA, RAGA, HARTA, ILMU, KARMA** dari waktu ke waktu.
- Jumlah pengguna aktif menulis **jurnal mood** dan **refleksi**.
- Penggunaan **Soul Guard** dan penurunan indikasi risiko (GREEN→YELLOW→GREEN).

## 25.3 Metrik Teknis

- Waktu muat rata-rata, tingkat error, tingkat kegagalan panggilan AI, tingkat fallback (berapa sering jawaban AI gagal dan memakai cadangan).

---

# 26. Risiko, Utang Teknis & Keputusan Terbuka

## 26.1 Risiko Prioritas Tinggi

| # | Risiko | Dampak | Usulan |
|---|---|---|---|
| R1 | **Kunci API Gemini terekspos** ke klien | Penyalahgunaan biaya, kebocoran | Pindahkan ke backend |
| R2 | **Gate admin hanya di klien** | Akses tak sah (jika RLS bolong) | Pindahkan ke RLS/klaim server |
| R3 | **Policy RLS tidak lengkap/tak tercatat** | Kebocoran data antar-pengguna | Audit & dokumentasikan semua policy |
| R4 | **Data kesehatan mental sensitif** | Risiko privasi/etika | Enkripsi, kebijakan privasi, disclaimer |
| R5 | **Inkonsistensi tipe Prisma vs SQL** | Bug data, migrasi gagal | Satukan definisi skema |

## 26.2 Utang Teknis (Ringkasan)

| # | Utang | Lokasi |
|---|---|---|
| D1 | `cooldownDays = 0` & `isLocked = false` hardcoded → kuota ganti nama tak aktif | `Settings.tsx` |
| D2 | `getCooldown()` ditulis tapi tidak dipakai | `Settings.tsx` |
| D3 | `verificationFeedback` dead code | `Dashboard.tsx` |
| D4 | `VerificationModal.tsx` orphan (tak dipakai) | `components/` |
| D5 | `isAnalyzing`/`analyzeError` dead code; layar "Analyzing" tak tercapai | `Onboarding.tsx` |
| D6 | `handleResetCooldown` update DB pakai `supabase_id` tapi state pakai `id` | `Admin.tsx` |
| D7 | `handleReviewSubmission` pakai `.eq('id', ...)` tak konsisten; `questId` tak dipakai | `Admin.tsx` |
| D8 | Statistik "Reports" hardcoded 0 | `Admin.tsx` |
| D9 | `.sort()` memutasi array `TALENTS` tingkat modul | `Codex.tsx` |
| D10 | Kondisi talenta MORNING/NIGHT/STREAK tak diterapkan di `addXp` | `talents.ts`/`useAppCore.ts` |
| D11 | Import tak terpakai (`User`, `Map`) | `Navbar.tsx` |
| D12 | Tidak ada halaman "Lupa Password" (minta email) | `ResetPassword.tsx` |
| D13 | Sumber kebenaran data diri ganda (metadata Auth vs tabel `arutha_user`) | Auth/App |

## 26.3 Keputusan Terbuka (Perlu Dijawab Sebelum/Dalam Perombakan)

1. Apakah aplikasi tetap memakai Supabase, atau backend lain? Dan apakah AI dipindah ke Edge Function?
2. Apakah mekanik inti (5 dimensi, decay, bakat, streak) **dipertahankan** atau **dirancang ulang**?
3. Model bisnis: tetap anti-P2W murni, atau akan ada monetisasi?
4. Cakupan platform: fokus web PWA, Android, atau keduanya?
5. Kebijakan privasi & penanganan krisis untuk fitur kesehatan mental.

---

# 27. Ruang Lingkup Perombakan (Rekomendasi)

Bagian ini merangkum **apa yang perlu dikerjakan** saat merombak Arutha, berdasarkan temuan as-is di atas. Urutannya disusun dari yang paling mendasar.

## 27.1 Fondasi (Wajib Lebih Dulu)

1. **Amankan rahasia:** pindahkan kunci Gemini ke backend; audit ulang `supabase.ts`.
2. **Amankan otorisasi:** gate admin di server (RLS/klaim), lengkapi & dokumentasikan semua policy RLS.
3. **Satukan model data:** samakan tipe Prisma ↔ SQL; tentukan **satu sumber kebenaran** data diri pengguna.
4. **Satukan state:** saat ini state terbagi antara `useStore` (in-memory), `localStorage`, `sessionStorage`, dan state lokal per halaman → tetapkan pola yang konsisten.

## 27.2 Perbaikan Fungsional

5. Aktifkan **kuota & cooldown ganti nama** yang sudah dirancang (D1–D2).
6. Buat **halaman "Lupa Password"** (D12).
7. Bereskan **utang teknis** D3–D11 (hapus dead code, perbaiki ketidakkonsistenan admin, perbaiki mutasi array).
8. Terapkan **efek kondisi talenta** (MORNING/NIGHT/STREAK) di `addXp` (D10).

## 27.3 Pengalaman Pengguna & Desain

9. Tinjau ulang alur onboarding & karakter reveal; hilangkan layar mati.
10. Audit **responsif & aksesibilitas** (kontras tema DIVINE, label tombol).
11. Standarkan sistem notifikasi (sebagian halaman pakai state lokal, sebagian pakai toast) → **satu sistem toast**.

## 27.4 Kesehatan Mental (Soul Guard) — Perlakuan Khusus

12. Kebijakan privasi eksplisit, penyimpanan terenkripsi, protokol krisis yang jelas, dan disclaimer yang lebih kuat.

## 27.5 Pengukuran & Pertumbuhan

13. Tambahkan **analitik** untuk mengukur metrik §25.
14. Tetapkan tujuan produk jangka panjang (retensi, dampak, atau monetisasi).

---

# Penutup

Dokumen ini menggambarkan **Arutha apa adanya (as-is)** pada versi **1.0.0 "The Awakening"** — sebuah aplikasi RPG pengembangan diri berbasis AI yang mengubah hidup nyata pengguna menjadi permainan: 5 dimensi kehidupan (JIWA, RAGA, HARTA, ILMU, KARMA), misi harian/mingguan/bulanan/dunia yang diverifikasi AI, sistem level/XP/streak/decay, bakat, zodiak, tarot, jurnal mood, ensiklopedia Codex, kotak surat, dan pendamping kesehatan mental Soul Guard.

Tujuan dokumen ini adalah menjadi **pijakan bersama** sebelum perombakan: memahami dulu apa yang sudah ada, apa masalahnya, dan ke mana arahnya — agar perubahan berikutnya tidak menghapus hal yang sudah baik dan tidak mengulang masalah yang sudah ada.

**Riwayat Dokumen**

| Versi | Tanggal | Catatan |
|---|---|---|
| 1.0 | 13 Oktober 2026 | Dokumen awal — PRD lengkap as-is Arutha v1.0.4 "The Awakening" |

**Cara Memperbarui Dokumen Ini:** setiap perubahan penting pada aplikasi sebaiknya tercermin di sini. Bila ada keputusan atas "Keputusan Terbuka" di §26.3, catat hasilnya di dokumen ini agar tidak ada ambiguitas.
