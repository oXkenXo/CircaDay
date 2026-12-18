# CircaDay — Simulator Baterai Energi 24 Jam

Aplikasi web multimodal untuk memetakan baterai energi harian 0–100% per jam, menyimulasikan dampak kebiasaan secara langsung, dan menyusun jadwal serta jeda pemulihan yang selaras dengan ritme tubuh.

[![Next.js](https://img.shields.io/badge/Next.js-16.5-16231F?style=flat-square)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-16231F?style=flat-square)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-2A8C65?style=flat-square)](https://supabase.com/)
[![Gemini](https://img.shields.io/badge/Hybrid%20AI-Gemini%20%2B%20Fallback-2A8C65?style=flat-square)](https://ai.google.dev/)
[![MediaPipe](https://img.shields.io/badge/Edge%20ML-MediaPipe%20Lokal-16231F?style=flat-square)](https://developers.google.com/mediapipe)

- **Kompetisi**: Techcomfest 2027 · Web Application · *Smart Lifestyle & Digital Wellbeing* (SDG 3)
- **Demo Produksi**: [https://circaday-sand.vercel.app](https://circaday-sand.vercel.app)
- **Video Demo**: [Tonton Video Demo CircaDay (Google Drive)](https://drive.google.com/file/d/1tKs-czLHjeeBMMIHdvFAaslBFWtcDyLB/view?usp=sharing)
- **Dokumen PRD v2.1**: [docs/PRD.md](docs/PRD.md)

> **Bukan alat medis.** CircaDay adalah alat bantu refleksi diri dan pengelolaan ritme harian. Kurva energi berasal dari model heuristik berbasis literatur dengan konstanta yang dapat dikalibrasi; pembacaan kamera dan mikrofon menjadi sinyal untuk refleksi, bukan diagnosis klinis.

---

## Pratinjau Aplikasi

![Halaman awal CircaDay — baterai 24 sel interaktif dan tokoh Betra](docs/media/landing-desktop.png)

| Simulator `/hari-ini` (Desktop · Malam) | Simulator `/hari-ini` (HP · Bar Bawah) |
|---|---|
| ![Simulator Hari ini desktop](docs/media/hari-ini-desktop.png) | ![Simulator Hari ini mobile](docs/media/hari-ini-mobile.png) |

| Pemulihan 30 Detik (`/recovery`) | Riwayat & Peta Energi 7×24 (`/history`) |
|---|---|
| ![Halaman Pemulihan 30 detik](docs/media/recovery-desktop.png) | ![Halaman Riwayat 7 hari](docs/media/history-desktop.png) |

---

## Untuk Juri — Mulai dalam 1 Menit

### 1. Cara cepat tanpa akun (Mode Tamu)
1. Buka [https://circaday-sand.vercel.app](https://circaday-sand.vercel.app) → klik **Coba simulatornya** (atau klik **Lihat contoh hari** untuk langsung mengisi contoh hari di `/hari-ini`).
2. Pada kunjungan pertama `/hari-ini`, jawab **3 pertanyaan singkat** (*Jam berapa kamu bangun tadi?*, *Semalam tidur berapa jam?*, *Sudah ngopi hari ini?*) atau klik **Lewati** untuk memuat data contoh berlabel **Data contoh**.
3. Semua fitur pengguna berjalan penuh tanpa mendaftar; data tersimpan di browser (`localStorage`).

### 2. Akses Akun Juri (Panel Admin & Pengguna)
Buka [https://circaday-sand.vercel.app/auth](https://circaday-sand.vercel.app/auth) (atau lewat ikon akun kanan atas → **Masuk / Daftar**), lalu masuk menggunakan salah satu akun uji juri berikut:

| Peran | Email | Kata Sandi | Kegunaan Pengujian |
|---|---|---|---|
| **Panel Admin — Hanya Baca (`demo_admin`)** | `juri-admin@circaday.com` | `JuriAdmin2027!` | Langsung diarahkan ke `/admin` (hanya-baca: Wellbeing CMS, Konstanta mesin, Log AI, dan Pengguna tersamar; seluruh aksi ubah ditolak `403 READ_ONLY`). |
| **Pengguna Biasa (`user`)** | `juri@circaday.com` | `JuriCirca2027!` | Uji alur akun penuh: sinkronisasi cloud lintas perangkat, riwayat, pengaturan profil/sandi, dan verifikasi bahwa `/admin` ditolak bagi pengguna biasa. |

### 3. Perangkat yang disarankan
- **Browser**: Chrome atau Edge versi terbaru (desktop dan ponsel Android/iOS).
- **Sensor lokal**: perangkat dengan kamera depan dan mikrofon untuk menguji **Scan wajah & postur**, **Cek bising**, dan **Sesi pemulihan terverifikasi** (mode manual tanpa sensor selalu tersedia bila izin ditolak).
- **Notifikasi**: izinkan notifikasi browser saat mencoba panel **Ingatkan aku**.

### 4. Skenario Uji Juri (3–4 Menit)

| Langkah | Aksi | Yang Terlihat di Layar |
|---|---|---|
| 1 | Buka `/` | Hero dengan baterai 24 sel menyala, tokoh **Betra**, dan penanda kopi `16.00` yang bisa langsung digeser; angka saat tidur & ekspresi Betra berubah seketika. Gulir ke bagian **Satu hari, satu scroll** untuk melihat transisi 5 waktu dalam sehari. |
| 2 | Klik **Coba simulatornya** (`/hari-ini`) | Onboarding 3 pertanyaan tampil di dalam panggung. Isi 3 langkah (atau klik **Lewati**) → baterai 24 sel terisi penuh, menampilkan angka utama **Sekarang** (terinterpolasi tiap menit) + angka sekunder **Saat tidur nanti** + skor **Siap tidur nyenyak**. |
| 3 | Buka menu **Contoh hari** → pilih **Begadang & Ngopi Sore** | Kurva turun ke zona **Kehabisan** (merah crimson) sejak sore, sisa saat tidur `4%`, muncul chip **Utang tidur** dan peringatan jeda layar bila < 1 jam. |
| 4 | Klik **Coba ubah kebiasaan** (What-If) | Geser penanda kopi ke `13.00`, tambah tidur siang 20 menit, atau majukan HP off ke `22.00`. Sel baterai pembanding tampil dengan garis putus-putus, energi saat tidur dan skor siap tidur naik tanpa menimpa data asli. |
| 5 | Di zona **Kondisimu**, klik **Mulai scan** (10 dtk) dan **Mulai cek** (5 dtk) | Modal izin privasi muncul lebih dulu sebelum dialog browser. Saat scan wajah berjalan, overlay titik wajah & status postur tampil real-time; kamera/mikrofon mati otomatis begitu selesai dan hasilnya langsung memperbarui kurva. |
| 6 | Di **Kalimat hari ini**, tambah **+ Tidur siang** atau **+ Jalan kaki**, lalu tambah 2–3 tugas di **Jadwal hari ini** | Pil `+8%` / `+4%` melayang di dekat Betra. Klik **Atur jadwal otomatis** → AI (atau fallback lokal) menempatkan tugas berat di jam segar tanpa menaruhnya di zona Kehabisan, lengkap dengan alasan per tugas. |
| 7 | Buka tab **Pemulihan** (`/recovery`) → jalankan salah satu sesi 30 detik (mis. **Regangkan badan** atau **Peregangan leher**) | Kamera menampilkan overlay kerangka pose / titik wajah lokal; hitungan hanya maju ketika gerakan benar, Betra menyemangati live, lalu layar selesai menampilkan kenaikan energi + konfirmasi **Kamera mati**. |
| 8 | Buka tab **Riwayat** (`/history`) | Jika masih kosong, klik **Pakai data contoh 7 hari** → tampil peta energi 7×24 dengan tooltip per sel, tren energi, ringkasan periode (termasuk akumulasi utang tidur 7 hari), pola mingguan AI, streak pencatatan, dan tombol **Unduh CSV**. |
| 9 | Buka `/auth` → masuk dengan akun juri (`/admin`) | Panel admin terbuka dalam mode baca (`demo_admin`): tab **Wellbeing CMS**, **Konstanta mesin**, **Log AI** (`SUCCESS` & `FALLBACK_LOCAL` beserta latensi), dan **Pengguna** (email disamarkan, aksi tulis ditolak `403 READ_ONLY`). |

---

## Masalah

Mahasiswa dan pekerja digital sering mengalami kelelahan kronis di sore hari, penurunan fokus, dan kualitas tidur yang memburuk karena menumpuk tugas berat di jam energi rendah, mengonsumsi kafein terlalu sore, serta menatap layar hingga menjelang tidur. Pelacak kebiasaan biasa cenderung pasif: mencatat angka tanpa memperlihatkan bagaimana setiap kebiasaan saling memengaruhi kapasitas energi dari jam ke jam.

Tiga temuan dari literatur yang menjadi dasar masalah CircaDay (selengkapnya di [docs/PRD.md §4.0](docs/PRD.md#40-dasar-ilmiah-tambahan-15-des-fr-47)):
- **Kurang tidur berdampak kumulatif**: pembatasan tidur harian menurunkan kinerja kognitif secara bertahap dari hari ke hari (Van Dongen dkk., 2003, *Sleep*).
- **Kafein sore tetap mengganggu tidur malam**: konsumsi kafein bahkan 6 jam sebelum tidur masih memangkas durasi tidur secara nyata (Drake dkk., 2013, *Journal of Clinical Sleep Medicine*).
- **Layar bercahaya menunda rasa kantuk**: paparan layar sebelum tidur menggeser ritme sirkadian dan menurunkan kewaspadaan keesokan paginya (Chang dkk., 2015, *PNAS*).

---

## Solusi & Fitur Utama

CircaDay menggabungkan rutinitas harian, sensor kamera/mikrofon lokal, mesin simulasi energi 24 jam, dan Hybrid AI menjadi satu antarmuka baterai yang mudah dibaca.

| Fitur | Apa yang Dilakukan | Teknologi |
|---|---|---|
| **Baterai Energi 24 Jam & Energi Sekarang** | Menampilkan 24 sel LED per jam dari jam bangun sampai tidur, angka utama **Sekarang** yang bergerak per menit, angka sekunder **Saat tidur nanti**, skor **Siap tidur nyenyak**, dan rincian kontribusi faktor per sel. | Mesin murni `engine.ts`, `useLiveEnergy`, CSS LED GPU |
| **Onboarding 30 Detik & Kalimat Hari Ini** | 3 langkah awal (pil jam bangun cepat + dropdown, grid durasi tidur tetap, jam kopi) yang langsung membangun baterai. Di `/hari-ini`, pengguna mengubah nilai lewat kalimat interaktif beserta aktivitas **Tidur siang** dan **Jalan kaki**. | React 19, Radix Popover, Zustand (`persist`) |
| **Coba Ubah Kebiasaan (What-If)** | Menggeser penanda kopi/HP off langsung di garis waktu baterai atau slider pembanding tanpa menimpa data asli, memperlihatkan selisih energi dan kesiapan tidur dalam < 16 ms. | `applyWhatIf()`, Motion, `RollingNumber` |
| **Pencatat Kafein & Batas Kopi Aman** | Katalog minuman dari CMS + isi manual, sisa kafein saat tidur dengan waktu paruh personal, dan batas minum kopi paling lambat (`min(waktu paruh, tidur − 8 jam)`). | `caffeineAt()`, `caffeineCutoff()`, kurva peluruhan SVG |
| **Scan Wajah & Postur (10 dtk) + Cek Bising (5 dtk)** | Membaca kedipan (PERCLOS), menguap, kerutan mata, dan postur kepala/jarak layar di browser; mengukur kebisingan ruangan (`Tenang`/`Sedang`/`Bising`) tanpa mengirim video/audio ke server. | `@mediapipe/tasks-vision` (`FaceLandmarker`), Web Audio API |
| **Sesi Pemulihan 30 Detik Terverifikasi + Suara Latar** | 4 protokol (Peregangan leher, Senam mata 20-20-20, Napas kotak 4-4-4-4, Regangkan badan) diverifikasi kamera (`FaceLandmarker`/`PoseLandmarker`) atau mikrofon (hembusan ≥ 1,5 dtk), aturan jeda & batas bonus harian 20%, mode manual, serta generator *brown noise* & hujan lembut. | `PoseLandmarker`, `FaceLandmarker`, Web Audio API, `recoveryBonus.ts` |
| **Pengingat Lokal (8 Jenis)** | Pengingat batas kopi, 30 menit sebelum Kehabisan, lepas layar, sarapan/makan siang/makan malam (isi pesan mengikuti hasil simulasi), mulai tugas berat, dan saran tidur siang, lengkap dengan tombol **Tunda 15 menit**. | Browser Notification API, Toast in-app, `reminderMessages.ts` |
| **Lakukan Ini, Saran Harian & Jadwal Otomatis AI** | Merangkum langkah paling berdampak dengan estimasi kenaikan poin nyata, menyusun ulang jam tugas berat ke zona segar, dan merangkum saran harian (termasuk catatan opt-in). | Hybrid AI (`@google/genai` + fallback lokal + Zod) |
| **Riwayat 7/30 Hari, Peta Energi & Ekspor CSV** | Peta 7×24 interaktif dengan tooltip, grafik tren, akumulasi utang tidur 7 hari, pola mingguan AI, streak pencatatan berturut-turut, arsip harian, dan unduh CSV lokal. | Recharts (lazy load), `computeConsecutiveStreak()`, Blob CSV |
| **Tur Betra & Tema Malam/Siang** | Panduan interaktif 30 detik untuk pengguna baru, tema bawaan **Malam** tanpa kedip dengan transisi radial clip-path ke **Siang** atau **Otomatis setelah HP off**, serta bar navigasi bawah tetap di HP. | View Transitions API, `BetraTour`, `AppShell` |
| **Panel Admin & Kalibrasi Konstanta** | Pengelolaan CMS (protokol, katalog kafein, skenario, kartu saran), kalibrasi konstanta mesin tanpa redeploy, Log AI (`SUCCESS`/`FALLBACK_LOCAL`), audit aktivitas developer, dan manajemen peran. | Supabase PostgreSQL + RLS, `proxy.ts`, RBAC |

---

## Alur Sistem

### Alur Pengguna

```mermaid
flowchart LR
  L["Landing (/)<br/>Baterai contoh + 1 hari 1 scroll"] --> O["Onboarding 30 Detik<br/>3 pertanyaan / Lewati"]
  O --> T["Hari ini (/hari-ini)<br/>Baterai 24 sel, Kalimat hari ini, Kafein, Tugas, AI"]
  T --> S["Sensor Lokal<br/>Scan wajah 10 dtk / Cek bising 5 dtk"]
  S --> T
  T --> R["Pemulihan (/recovery)<br/>4 sesi 30 dtk terverifikasi + Suara latar"]
  R --> T
  T --> H["Riwayat (/history)<br/>Peta 7x24, Tren, Pola mingguan, CSV"]
  T --> P["Pengaturan (/settings)<br/>Profil biologis, Privasi AI, Tema, Akun"]
  P --> A["Masuk / Juri (/auth -> /admin)<br/>RBAC user / demo_admin / admin"]
```

### Arsitektur & Aliran Data

```mermaid
flowchart TD
  subgraph Client["Perangkat Pengguna (Browser — Local-First)"]
    IN["Input Rutinitas, Kafein, Tugas<br/>(Zustand + localStorage)"]
    SENS["Sensor Lokal<br/>MediaPipe Face & Pose + Web Audio<br/>(Video/audio tidak pernah keluar)"]
    ENG["Mesin Energi Murni<br/>simulate() & applyWhatIf()"]
    UI["Baterai 24 Sel, Betra, Lakukan Ini,<br/>Pengingat Lokal & Ekspor CSV"]

    IN --> ENG
    SENS -- "Hanya angka & kategori" --> ENG
    ENG --> UI
  end

  subgraph Server["Next.js App Router Server (proxy.ts + API Routes)"]
    GW["Gateway Hybrid AI<br/>Zod + Rate Limit + AbortController 5 dtk"]
    GEM["Gemini Flash (@google/genai)<br/>Structured Output"]
    VAL["Validasi Logika + Anti-Klaim Medis"]
    FB["Fallback Lokal Deterministik"]
    CMSAPI["API CMS, Logs, Sync & Admin RBAC"]

    GW --> GEM --> VAL
    VAL -- "Lolos" --> OUT["HTTP 200 { source: 'ai' }"]
    GEM -- "Gagal / Timeout / Key kosong" --> FB
    VAL -- "Tidak valid" --> FB
    FB --> OUT2["HTTP 200 { source: 'fallback' }"]
  end

  subgraph DB["Supabase (PostgreSQL + Auth + RLS)"]
    TBL["profiles, daily_logs, tasks,<br/>4 tabel CMS, app_config, system_logs"]
  end

  UI -- "Ringkasan angka & judul tugas<br/>(jurnal hanya jika opt-in)" --> GW
  OUT --> UI
  OUT2 --> UI
  Client -- "Opsional saat login (FR-45)" --> CMSAPI
  CMSAPI <--> TBL
  GW -- "Log telemetri tanpa teks bebas" --> TBL
```

---

## Cara Kerja Mesin Energi

Mesin simulasi berjalan murni di sisi klien (dan dipakai ulang oleh fallback server) pada [src/lib/engine/engine.ts](src/lib/engine/engine.ts), yang merupakan port identik dari kode acuan Python [tools/engine_reference.py](tools/engine_reference.py). Setiap perubahan rumus wajib diperbarui di Python terlebih dahulu, menghasilkan fixture [src/lib/engine/engine.fixture.json](src/lib/engine/engine.fixture.json), lalu diverifikasi lewat 21 unit test di [src/lib/engine/engine.test.ts](src/lib/engine/engine.test.ts) (selisih maksimal `0,1` terhadap tabel acuan).

### Ringkasan Rumus
- **Energi awal bangun**: `E0 = clamp(100 − k_tidur × max(0, D_target − D_tidur), E0_min, 100)`
- **Kadar kafein jam ke-h**: `C(h) = Σ M_i × a(h − h_i) × 0,5^((h − h_i) / H_ef)` dengan `H_ef = H × s_k`
- **Pengurasan per jam**: `Drain(h) = [m_mental × (B_dasar + P_sirk(h)) + B_tugas(h) + P_bising(h) + w_lelah × F(h)] × frac(h) + Layar(h)`
- **Efek kafein terbatas**: `Boost_kafein(h) = min(cap_kafein, w_kafein × C(h), rasio_kafein × Drain(h))` (kafein hanya menutupi sebagian kelelahan, bukan mengisi ulang)
- **Pemulihan**: `R(h) = min(Σ sesi/aktivitas di jam h, R_harian_max − R_terpakai)`
- **Evolusi terjaga**: `E(h+1) = clamp(E(h) − Drain(h) + Boost_kafein(h) + R(h), 0, 100)`
- **Fase tidur**: `q(h) = 1 − min(q_max_turun, C(h) / q_min_kafein)`, `E(h+1) = clamp(E(h) + R_tidur × q(h), 0, 100)`
- **Batas kopi aman**: `t_cut = (bedTime − max(H_ef × max(0, log2(M / 50)), caffeine_min_lead_h)) mod 24` (paling lambat 8 jam sebelum tidur)
- **Skor siap tidur nyenyak**: `S_tidur = clamp(100 − w_kt × C_tidur − P_layar, 0, 100)`

### Konstanta Utama (`DEFAULT_CONSTANTS`)

| Kunci | Arti | Nilai Bawaan |
|---|---|---|
| `k_tidur` / `E0_min` | Penalti per jam kurang tidur / batas bawah `E0` | `10` / `25` |
| `B_dasar` / `P_sirk` / `P_larut` | Pengurasan dasar / penalti siang (`13.00–16.00`) & malam (`≥ 22.00`) | `2,5` / `1,5` / `1,5` |
| `w_tugas` | Bobot tugas ringan / sedang / berat | `1,5` / `3,0` / `5,0` |
| `I_layar` | Pengali intensitas layar rendah / sedang / tinggi | `0,5` / `1,0` / `1,5` |
| `P_bising` / `dur_bising` | Penalti Tenang / Sedang / Bising & durasi efek | `0` / `0,5` / `1,5` (3 jam) |
| `w_lelah` / `dur_lelah` | Bobot Indeks Kelelahan wajah & durasi efek | `0,02` (4 jam) |
| `H` / `s_k` / `caffeine_min_lead_h` | Waktu paruh kafein / sensitivitas / jeda minimum sebelum tidur | `5` jam / `0,8`·`1,0`·`1,4` / `8` jam |
| `R_nap` / `R_nap_max` / `R_harian_max` | Tidur siang per menit / batas tidur siang / kuota pemulihan harian | `0,4` / `12` / `20` |
| `R_tidur` | Pengisian energi per jam tidur | `12,5` |
| `zona_puncak` / `zona_stabil` / `zona_rendah` | Ambang zona Segar / Cukup / Mulai lelah (`< 25` Kehabisan) | `70` / `40` / `25` |

### Dasar Ilmiah ([docs/PRD.md §4.0](docs/PRD.md#40-dasar-ilmiah-tambahan-15-des-fr-47))

Struktur rumus mengikuti temuan penelitian berikut, sementara bobot numeriknya merupakan perkiraan awal yang dapat dikalibrasi di panel admin dan disampaikan secara transparan di halaman `/cara-kerja`.

| Bagian Rumus | Temuan yang Dipakai | Sumber |
|---|---|---|
| Energi terkuras saat terjaga, terisi saat tidur (6), (7) | Tekanan tidur homeostatik naik selama terjaga dan turun saat tidur | Borbély (1982), *Human Neurobiology* — model dua proses |
| Penalti kurang tidur (1) | Kurang tidur menurunkan kinerja secara kumulatif | Van Dongen dkk. (2003), *Sleep* |
| Penurunan 13–16 dan malam, digeser chronotype (`P_sirk`) | Penurunan siang (*post-lunch dip*) dan ritme sirkadian; waktu puncak berbeda per chronotype | Monk (2005), *Clinics in Sports Medicine*; Roenneberg dkk. (2003), *J Biol Rhythms* |
| Kadar kafein, waktu paruh 5 jam (2) | Waktu paruh kafein rata-rata ±5 jam, bervariasi per orang | Institute of Medicine (2001), *Caffeine for the Sustainment of Mental Task Performance* |
| Batas kopi & kafein mengganggu tidur (7), (8) | Kafein 6 jam sebelum tidur masih mengurangi tidur | Drake dkk. (2013), *J Clin Sleep Med* |
| Penalti layar sebelum tidur (9), (10) | Layar bercahaya di malam hari menunda kantuk dan menurunkan kewaspadaan pagi | Chang dkk. (2015), *PNAS* |
| Indeks Kelelahan dari kamera (11) | PERCLOS (persentase mata hampir tertutup) sebagai indikator kantuk | Dinges & Grace (1998), FHWA |
| Bising menguras fokus (`P_bising`) | Bising menurunkan kinerja kognitif | Szalma & Hancock (2011), *Psychological Bulletin* |
| Tidur siang singkat (`R`, What-If) | Tidur siang ±10–20 menit paling memulihkan | Brooks & Lack (2006), *Sleep* |
| Sesi napas (FR-16) | Napas lambat terkait penurunan gairah fisiologis | Zaccaro dkk. (2018), *Frontiers in Human Neuroscience* |
| Sesi pemulihan mikro 30 detik (`R`) | Jeda mikro (≤ 10 menit) memberi efek positif kecil–sedang pada *vigor* (`d = 0,36`) dan menurunkan kelelahan (`d = 0,35`), sehingga bonus sesi 30 detik dijaga lebih kecil dari tidur siang 20 menit | Albulescu dkk. (2022), *PLOS ONE* (22 sampel, N = 2.335) |

---

## Hybrid AI

Tiga fitur memakai pipeline Hybrid AI di [src/lib/ai/pipeline.ts](src/lib/ai/pipeline.ts): `POST /api/ai/schedule` (penjadwal tugas), `POST /api/ai/insight` (saran harian), dan `POST /api/ai/weekly-pattern` (pola 7 hari).

1. **Kapan Gemini dipakai**: setiap panggilan valid menuju Gemini Flash (`@google/genai`) dengan *structured output* (`responseSchema`) dan batas waktu **5 detik** (`AbortController`).
2. **Validasi berlapis**: output diperiksa dengan skema Zod, aturan logika domain (`validateScheduleOutput` memastikan setiap ID tugas muncul tepat sekali dan tidak ada tugas berat di jam Kehabisan), serta pagar **anti-klaim medis** (`containsMedicalClaim` menolak diagnosis, nama gangguan klinis, atau anjuran obat/suplemen).
3. **Fallback lokal deterministik**: jika `GEMINI_API_KEY` kosong, timeout, kuota habis, atau output melanggar validasi, server otomatis menjalankan algoritma lokal di `src/lib/ai/fallback/` dan tetap membalas `HTTP 200` dengan `source: "fallback"`.
4. **Rate limit & proteksi**: 10 permintaan/menit/IP (berbasis `ip_hash` SHA-256 + salt di `system_logs`) + batas harian global (`app_config`, bawaan 500), serta cache sisi klien 10 menit untuk input yang sama.
5. **Transparansi status**: footer menampilkan status **AI aktif** atau **saran lokal**, dan kartu saran/jadwal menampilkan label sumber **Dari AI** atau **Saran lokal**.

---

## Privasi & Keamanan

- **Media tidak pernah keluar perangkat**: video kamera (MediaPipe `FaceLandmarker` & `PoseLandmarker`) dan audio mikrofon (Web Audio API) diproses 100% di browser. Semua `MediaStreamTrack` dimatikan otomatis (`track.stop()`) saat sesi selesai, dibatalkan, atau halaman ditinggalkan.
- **Catatan harian opt-in**: teks catatan harian hanya dikirim ke endpoint saran AI jika pengguna mengaktifkan sakelar di `/settings#ai-privasi` (bawaan **nonaktif**), dan tidak pernah disimpan di `system_logs`.
- **Rahasia hanya di server**: `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`, dan `DEMO_JUDGE_*` tidak memakai awalan `NEXT_PUBLIC_`; modul `src/lib/server/*` dan `src/lib/supabase/admin.ts` dilindungi `import "server-only"`.
- **RLS & RBAC 3 lapis**: `src/proxy.ts` menjaga `/admin`, setiap `/api/admin/*` memeriksa `requireRole()`, dan seluruh 9 tabel PostgreSQL mengaktifkan Row Level Security + trigger `guard_role` agar kolom `role` tidak bisa diubah pengguna.
- **Header keamanan HTTP**: `Content-Security-Policy` ketat (memblokir koneksi eksternal di luar origin & Supabase), `Permissions-Policy: camera=(self), microphone=(self), geolocation=()`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`. Teks dari AI selalu dirender sebagai teks biasa tanpa `dangerouslySetInnerHTML`.
- **Kontrol hapus data**: di `/settings`, pengguna tamu dapat menghapus seluruh data lokal, dan pengguna masuk dapat menghapus seluruh catatan cloud beserta akunnya melalui `DELETE /api/user/data`.
- **Pernyataan batas kesehatan**: *Bukan alat medis* ditampilkan di footer aplikasi, modal izin sensor, dan halaman `/privacy`.

---

## Teknologi

| Lapisan | Teknologi | Alasan |
|---|---|---|
| Framework & bahasa | Next.js 16.5 (App Router) + React 19.3 + TypeScript 5.6 | Satu proyek untuk UI, API Routes, dan `proxy.ts`; type-safe dari klien hingga server |
| Gaya & antarmuka | Tailwind CSS 4.3, Radix UI, Lucide React, Motion 15, GSAP + Lenis | Token desain konsisten, komponen aksesibel, smooth scroll & animasi GPU yang menghormati `prefers-reduced-motion` |
| Visualisasi data | Komponen baterai 24 sel kustom + Recharts 3 (lazy) | Instrumen LED khas CircaDay untuk kurva utama, Recharts hanya dimuat di `/history` |
| State & validasi | Zustand 5 (`persist`) + Zod 4 | Mode tamu local-first instan; satu skema Zod dipakai bersama di klien dan server |
| Edge ML & audio | `@mediapipe/tasks-vision` (WASM + model lokal) + Web Audio API | Deteksi wajah, postur tubuh, kebisingan, hembusan napas, dan suara latar 100% lokal di perangkat |
| Hybrid AI | `@google/genai` (Gemini Flash) + fallback TypeScript | Respons JSON terstruktur cepat dengan jaminan keandalan penuh saat offline/kuota habis |
| Basis data & auth | Supabase (PostgreSQL, Auth, RLS, `@supabase/ssr`) | Autentikasi, sinkronisasi lintas perangkat, CMS, dan telemetri AI dengan isolasi data per baris |
| Pengujian & acuan | Vitest 3 + React Testing Library + Python 3 (`engine_reference.py`) | Verifikasi konsistensi rumus lintas bahasa, fallback AI, sensor, API, dan UI |

---

## Menjalankan Lokal

### Prasyarat
- **Node.js ≥ 20** (disarankan LTS 20/22) dan `npm`
- **Python 3** (opsional, hanya jika ingin menyusun ulang fixture engine atau `supabase/schema.sql`)

### Langkah instalasi
1. **Pasang dependensi**
   ```bash
   npm install
   ```
   *(Aset model MediaPipe & WASM sudah tersedia di `public/mediapipe/`; jika perlu mengunduh ulang, jalankan `npm run setup:mediapipe`.)*

2. **Siapkan environment variables**
   ```bash
   cp .env.example .env.local
   ```
   | Variabel | Sifat | Keterangan |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Opsional (wajib untuk login/sync/admin) | URL proyek Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Opsional (wajib untuk login/sync/admin) | Kunci anon publik Supabase (dilindungi RLS) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Opsional (server saja) | Untuk `system_logs`, hapus akun, dan endpoint admin |
   | `GEMINI_API_KEY` | Opsional (server saja) | Kunci API Gemini; jika kosong, otomatis memakai fallback lokal |
   | `GEMINI_MODEL` | Opsional (server saja) | Nama model Gemini Flash yang digunakan |
   | `IP_HASH_SALT` | Opsional (server saja) | Salt acak untuk SHA-256 `ip_hash` rate limit |
   | `DEMO_JUDGE_EMAIL` | Opsional (server saja) | Email akun `demo_admin` untuk tombol **Masuk sebagai juri** |
   | `DEMO_JUDGE_PASSWORD` | Opsional (server saja) | Kata sandi akun `demo_admin` (hanya dibaca server) |

   > **Berjalan tanpa Supabase atau Gemini**: jika `.env.local` dibiarkan kosong, aplikasi tetap berjalan normal dalam **Mode Tamu** (`localStorage`), CMS cadangan lokal, sensor lokal penuh, dan **fallback AI lokal**.

3. **Setup Supabase (jika menggunakan fitur akun, sync & admin)**
   - Di Supabase Dashboard → *Authentication → Providers → Email*, matikan **Confirm email**.
   - Jalankan seluruh isi [supabase/schema.sql](supabase/schema.sql) di *SQL Editor* (idempoten, mencakup 9 tabel, RLS, trigger, dan data seed awal).
   - Daftarkan akun admin/juri melalui `/auth`, lalu tetapkan peran `admin` atau `demo_admin` pada tabel `public.profiles` melalui SQL Editor.

4. **Jalankan & uji**
   ```bash
   npm run dev        # buka http://localhost:3000
   npx vitest run     # jalankan seluruh unit & component test
   npm run build      # verifikasi build produksi
   ```

---

## Struktur Folder

```text
CircaDay/
├── src/
│   ├── proxy.ts                 # Refresh sesi Supabase & proteksi rute /admin
│   ├── app/
│   │   ├── page.tsx             # / Landing interaktif & scrollytelling
│   │   ├── hari-ini/            # /hari-ini Simulator baterai 24 jam
│   │   ├── recovery/            # /recovery Sesi pemulihan 30 dtk & suara latar
│   │   ├── history/             # /history Peta 7×24, tren, pola mingguan, CSV
│   │   ├── settings/            # /settings Profil biologis, privasi AI, tema, akun
│   │   ├── cara-kerja/          # /cara-kerja Penjelasan rumus & dasar ilmiah
│   │   ├── privacy/             # /privacy Rincian aliran data & disclaimer
│   │   ├── auth/                # /auth Masuk, daftar, & Masuk sebagai juri
│   │   ├── admin/               # /admin Panel CMS, konstanta, log AI, pengguna
│   │   └── api/                 # API Routes (ai/*, cms/public, logs/*, auth/demo, user/data, admin/*)
│   ├── components/
│   │   ├── ambient/             # Lapisan ambient instrumen (BitField, BitDivider, ScanSweep, BitConstellation)
│   │   ├── battery/             # Battery24, BatteryTimeline, Character (Betra), BetraSpeechBubble
│   │   ├── landing/             # LandingHero, OneDayScroll, EnergyBalance, SensorFlowStage, dll.
│   │   ├── today/               # TodayClient, OnboardingQuestions, TodaySentencePanel, CaffeineSection, TaskListPanel, ReminderRow
│   │   ├── recovery/            # RecoveryClient, AmbientPlayer
│   │   ├── sensors/             # FatigueScanDialog, NoiseCheckDialog, PrivacyModal, DebugPanel
│   │   ├── history/             # HistoryClient, TrendChart
│   │   ├── settings/            # SettingsClient, AccountPanel
│   │   ├── admin/               # AdminClient
│   │   ├── shell/               # AppShell, PageTransition
│   │   └── ui/                  # Stage, Panel, Button, Sheet, Slider, TimeInput, RollingNumber, dll.
│   └── lib/
│       ├── engine/              # engine.ts, engine.fixture.json, engine.test.ts
│       ├── ai/                  # gemini.ts, pipeline.ts, prompts.ts, schemas.ts, validate.ts, fallback/*
│       ├── sensors/             # faceLandmarker.ts, poseLandmarker.ts, fatigue.ts, poseVerify.ts, recoveryVerify.ts, noise.ts, mediaStream.ts
│       ├── schemas/             # Skema Zod bersama klien & server
│       ├── stores/              # Zustand stores (dayStore, taskStore, profileStore, reminderStore, cmsStore, statusStore, tourStore, uiStore)
│       └── server/              # Utilitas khusus server (auth, rateLimit, log, ip, config, errors)
├── public/mediapipe/            # Model FaceLandmarker, PoseLandmarker, & runtime WASM lokal
├── supabase/                    # schema.template.sql & schema.sql (9 tabel + RLS + seed)
├── tools/                       # engine_reference.py (sumber kebenaran rumus), build_schema.py
└── docs/                        # PRD.md, PROGRESS.md, DECISIONS.md, VIDEO-SCRIPT.md, media/
```

---

## Pengujian & Kualitas

Hasil pemeriksaan pada kondisi rilis terbaru:

| Pemeriksaan | Hasil Nyata |
|---|---|
| `npx vitest run` | **246 / 246 lulus** (25 file uji: mesin Python↔TS fixture, Zod, fallback AI, pipeline AI, sensor wajah/pose/napas, bonus pemulihan, pengingat, keamanan proxy, dan komponen UI termasuk `/auth`) |
| `npx tsc --noEmit` | **0 error** |
| `npm run lint` | **0 error, 0 warning** |
| `npm run build` | **27 / 27 rute** terbangun bersih tanpa warning |
| Lighthouse Mobile (audit produksi, 4× CPU throttling) | Accessibility **100 / 100**, Best Practices **96 / 100**, FCP **1,08–1,24 dtk**, CLS **0,000–0,0047** *(Performance 51–62 pada simulasi CPU 4× headless akibat hidrasi animasi awal & kanvas Betra 60fps)* |

---

## Keterbatasan & Rencana Pengembangan

- **Estimasi reflektif, bukan diagnosis**: rumus energi memakai bobot heuristik dan sensor kamera/mikrofon hanya memberi sinyal indikatif untuk membantu keputusan harian.
- **Ketergantungan kondisi sensor**: akurasi deteksi wajah dan pose bergantung pada pencahayaan ruangan, sudut kamera, dan dukungan WebGL/WASM perangkat; mode manual selalu tersedia sebagai cadangan.
- **Pengingat bergantung tab terbuka**: notifikasi lokal dijadwalkan di browser selama tab CircaDay terbuka; dukungan PWA luring penuh dan *push notification* server masuk rencana P2.
- **Tanpa pelacakan hormon/biomarker**: grafik kortisol atau melatonin sengaja tidak dibuat karena aplikasi web tidak memiliki akses ke data biomarker klinis.
- **Peluruhan bonus pemulihan**: batas jeda dan kuota harian sudah diterapkan; model peluruhan bertahap efek jeda 1–2 jam dicatat sebagai pengembangan lanjutan.

---

## Tim & Kredit

### Tim Pengembang
- **Keanu Flbie Dimasyqi** — Ketua Tim
- **Salman Muhammad Zumhur** — Anggota Tim
- **Muhammad Ihsan Abdurrasyid** — Anggota Tim

### Kredit Pustaka & Sumber Daya
- Tipografi: **Gabarito** & **Lexend** (Google Fonts via `next/font/google`)
- Ikon: **Lucide React**
- Deteksi wajah & postur lokal: **Google MediaPipe Tasks Vision**
- Komponen aksesibel: **Radix UI**
- Panduan audit antarmuka: **unslop** (`heydamir/unslop`, lisensi CC BY 4.0)

---

*Dikembangkan oleh Tim CircaDay untuk kompetisi Techcomfest 2027 (Web App — Smart Lifestyle & Digital Wellbeing).*
