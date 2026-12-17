# CircaDay — Simulator Baterai Energi 24 Jam

> Aplikasi web multimodal berbasis Hybrid AI untuk manajemen energi harian dan digital wellbeing.
> Techcomfest 2027 · kategori Web Application · sub-tema Smart Lifestyle & Digital Wellbeing (SDG 3).

README ini adalah **PRD v2.1 (dibekukan 14 Desember 2026)** yang ditulis ulang dalam Markdown supaya mudah
dibaca manusia dan AI saat vibe coding. PDF asli ada di [docs/prd/PRD-v2.1.pdf](docs/prd/PRD-v2.1.pdf).
Jika README dan PDF berbeda, **kode acuan `tools/engine_reference.py` menang untuk rumus**, PDF menang untuk hal lain.

- Status pengerjaan & log harian → [docs/PROGRESS.md](docs/PROGRESS.md)
- Keputusan teknis → [docs/DECISIONS.md](docs/DECISIONS.md)
- Panduan backend (Supabase, API, Hybrid AI, admin) → [BACKEND.md](BACKEND.md)
- Sistem visual (warna, font, tokoh baterai, istilah UI) → [DESIGN.md](DESIGN.md)
- Panduan frontend (aturan animasi/UI, anti-slop, desain tiap halaman) → [FRONTEND.md](FRONTEND.md)
- Aturan untuk AI coding assistant apa pun → [AGENTS.md](AGENTS.md)

> ⚠️ **Bukan alat medis.** CircaDay adalah alat bantu refleksi diri. Kurva energi berasal dari model heuristik
> dengan konstanta yang dapat dikalibrasi, dan Indeks Kelelahan dari kamera hanya bersifat indikatif.

---

## Daftar isi
0. [Isi repo saat ini & cara mulai](#0-isi-repo-saat-ini--cara-mulai)
1. [Ringkasan produk](#1-ringkasan-produk)
2. [Tujuan, metrik, batas cakupan](#2-tujuan-metrik-keberhasilan-dan-batas-cakupan)
3. [Arsitektur & tech stack](#3-arsitektur-sistem-dan-tech-stack)
4. [Spesifikasi mesin baterai energi](#4-spesifikasi-mesin-baterai-energi)
5. [Spesifikasi sensor lokal](#5-spesifikasi-sensor-lokal)
6. [Kebutuhan fungsional (FR-01 … FR-45)](#6-kebutuhan-fungsional)
7. [Kriteria penerimaan P0](#7-kriteria-penerimaan-p0)
8. [Hybrid AI](#8-hybrid-ai)
9. [Spesifikasi API](#9-spesifikasi-api)
10. [Skema basis data & RLS](#10-skema-basis-data-dan-kebijakan-keamanan)
11. [Kebutuhan non-fungsional](#11-kebutuhan-non-fungsional)
12. [Halaman & alur pengguna](#12-arsitektur-halaman-dan-alur-pengguna)
13. [Rencana eksekusi 14–18 Des](#13-rencana-eksekusi-1418-desember-2026)
14. [Risiko & mitigasi](#14-risiko-dan-mitigasi)
15. [Rencana pengujian](#15-rencana-pengujian)
16. [Lampiran](#lampiran)

---

## 0. Isi repo saat ini & cara mulai

Repo ini baru berisi **berkas pendamping Hari 1** (PRD Lampiran D). Belum ada kode aplikasi Next.js.

```
CircaDay/
├── README.md                      ← PRD v2.1 (dokumen ini)
├── BACKEND.md                     ← panduan backend: struktur, kontrak API, AI pipeline, keamanan
├── DESIGN.md                      ← sistem visual: token warna, tipografi, tokoh baterai, bahasa UI
├── FRONTEND.md                    ← panduan frontend: aturan, anti-slop, desain per halaman, state
├── AGENTS.md                      ← aturan untuk SEMUA AI assistant (sumber tunggal)
├── CLAUDE.md, GEMINI.md           ← penunjuk ke AGENTS.md
├── .github/copilot-instructions.md, .cursor/rules/circaday.mdc  ← penunjuk ke AGENTS.md
├── docs/
│   ├── PROGRESS.md                ← memori proyek: status FR, log harian, next step
│   ├── DECISIONS.md               ← catatan keputusan teknis (ADR ringkas)
│   └── prd/PRD-v2.1.pdf           ← PRD asli
├── src/lib/engine/
│   ├── engine.ts                  ← mesin energi (port identik dari Python), fungsi murni
│   ├── engine.test.ts             ← 21 unit test Vitest
│   └── engine.fixture.json        ← hasil acuan dari tools/engine_reference.py
├── supabase/
│   ├── schema.sql                 ← jalankan di Supabase SQL Editor (aman diulang)
│   └── schema.template.sql        ← sumber schema.sql (seed diisi otomatis)
├── tools/
│   ├── engine_reference.py        ← implementasi acuan rumus (SUMBER KEBENARAN)
│   └── build_schema.py            ← menyusun ulang schema.sql dari template
├── .env.example
├── package.json / tsconfig.json   ← minimal, untuk menjalankan test engine
```

### Langkah mulai (H1)
1. `npm i` lalu `npx vitest run` → harus **21/21 lulus**.
2. Inisialisasi Next.js (App Router + TS + Tailwind) di folder ini, pertahankan `src/lib/engine/`, `supabase/`, `tools/`.
   Pastikan `"resolveJsonModule": true` tetap ada di `tsconfig.json` (test membaca fixture).
3. Supabase:
   1. Authentication › Providers › Email: matikan **Confirm email** (FR-02).
   2. SQL Editor: jalankan `supabase/schema.sql`.
   3. Daftar dua akun lewat aplikasi, lalu:
      ```sql
      update public.profiles set role = 'admin'      where email = 'admin@contoh.com';
      update public.profiles set role = 'demo_admin' where email = 'juri@contoh.com';
      ```
   4. Uji cepat RLS: login sebagai user biasa, coba `update profiles set role='admin'` → harus error.
4. Salin `.env.example` → `.env.local` dan isi.

### Kalau rumus/konstanta berubah
```bash
python3 tools/engine_reference.py --fixture > src/lib/engine/engine.fixture.json
python3 tools/build_schema.py        # seed skenario & app_config ikut berubah
npx vitest run                       # engine.ts harus tetap identik
```
Ubah `DEFAULTS` di Python dan `DEFAULT_CONSTANTS` di `engine.ts` **bersamaan**.

### Pemakaian engine
```ts
import { simulate, applyWhatIf, withConstants } from "@/lib/engine/engine";
const K = withConstants(appConfig.engine_constants);           // dari GET /api/cms/public
const asli = simulate(input, K);                                // kurva utama
const whatIf = simulate(applyWhatIf(input, { lastCaffeineTime: 13, napMinutes: 20, screenOffTime: 22 }, K), K);
// asli.rows[i].factors -> tooltip rincian faktor (FR-24)
```
Waktu ditulis sebagai jam desimal: `23.5` = 23.30, `22.75` = 22.45.

---

## 1. Ringkasan Produk

### 1.1 Masalah
Mahasiswa dan pekerja digital sering kelelahan, kehilangan fokus, dan terganggu tidurnya. Penyebab umum:
paparan layar berlebih, kafein terlalu sore, dan tugas berat yang ditumpuk tanpa memperhatikan kapasitas energi.
Aplikasi pelacak kebiasaan umumnya pasif: data dicatat, tetapi dampaknya terhadap ritme harian tidak terlihat.

### 1.2 Solusi
CircaDay menerjemahkan rutinitas harian (tidur, beban tugas, durasi layar, kafein, kebisingan, tanda kelelahan wajah)
menjadi **kurva energi 0–100% per jam**. Pengguna dapat mencoba skenario **What-If** (mis. memajukan jam kopi terakhir)
dan langsung melihat kurva pembanding, meminta **AI menyusun ulang jadwal tugas**, serta mengisi ulang energi lewat
**sesi pemulihan singkat yang diverifikasi sensor**.

**Prinsip utama:** input teks (tugas, jurnal), slider, kamera, dan mikrofon dalam satu pengalaman lintas perangkat.
Video & audio diproses sepenuhnya di perangkat. Server hanya menerima angka ringkasan dan teks yang memang dipilih
pengguna untuk dikirim — **tidak pernah foto atau rekaman mentah**.

### 1.3 Persona
| Persona | Gambaran | Kebutuhan utama |
|---|---|---|
| Mahasiswa (Raka, 20) | Sering begadang, minum kopi sore, layar > 9 jam/hari | Tahu kapan berhenti minum kopi & kapan mengerjakan tugas berat |
| Pekerja remote (Dina, 27) | Rapat daring padat, ruang kerja bising, sulit memisahkan kerja & istirahat | Jadwal kerja sesuai energi dan pengingat jeda |
| Juri kompetisi | Waktu singkat, mencoba di laptop/ponsel | Melihat semua fitur dalam beberapa menit tanpa mendaftar |

### 1.4 Diferensiator
1. **Input multimodal** (teks, slider, kamera, suara) bermuara ke satu kurva.
2. **Guest-first**: semua fitur pengguna bisa dipakai tanpa login.
3. **Hybrid AI**: jika AI gagal, otomatis beralih ke algoritma lokal tanpa pesan error.
4. **Panel admin** dengan log AI dan konfigurasi tanpa redeploy.

### 1.5 Batas klaim kesehatan
Alat bantu refleksi diri, bukan alat medis. Pernyataan ini wajib tampil di aplikasi (FR-43) dan README.

---

## 2. Tujuan, Metrik Keberhasilan, dan Batas Cakupan

### 2.1 Metrik keberhasilan
| Metrik | Target | Cara mengukur |
|---|---|---|
| Waktu demo semua fitur utama | < 4 menit | Skenario demo juri (12.2) di ponsel & laptop |
| Kelengkapan P0 | 27/27 lulus kriteria penerimaan | Checklist bagian 7 pada 17 Des |
| Keandalan AI | 100% permintaan AI dapat jawaban (AI atau fallback) | Uji API key dikosongkan & timeout dipaksa |
| Kebocoran rahasia | 0 API key atau media di klien & log | Cari string key di bundle produksi, cek tab Network |
| Performa | Lighthouse Performance mobile ≥ 85; geser slider < 16 ms | Lighthouse & `performance.now()` di panel debug |
| Ketepatan mesin energi | Identik dengan Tabel 8 (selisih maks 0,1) | Unit test Vitest |

### 2.2 Di luar cakupan
Aplikasi native Android/iOS, integrasi wearable, diagnosis/saran medis, fitur sosial (teman, peringkat),
push notification dari server, multibahasa, perhitungan sisa kafein dari hari sebelumnya.

---

## 3. Arsitektur Sistem dan Tech Stack

Satu proyek **Next.js (App Router)** dalam satu repositori (bukan monorepo): UI, API, dan middleware di proyek yang sama.

| Lapisan | Teknologi | Peran |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | UI, API Routes, middleware proteksi `/admin` |
| UI & animasi | Tailwind CSS, shadcn/ui, Lucide, Framer Motion | Antarmuka responsif, form/tabel CMS |
| Grafik | Recharts | Kurva 24 jam, kurva What-If, zona energi, tren 7 hari |
| State & validasi | Zustand (persist) + Zod | Penyimpanan lokal mode tamu; validasi input, payload API, output AI |
| Edge ML | `@mediapipe/tasks-vision` (FaceLandmarker) | Blendshape wajah & pose kepala, dimuat hanya saat sensor dipakai |
| Audio | Web Audio API | Pengukur bising, deteksi hembusan napas, brown noise |
| AI | Gemini Flash (`@google/genai`) dengan structured output | Penjadwal, sintesis insight, pola mingguan |
| Basis data & auth | Supabase (PostgreSQL, Auth, RLS) | Akun, sinkronisasi, CMS, log |
| Ekspor | Blob CSV (P1), jsPDF + autotable (P2) | Ekspor di sisi klien |
| Hosting & pengujian | Vercel (HTTPS), Vitest | Deploy otomatis; unit test engine & skema |

### 3.1 Prinsip local-first
Mesin energi berjalan di klien, jadi simulator tetap bekerja walau API/internet bermasalah. Data tamu disimpan di
`localStorage` dengan **struktur sama persis** dengan tabel `daily_logs` dan `tasks`. Saat login, data lokal diunggah
dan digabung per tanggal; konflik → pakai `updated_at` terbaru.

### 3.2 Batas aliran data
| Data | Diproses di | Dikirim ke server? |
|---|---|---|
| Video kamera & audio mikrofon | Browser (MediaPipe, Web Audio) | **Tidak pernah** |
| Indeks Kelelahan, kategori bising, angka tidur, kafein | Browser | Ya, hanya angka, saat memanggil AI atau sync |
| Judul tugas | Browser | Ya, saat memakai AI Auto-Scheduler |
| Teks jurnal | Browser | Hanya jika sakelar "Sertakan jurnal dalam analisis AI" aktif (bawaan: **nonaktif**) |
| Isi log sistem | Server | Tanpa teks bebas; hanya jumlah, panjang teks, status, latensi |

---

## 4. Spesifikasi Mesin Baterai Energi

Implementasi acuan: `tools/engine_reference.py`. `src/lib/engine/engine.ts` adalah port identik yang diuji dengan
fixture dari Python. Semua konstanta ada di Tabel 7 dan dapat diubah admin (FR-38). Nilai awal adalah heuristik,
bukan hasil penelitian klinis.

> Catatan: rumus di PDF berbentuk gambar. Rumus di bawah ditulis ulang dari kode acuan — kalau ragu, baca kodenya.

### 4.0 Dasar ilmiah (tambahan 15 Des, FR-47)
Struktur rumus mengikuti temuan penelitian yang mapan; **bobot angkanya** (Tabel 7) adalah perkiraan awal yang bisa
dikalibrasi admin (FR-38). Aplikasi wajib menyatakan keduanya dengan jujur: "struktur dari penelitian, angka masih
perkiraan". **Sitasi wajib dicek ulang oleh tim sebelum dikumpulkan** (judul, tahun, jurnal).

| Bagian rumus | Temuan yang dipakai | Sumber |
|---|---|---|
| Energi terkuras saat terjaga, terisi saat tidur (6), (7) | Tekanan tidur homeostatik naik selama terjaga dan turun selama tidur | Borbély (1982), *Human Neurobiology* — model dua proses |
| Penalti kurang tidur (1) | Kurang tidur menurunkan kinerja secara kumulatif | Van Dongen dkk. (2003), *Sleep* |
| Penurunan 13–16 dan malam, digeser chronotype (`P_sirk`) | Penurunan siang (*post-lunch dip*) dan ritme sirkadian; waktu puncak berbeda per chronotype | Monk (2005), *Clinics in Sports Medicine*; Roenneberg dkk. (2003), *J Biol Rhythms* |
| Kadar kafein, waktu paruh 5 jam (2) | Waktu paruh kafein rata-rata ±5 jam, bervariasi per orang | Institute of Medicine (2001), *Caffeine for the Sustainment of Mental Task Performance* |
| Batas kopi & kafein mengganggu tidur (7), (8) | Kafein 6 jam sebelum tidur masih mengurangi tidur | Drake dkk. (2013), *J Clin Sleep Med* |
| Penalti layar sebelum tidur (9), (10) | Layar bercahaya di malam hari menunda kantuk dan menurunkan kewaspadaan pagi | Chang dkk. (2015), *PNAS* |
| Indeks Kelelahan dari kamera (11) | PERCLOS (persentase mata hampir tertutup) sebagai indikator kantuk | Dinges & Grace (1998), FHWA |
| Bising menguras fokus (`P_bising`) | Bising menurunkan kinerja kognitif | Szalma & Hancock (2011), *Psychological Bulletin* (meta-analisis) |
| Tidur siang singkat (`R`, What-If) | Tidur siang ±10–20 menit paling memulihkan | Brooks & Lack (2006), *Sleep* |
| Sesi napas (FR-16) | Napas lambat terkait penurunan gairah fisiologis | Zaccaro dkk. (2018), *Frontiers in Human Neuroscience* |
| Sesi pemulihan mikro 30 detik (FR-16, `R`) | Jeda mikro (≤ 10 menit) memberi efek positif kecil–sedang pada *vigor* ($d = 0{,}36$) dan menurunkan kelelahan ($d = 0{,}35$), sehingga bonus sesi 30 detik (4–6%, maks 20%/hari) dijaga lebih kecil dari tidur siang 20 menit (+8%) | Albulescu dkk. (2022), *"Give me a break!" A systematic review and meta-analysis on the efficacy of micro-breaks for increasing well-being and performance*, *PLOS ONE* (22 sampel, $N = 2.335$) |

### 4.1 Konvensi waktu
- Simulasi per jam. `h = 0` adalah jam bangun `W`; jam dinding = `(W + h) mod 24` (pergantian hari tertangani).
- Lama terjaga `A = (bedTime − W) mod 24` (jika 0 → 24). `h < A` fase terjaga, sisanya fase tidur.
- `E(h)` = energi di awal jam ke-h. Hasil berisi 25 titik (h = 0..23 + titik akhir).
- Waktu = jam desimal (23.5 = 23.30). Jam relatif: `rel(c) = (c − W) mod 24`.

### 4.2 Baterai awal — (1)
```
E0 = clamp(100 − k_tidur · max(0, D_target − D_tidur), E0_min, 100)
```
`D_tidur` 3–10 jam; `D_target` dari profil (bawaan 8). Tiap jam kurang tidur −10%, batas bawah 25.
Contoh: 8 jam → 100; 6,5 → 85; 5 → 70.

### 4.3 Kadar kafein — (2)
```
C(h) = Σ_i  M_i · a(h − h_i) · 0.5^((h − h_i) / H_ef)        H_ef = H · s_k
a(d) = 0 jika d < 0;  0.5 jika 0 ≤ d < 1;  1 jika d ≥ 1
```
`M_i` takaran mg, `h_i` jam minum (relatif). `H` waktu paruh (bawaan 5 jam); `s_k` sensitivitas rendah 0,8 / normal 1,0 / tinggi 1,4.

### 4.4 Pengurasan per jam — (3), (4)
```
Drain(h) = [ m_mental · (B_dasar + P_sirk(h)) + B_tugas(h) + P_bising(h) + w_lelah · F(h) ] · frac(h)  +  Layar(h)
Layar(h) = w_layar · I_layar · S / A_layar · clamp(A_layar − h, 0, 1)
frac(h)  = min(1, A − h)       (jam terakhir fase terjaga bisa pecahan)
```
- **P_sirk**: +1,5 pada 13.00–16.00 (dip_start 13, dip_len 3) dan +1,5 mulai 22.00 selama 6 jam. Rentang digeser chronotype: Morning −1, Normal 0, Night +2.
- **Layar**: durasi `S` dibagi rata dari bangun sampai lepas layar. `A_layar = min(rel(screenOff), A)`, boleh pecahan (16,5 untuk 07.00→23.30). Faktor clamp membuat jam terakhir hanya kena sebagian → total pengurasan layar tepat `w_layar × I_layar × S`.
- **Tugas**: bobot ringan 1,5 / sedang 3 / berat 5; tugas di jam yang sama **dijumlahkan**. Tugas tanpa jam atau di luar fase terjaga ditempatkan berurutan mulai `h = 1` pada jam yang belum berisi tugas; jika habis, ulang dari `h = 1` (`placeTasks`).
- **Bising**: berlaku 3 jam sejak pengecekan (Tenang 0 / Sedang 0,5 / Bising 1,5).
- **Lelah**: `w_lelah · F` berlaku 4 jam sejak scan, `F` = Indeks Kelelahan 0–100.

### 4.5 Efek kafein & pemulihan — (5)
```
Boost_kafein(h) = min(cap_kafein, w_kafein · C(h), rasio_kafein · Drain(h))     = min(4, 0.02·C, 0.6·Drain)
R(h) = min(Σ sesi di jam h, R_harian_max − R_terpakai)                          R_harian_max = 20
```
Kafein hanya menutupi sebagian kelelahan. `R(h)` = `energy_boost` protokol CMS (4–6%, mengacu efek kecil–sedang jeda mikro Albulescu dkk. 2022 *PLOS ONE* agar selalu di bawah tidur siang 20 menit `+8%`) atau power nap `0,4 × menit` (maks 12).
Beberapa sesi di jam yang sama dijumlahkan; total pemulihan dibatasi 20%/hari, dan bonus efektif tiap sesi mempertimbangkan jam bangun, jarak antar sesi (< 20 menit = 0%, 20–60 menit = 50%, ≥ 60 menit = 100%, protokol sama berturut-turut tambahan ×0,5), serta mode manual tanpa sensor (×0,5).

### 4.6 Rumus utama (fase terjaga) — (6)
```
E(h+1) = clamp( E(h) − Drain(h) + Boost_kafein(h) + R(h), 0, 100 )
```
Rekursif: mengubah satu input menggeser kurva di jam-jam sesudahnya.

### 4.7 Fase tidur — (7)
```
q(h)     = 1 − min(q_max_turun, C(h) / q_min_kafein)          = 1 − min(0.6, C/300)
E(h+1)   = clamp( E(h) + R_tidur · q(h), 0, 100 )              R_tidur = 12.5
```
Penuh setelah 8 jam dari nol. Grafik menampilkan fase ini sebagai area abu-abu "Tidur".

### 4.8 Zona energi & batas kopi — (8)
| Zona | Rentang | Arti |
|---|---|---|
| Puncak (Peak Focus) | 70–100 | Waktu terbaik untuk tugas berat |
| Stabil | 40–69 | Cocok untuk tugas sedang |
| Rendah | 25–39 | Tugas ringan atau jeda |
| Kritis (rawan burnout) | < 25 | Disarankan pemulihan; AI tidak menempatkan tugas di sini |

```
t_cut = ( bedTime − H_ef · max(0, log2(M / 50)) ) mod 24
```
Jam terakhir minum `M` mg agar sisa saat tidur ≤ 50 mg. 100 mg & H = 5 → 5 jam sebelum tidur. `max(0, …)` mencegah
minuman ≤ 50 mg menghasilkan batas setelah jam tidur. Indikator utama & notifikasi FR-36 memakai acuan **100 mg**.

### 4.9 Skor kesiapan tidur — (9), (10)
```
S_tidur = clamp( 100 − w_kt · C_tidur − P_layar, 0, 100 )          w_kt = 0.3
t_off   = max(0, A − rel(screenOff)) · 60   (menit)
P_layar = 0 jika t_off ≥ 60;  10 jika 30 ≤ t_off < 60;  20 jika t_off < 30
```
`C_tidur` = kadar kafein pada jam tidur. `t_off` dihitung relatif terhadap jam bangun → lepas layar **setelah** target tidur
(tidur 23.00, layar 23.30) menghasilkan 0 menit (penalti maksimal), **bukan** 1.410 menit akibat wrap-around.
Jam lepas layar diinput kelipatan 15 menit.

### 4.10 Simulator What-If (`applyWhatIf`)
Tiga slider membuat **salinan** input lalu dihitung ulang tanpa menimpa data asli:
1. **Jam kopi terakhir**: memindahkan entri kafein terakhir, atau menghapusnya ("tanpa kopi").
2. **Power nap 0–30 menit**: ditempatkan di jam pertama berzona Rendah/Kritis sebelum 16.00, atau 13.00 jika tidak ada. Boost `min(12, 0,4 × menit)`.
3. **Jam lepas layar**: mengubah `P_layar` dan memotong durasi layar proporsional `S' = S × A'_layar / A_layar`.

Kurva hasil = garis putus-putus, plus selisih skor tidur & energi saat tidur.

### 4.11 Konstanta bawaan (Tabel 7)
| Simbol | Arti | Nilai awal | Diubah di |
|---|---|---|---|
| k_tidur; D_target | Penalti per jam kurang tidur; target tidur | 10; 8 jam | app_config; profil |
| B_dasar | Pengurasan dasar tubuh per jam | 2,5 | app_config |
| P_sirk | Penalti 13–15 & setelah 22 (digeser chronotype) | 1,5 | app_config |
| m_mental | Pengali Baik / Biasa / Tertekan | 1,0 / 1,05 / 1,2 | app_config |
| w_layar; I_layar | Bobot layar; intensitas rendah / sedang / tinggi | 1,0; 0,5 / 1,0 / 1,5 | app_config |
| B_tugas | Bobot tugas ringan / sedang / berat | 1,5 / 3 / 5 | app_config |
| P_bising | Tenang / Sedang / Bising selama 3 jam | 0 / 0,5 / 1,5 | app_config |
| w_lelah | Bobot Indeks Kelelahan selama 4 jam | 0,02 | app_config |
| H; s_k | Waktu paruh kafein; sensitivitas rendah/normal/tinggi | 5 jam; 0,8 / 1,0 / 1,4 | app_config; profil |
| Batas kafein | Maks/jam; koefisien; rasio thd Drain | 4; 0,02; 0,6 | app_config |
| R | Bonus protokol; power nap; batas harian | 4–6; 0,4/menit (maks 12); 20 | CMS; app_config |
| R_tidur | Pengisian per jam tidur | 12,5 | app_config |
| Zona | Batas Puncak / Stabil / Rendah | 70 / 40 / 25 | app_config |

Nama kunci persis ada di `DEFAULT_CONSTANTS` (engine.ts) dan `app_config.engine_constants` (schema.sql).

### 4.12 Contoh perhitungan — data uji (Tabel 8)
Preset **"Begadang & Ngopi Sore"**: bangun 07.00, tidur 5 jam, target tidur 00.00, layar 10 jam intensitas tinggi
dilepas 23.30, mental Biasa, kopi 150 mg pukul 08.00 & 16.00, Indeks Kelelahan 64 pukul 08.00, ruangan Bising pukul 13.00,
tugas berat (09.00, 13.00), sedang (10.00, 15.00), ringan (11.00, 19.00).

| Jam | E awal | Drain | Boost | Kafein (mg) | Zona |
|---|---|---|---|---|---|
| 07.00 | 70,0 | 3,53 | 0,00 | 0 | Puncak |
| 08.00 | 66,5 | 4,81 | 1,50 | 75 | Stabil |
| 09.00 | 63,2 | 9,81 | 2,61 | 131 | Stabil |
| 10.00 | 55,9 | 7,81 | 2,27 | 114 | Stabil |
| 11.00 | 50,4 | 6,31 | 1,98 | 99 | Stabil |
| 12.00 | 46,1 | 3,53 | 1,72 | 86 | Stabil |
| 13.00 | 44,3 | 11,61 | 1,50 | 75 | Stabil |
| 14.00 | 34,2 | 6,61 | 1,31 | 65 | Rendah |
| 15.00 | 28,9 | 9,61 | 1,14 | 57 | Rendah |
| 16.00 | 20,4 | 3,53 | 2,12 | 124 | Kritis |
| 17.00 | 19,0 | 3,53 | 2,12 | 174 | Kritis |
| 18.00 | 17,6 | 3,53 | 2,12 | 151 | Kritis |
| 19.00 | 16,1 | 5,03 | 2,63 | 132 | Kritis |
| 20.00 | 13,7 | 3,53 | 2,12 | 115 | Kritis |
| 21.00 | 12,3 | 3,53 | 1,99 | 100 | Kritis |
| 22.00 | 10,8 | 5,11 | 1,74 | 87 | Kritis |
| 23.00 | 7,4 | 4,65 | 1,51 | 76 | Kritis |
| 00.00 (tidur) | 4,3 | – | – | 66 | Kritis |

Hasil: Kritis sejak 16.00, sisa **4,3%** saat tidur, skor tidur **70** (sisa kafein 66 mg, layar dilepas 30 menit sebelum tidur).
**What-If** (kopi kedua ke 13.00, nap 20 menit pukul 14.00, layar dilepas 22.00) → energi saat tidur **17,6%**, skor tidur **85**.
Pembanding **"Ritme Ideal"** (tidur 8 jam, kopi 100 mg pukul 09.00, layar 6 jam) → **60,9%**, skor tidur **95**.

Kasus tepi di fixture: `layar_setelah_tidur`, `kafein_ringan`, `jam_bentrok_dan_tanpa_jam`, `profil_personal`.

---

## 5. Spesifikasi Sensor Lokal

### 5.1 Indeks Kelelahan dari kamera — (11)
Scan **10 detik**, 5–10 fps. Blendshape MediaPipe dirata-ratakan mata kiri & kanan, lalu digabung menjadi `F` (0–100)
dari komponen berikut (bobot dikalibrasi H2 lewat panel debug — rumus berbobot ada di PDF hal. 9):
- `K` laju kedip ternormalisasi = `min(1, max(0, (n − 15) / 15))`, `n` kedipan/menit (1 kedipan = eyeBlink naik > 0,5 lalu turun).
- `s` rata-rata `eyeSquint`, `b` rata-rata `browDown`.
- `Y` proporsi frame dengan `jawOpen > 0,6` (menguap).
- `P` PERCLOS = proporsi frame dengan `eyeBlink > 0,7`.

Scan sah jika wajah terdeteksi pada ≥ 70% frame; jika tidak, minta ulang.

### 5.2 Kebisingan ruangan — (12)
Mikrofon browser tidak terkalibrasi → yang terukur **dBFS** (selalu negatif), bukan dB ruangan. Tampilkan kategori saja:
**Tenang** < −50 dBFS, **Sedang** −50 s/d −35, **Bising** > −35 (dikalibrasi H2). Buka mikrofon dengan
`echoCancellation`, `noiseSuppression`, `autoGainControl` = **false**. Ukur 5 detik, pakai **median** nilai per 100 ms.

### 5.3 Verifikasi sesi pemulihan
| Jenis | Sensor | Langkah selesai jika |
|---|---|---|
| Peregangan leher (`+5%`) | Kamera (pose kepala) | Yaw/pitch dari matriks transformasi wajah > 20° ke arah diminta, bertahan 3 detik |
| Senam mata (`+4%`) | Kamera (blendshape) | `eyeLookOut`/`eyeLookUp` sesuai arah > 0,5 selama 2 detik |
| Napas kotak (`+5%`) | Mikrofon | Hembusan berkelanjutan ≥ 10 dB di atas baseline selama ≥ 1,5 detik tanpa putus > 300 ms (lonjakan singkat seperti tepukan/kata tidak dihitung) |
| Regangkan badan (`+6%`) | Kamera (`PoseLandmarker`) | Tangan ke atas (`arms_up`), condong kanan/kiri ≥ 15° (`side_bend`), dan 5× angkat bahu (`shoulder_shrug_reps`) |
| Semua jenis tanpa sensor | Timer (mode manual) | Hitung mundur selesai; bonus setengah (×0,5, dibulatkan) karena tanpa verifikasi sensor |

Jika wajah atau badan hilang dari kamera lebih dari 2 detik pada langkah kamera, hitungan *hold* di-reset ke 0. Besaran bonus 4–6% (di bawah tidur siang 20 menit `+8%`) dengan batas harian 20% dan jeda 20/60 menit mengacu pada temuan efek kecil–sedang jeda mikro terhadap *vigor* dan kelelahan (Albulescu dkk., 2022, *PLOS ONE*). Langkah per protokol didefinisikan di `cms_recovery_protocols.steps` (lihat seed di `schema.sql`).

### 5.4 Siklus hidup izin & perangkat
Urutan wajib: **modal privasi (FR-10) → dialog izin browser → sesi → `track.stop()`** untuk semua track saat selesai,
dibatalkan, atau halaman ditinggalkan. Model MediaPipe & WASM disimpan di `/public` dan dimuat **lazy** (saat scan pertama).
Izin ditolak / tanpa perangkat → langsung mode manual (FR-15) tanpa pesan error.

### 5.5 Cek berkala Mode kerja (tambahan 15 Des, FR-49)
Pengguna menyalakan **Mode kerja** secara sadar (sesi 25/50 menit). Kamera **tidak** menyala terus:
- Setiap **interval** (bawaan 25 menit, pilihan 15/25/50) dijalankan **cek 10 detik** dengan pipeline 5.1 yang sama, lalu
  `track.stop()`. Di antara cek, kamera & mikrofon mati. Indikator "Mode kerja aktif · cek berikutnya 12.40" selalu terlihat.
- Yang dibaca, semuanya dari FaceLandmarker yang sudah ada (tanpa model baru):
  - Indeks Kelelahan `F` (5.1).
  - **Kepala menunduk**: median `pitch` > 20° selama ≥ 60% frame (dari matriks transformasi wajah, `extractHeadAngles`).
  - **Terlalu dekat layar**: lebar wajah (jarak landmark pipi kiri–kanan) > 45% lebar frame selama ≥ 60% frame.
  - Opsional bising 5 detik (5.2) bila mikrofon diizinkan.
- Hasil hanya angka/kategori, disimpan lokal seperti scan biasa (memperbarui `fatigue_score`, `noise_category`).
- Pemicu notifikasi (FR-36 + FR-49): `F ≥ 60`, atau kepala menunduk, atau terlalu dekat → "Waktunya jeda 30 detik" dengan
  tombol ke `/recovery`. Maks satu notifikasi per cek; tidak ada suara bawaan.
- Tab tersembunyi: cek tetap terjadwal; kamera hanya dibuka saat tab terlihat (kalau tersembunyi, cek ditunda sampai tab
  kembali dan notifikasi "Cek kondisi tertunda" dikirim sekali). Mode kerja berhenti otomatis setelah sesi berakhir.
- Ini proksi kasar postur, bukan penilaian postur medis; teks UI menyebutnya "kepala menunduk" dan "terlalu dekat layar".

---

## 6. Kebutuhan Fungsional

P0 wajib untuk demo; P1 jika semua P0 hari itu lulus; P2 hanya jika masih ada waktu sebelum code freeze.
Hari: H1 = 14 Des … H4 = 17 Des. Total 45 FR: 27 P0, 12 P1, 6 P2.

### Modul 1 — Akun, Mode Tamu, RBAC
| ID | Fitur | Deskripsi | Prio | Hari |
|---|---|---|---|---|
| FR-01 | Mode Tamu (local-first) | Semua fitur user tanpa login; data di localStorage dengan struktur sama dengan `daily_logs` & `tasks` | P0 | H1 |
| FR-02 | Registrasi & Login | Email + password via Supabase Auth (konfirmasi email dimatikan) | P0 | H3 |
| FR-03 | Kontrol Akses (RBAC) | Peran user / demo_admin / admin. `/admin` dijaga middleware; tiap API admin cek peran di server + RLS | P0 | H3 |
| FR-04 | Akun Demo Juri | Tombol "Masuk sebagai Juri" → akun demo_admin, lihat semua panel admin, semua tulis ditolak | P0 | H3 |
| FR-45 | Cloud Sync Data Tamu | Login pertama: data localStorage diunggah & digabung per tanggal; konflik → `updated_at` terbaru | P1 | H3 |

### Modul 2 — Input Rutinitas, Tugas, Profil
| ID | Fitur | Deskripsi | Prio | Hari |
|---|---|---|---|---|
| FR-05 | Check-in Rutinitas Harian | Jam bangun, durasi tidur (3–10), durasi & intensitas layar, target jam tidur, jam lepas layar (kelipatan 15 menit), kondisi mental | P0 | H1 |
| FR-06 | Pencatat Kafein | Tambah/hapus dari preset CMS atau mg manual + jam minum; tampilkan kadar kafein saat ini | P0 | H1 |
| FR-07 | Manajemen Tugas | CRUD tugas beban Ringan/Sedang/Berat + jam opsional; centang selesai | P0 | H1 |
| FR-08 | Micro-Journal | Maks 280 karakter; dikirim ke AI hanya jika sakelar "Sertakan jurnal" aktif | P1 | H3 |
| FR-09 | Profil Biologis | Chronotype, sensitivitas kafein, target tidur → konstanta personal | P1 | H3 |

### Modul 3 — Sensor Multimodal Lokal
| ID | Fitur | Deskripsi | Prio | Hari |
|---|---|---|---|---|
| FR-10 | Modal Izin Transparan | Penjelasan privasi sebelum dialog izin browser + tombol langsung ke mode manual | P0 | H2 |
| FR-11 | Scan Kelelahan 10 Detik | FaceLandmarker → Indeks Kelelahan (5.1) | P0 | H2 |
| FR-12 | Overlay Landmark & Kontrol Privasi | Titik wajah real-time, tombol sembunyikan video, kamera mati otomatis | P1 | H2 |
| FR-13 | Pemulihan Terpandu 30 Detik | Protokol CMS diverifikasi kamera/mic/timer (5.3); boost sesuai CMS, batas 40%/hari | P0 | H2 |
| FR-14 | Cek Kebisingan 5 Detik | dBFS → Tenang/Sedang/Bising (5.2) | P0 | H2 |
| FR-15 | Mode Tanpa Sensor | Slider "Seberapa lelah?" 0–100, pilihan kategori bising, pemulihan berbasis timer | P0 | H2 |
| FR-16 | Latihan Napas Interaktif | Hembusan ke mic menggerakkan animasi lingkaran napas | P1 | H2 |
| FR-17 | Generator Ambient Sound | Brown noise & hujan lembut via Web Audio, kontrol putar & volume | P1 | H4 |
| FR-18 | Dikte Suara | Isi tugas/jurnal via Web Speech API; sembunyikan jika tak didukung | P2 | – |
| FR-19 | Panel Debug Kalibrasi | Blendshape, sudut kepala, dBFS, waktu hitung kurva; hanya dengan `?debug=1` | P1 | H2 |

### Modul 4 — Mesin Energi & What-If
| ID | Fitur | Deskripsi | Prio | Hari |
|---|---|---|---|---|
| FR-20 | Grafik Baterai 24 Jam | Kurva per jam (bagian 4) + area fase tidur | P0 | H1 |
| FR-21 | Zona, Batas Kopi, Skor Tidur | Penanda zona, `t_cut`, sisa kafein saat tidur, Skor Kesiapan Tidur | P0 | H1 |
| FR-22 | Simulator What-If | Tiga slider (4.10) → kurva pembanding tanpa menimpa data asli | P0 | H1 |
| FR-23 | Preset Skenario 1-Klik | Begadang & Ngopi Sore, Hari Kerja Padat, Ritme Ideal dari CMS + salinan lokal cadangan | P0 | H1 |
| FR-24 | Rincian Faktor per Jam | Tooltip kontribusi faktor (layar, tugas, kafein, bising, lelah) | P1 | H4 |

### Modul 5 — Hybrid AI & Gateway Privasi
| ID | Fitur | Deskripsi | Prio | Hari |
|---|---|---|---|---|
| FR-25 | AI Auto-Scheduler | Kirim tugas + ringkasan kurva ke LLM, terima JSON jadwal per jam & tugas digeser ke besok | P0 | H3 |
| FR-26 | AI Sintesis Multimodal | Metrik sensor, tidur, kafein, jurnal (jika diizinkan) → satu kartu rekomendasi 2–3 kalimat | P0 | H3 |
| FR-27 | AI Pola Mingguan | 3 pola pemicu penurunan energi dari 7 hari + 1 saran eksperimen | P1 | H3 |
| FR-28 | Fallback Lokal Otomatis | AI gagal / > 5 detik / kuota / output tidak valid → algoritma lokal (8.3) tanpa error | P0 | H3 |
| FR-29 | Gateway AI Aman | API key hanya di server, minimasi data, rate limit, Zod input & output | P0 | H3 |

### Modul 6 — Riwayat, Dashboard, Utilitas
| ID | Fitur | Deskripsi | Prio | Hari |
|---|---|---|---|---|
| FR-30 | Riwayat Harian & Arsip | Daftar/kalender check-in, filter 7/30 hari/kustom, detail kurva, tugas, jurnal | P1 | H3 |
| FR-31 | Dashboard Analitik 7 Hari | Tren energi rata-rata, jumlah sesi pemulihan, tidur vs layar, faktor penguras dominan | P0 | H3 |
| FR-32 | Mode Demo 1-Klik & Reset | Isi 7 hari riwayat realistis & **deterministik**, plus tombol reset | P0 | H1 |
| FR-33 | Ekspor CSV | Riwayat, kafein, tugas | P1 | H4 |
| FR-34 | Ekspor Laporan PDF | Ringkasan grafik, skor, insight AI | P2 | – |
| FR-35 | Tema Adaptif Circadian | Tema gelap hangat otomatis setelah jam lepas layar | P2 | – |
| FR-36 | Notifikasi Titik Kritis | Pengingat batas kopi, 30 menit sebelum masuk zona Kehabisan, dan waktunya lepas layar via Notification API (iOS hanya PWA); izin diminta setelah penjelasan | P1 (naik 15 Des) | H4 |

### Modul 7 — Wellbeing CMS & Panel Admin
| ID | Fitur | Deskripsi | Prio | Hari |
|---|---|---|---|---|
| FR-37 | Wellbeing CMS | CRUD protokol pemulihan, katalog kafein, skenario preset, kartu saran per zona | P0 | H3 |
| FR-38 | Konfigurasi Konstanta Mesin | Ubah konstanta Tabel 7 tanpa redeploy, dengan validasi rentang | P1 | H4 |
| FR-39 | Log Telemetri AI | Tabel berfilter: waktu, fitur, latensi, status SUCCESS / FALLBACK_LOCAL + alasan | P0 | H3 |
| FR-40 | Audit Log & Manajemen User | Log INFO/WARN/ERROR + ekspor, statistik anonim, ubah peran | P2 | – |

### Modul 8 — Transparansi & Kontrol Pengguna
| ID | Fitur | Deskripsi | Prio | Hari |
|---|---|---|---|---|
| FR-41 | Badge Status Sistem | `Edge ML: Lokal`, `AI: Online/Fallback`, `Sync: Aktif/Lokal` | P0 | H4 |
| FR-42 | Kontrol Hapus Data | Hapus semua data lokal; akun login juga hapus data cloud & akun, dengan konfirmasi | P0 | H3 |
| FR-43 | Disclaimer & Halaman Privasi | Bukan alat medis + penjelasan data yang keluar dari perangkat | P0 | H4 |
| FR-44 | PWA Installable | Manifest + service worker; simulator bisa dibuka luring | P2 | – |

### Modul 9 — Kejelasan & fitur hidup (tambahan 15 Des, lihat DECISIONS)
Ditambahkan setelah uji pengguna: produk terasa membingungkan, data terlihat karangan, dasar ilmiah tidak terlihat,
dan aplikasi terasa statis.

| ID | Fitur | Deskripsi | Prio | Hari |
|---|---|---|---|---|
| FR-46 | Onboarding 30 Detik | Kunjungan pertama: 3 pertanyaan (jam bangun, tidur semalam, sudah ngopi?) → baterai dibangun dari jawaban. Tanpa nilai karangan; data contoh selalu berlabel "Data contoh" | P0 | H4 |
| FR-47 | Dasar Ilmiah Terlihat | Halaman `/cara-kerja` + bagian ringkas di landing: rumus dalam bahasa biasa, tabel faktor → sumber (4.0), pernyataan jujur bobot = perkiraan; tombol "Kenapa?" di tiap faktor | P0 | H4 |
| FR-48 | Energi Sekarang (live) | Persen energi saat ini diinterpolasi per menit dari kurva, penunjuk "Sekarang" bergerak, zona berganti otomatis; tab judul menampilkan persen | P1 | H4 |
| FR-49 | Mode Kerja | Sesi kerja 25/50 menit dengan cek kamera 10 detik berkala (lelah, kepala menunduk, terlalu dekat layar), kamera mati di antara cek, notifikasi jeda (5.5) | P1 | H4 |

---

## 7. Kriteria Penerimaan P0
Checklist ini dipakai pada 17 Desember. Lacak statusnya di [docs/PROGRESS.md](docs/PROGRESS.md).

| ID | Diterima jika |
|---|---|
| FR-01 | Dibuka di jendela penyamaran langsung bisa dipakai; data tetap ada setelah reload |
| FR-02 | Daftar email baru langsung bisa login tanpa verifikasi; baris `profiles` terbentuk otomatis dengan peran user |
| FR-03 | User yang membuka `/admin` dialihkan; `/api/admin/*` dengan token user → 403 |
| FR-04 | Akun juri bisa membuka semua tab admin, tetapi simpan perubahan CMS/peran ditolak |
| FR-05 | Semua input tervalidasi Zod; tidur di luar 3–10 jam ditolak dengan pesan jelas |
| FR-06 | Menambah kopi pukul 16.00 langsung menaikkan sisa kafein saat tidur di indikator |
| FR-07 | Tugas bisa ditambah, diubah, dihapus, dicentang; perubahan beban langsung mengubah kurva |
| FR-10 | Dialog izin browser tidak pernah muncul sebelum modal privasi disetujui |
| FR-11 | Scan selesai dalam 10 detik, menghasilkan F 0–100, lampu kamera mati setelah selesai |
| FR-13 | Langkah tidak lanjut sebelum terverifikasi; bonus tidak melewati 40%/hari |
| FR-14 | Kategori berubah dari Tenang ke Bising saat diuji musik keras di dekat perangkat |
| FR-15 | Dengan izin kamera & mic ditolak, seluruh alur tetap bisa diselesaikan |
| FR-20 | Kurva skenario contoh identik dengan Tabel 8 (unit test lulus) |
| FR-21 | `t_cut` dan `S_tidur` sesuai rumus (8) & (9) untuk tiga preset |
| FR-22 | Menggeser slider memperbarui kurva pembanding < 16 ms tanpa mengubah data asli |
| FR-23 | Tiap preset mengisi input & grafik dalam satu klik, juga saat CMS tidak dapat diakses |
| FR-25 | Semua tugas muncul tepat sekali (terjadwal atau digeser); tidak ada tugas berat di zona Kritis |
| FR-26 | Kartu berisi headline, rekomendasi 2–3 kalimat, dan satu tombol aksi yang berfungsi |
| FR-28 | Dengan API key dikosongkan, kartu AI tetap muncul berlabel "Fallback" dan log mencatat FALLBACK_LOCAL |
| FR-29 | Request ke-11 dalam satu menit dari IP sama → 429; API key tidak ada di bundle klien |
| FR-31 | Setelah Mode Demo, dashboard menampilkan 7 titik tren dan faktor dominan |
| FR-32 | Mode Demo selalu menghasilkan data yang sama; Reset mengosongkan semua data lokal |
| FR-37 | Protokol yang dinonaktifkan admin hilang dari `/recovery` setelah reload |
| FR-39 | Setiap panggilan AI tercatat dengan latensi & status; filter per status berfungsi |
| FR-41 | Badge berubah ke "AI: Fallback" saat panggilan terakhir memakai fallback |
| FR-42 | Setelah hapus data, login ulang dengan akun sama gagal dan tidak ada baris tersisa |
| FR-43 | Disclaimer terlihat di halaman utama (footer) dan di modal izin sensor |
| FR-46 | Di jendela penyamaran, `/hari-ini` tidak menampilkan angka energi sebelum 3 pertanyaan dijawab atau "Pakai contoh hari" dipilih; data contoh selalu berlabel |
| FR-47 | `/cara-kerja` menampilkan tiap faktor dengan sumbernya; landing menautkan ke sana; tiap faktor di simulator punya "Kenapa?" |
| FR-36 | Dengan izin diberikan, notifikasi batas kopi muncul tepat di `t_cut`; tanpa izin, aplikasi tetap berjalan tanpa error |
| FR-48 | Persen "sekarang" berubah tanpa reload saat jam berganti; berhenti saat tab tersembunyi |
| FR-49 | Selama Mode kerja, lampu kamera hanya menyala ±10 detik per interval; menunduk > 20° memicu notifikasi jeda; menghentikan mode mematikan semua track |

---

## 8. Hybrid AI

### 8.1 Alur satu panggilan AI
1. Cek rate limit.
2. Validasi input dengan Zod.
3. Panggil Gemini dengan structured output (`responseSchema`) dan timeout 5 detik via `AbortController`.
4. Validasi output dengan Zod + aturan logika (mis. ID tugas harus ada di input).
5. Jika langkah 3 atau 4 gagal → jalankan algoritma lokal.
6. Catat ke `system_logs`.

Klien **selalu** menerima HTTP 200 dengan field `source: "ai" | "fallback"`, kecuali input tidak valid (400) atau rate limit (429).

### 8.2 Contoh kontrak — `POST /api/ai/schedule`
```jsonc
// Input (tersanitasi: hanya angka dan judul tugas)
{ "energyProfile": { "wakeHour": 7, "bedHour": 0, "curve": [70, 66, 63, ...],
                     "peakHours": [7], "criticalHours": [16, 17, 18] },
  "sensorMetrics": { "fatigueScore": 64, "noiseCategory": "Bising" },
  "tasks": [ { "id": "t1", "title": "Finalisasi laporan proyek", "load": "heavy" },
             { "id": "t2", "title": "Balas pesan koordinasi tim", "load": "light" } ] }

// Output yang lolos validasi
{ "source": "ai",
  "scheduledTasks": [ { "id": "t1", "hour": 8, "reason": "Energi masih tinggi sebelum siang" } ],
  "deferredTasks":  [ { "id": "t2", "reason": "Sisa energi sore sudah di zona Kritis" } ],
  "note": "Pertimbangkan power nap 20 menit sebelum pukul 14.00" }
```
**Aturan validasi output:**
- Penjadwal: setiap ID input muncul **tepat sekali** di `scheduledTasks` atau `deferredTasks`; jam dalam fase terjaga dan tidak dipakai dua tugas; `reason` ≤ 120 karakter.
- Insight: `headline` ≤ 60, `recommendation` ≤ 240, `suggestedAction` ∈ `recovery | caffeine_cutoff | screen_off | reschedule | nap`.
- Pola mingguan: tepat 3 pola dan 1 eksperimen.

### 8.3 Algoritma fallback lokal
| Fitur | Langkah |
|---|---|
| Auto-Scheduler | Hitung kurva tanpa tugas, urutkan jam terjaga dari energi tertinggi. Tempatkan berat dulu di jam Puncak/Stabil kosong, lalu sedang di Stabil, lalu ringan di sisa. Satu tugas per jam; tidak ada tugas berat dalam 2 jam sebelum tidur. Setelah tiap penempatan kurva dihitung ulang; jika menyentuh Kritis sebelum jam lepas layar, tugas terakhir yang ditempatkan digeser ke besok. |
| Sintesis insight | Cari faktor pengurasan terbesar hari itu (kurang tidur, layar, tugas, kafein sore, bising, lelah), ambil template `cms_energy_tips` sesuai faktor & zona, isi angkanya. |
| Pola mingguan | Bagi 7 hari menjadi kelompok di atas & di bawah median energi rata-rata. Tiga faktor dengan selisih rata-rata terbesar jadi pola; eksperimen dari template faktor teratas. |

### 8.4 Keamanan prompt
Judul tugas & jurnal adalah teks bebas (risiko prompt injection). Mitigasi: instruksi sistem tetap dan **tidak digabung**
dengan teks pengguna; data pengguna dikirim sebagai field JSON yang ditandai sebagai data; model tanpa akses tool;
output dibatasi skema; teks AI ditampilkan sebagai teks biasa (bukan HTML) untuk mencegah XSS.

---

## 9. Spesifikasi API

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| POST | `/api/ai/schedule` | Publik, rate limit | Auto-Scheduler (FR-25) |
| POST | `/api/ai/insight` | Publik, rate limit | Sintesis insight (FR-26); `journalText` opsional |
| POST | `/api/ai/weekly-pattern` | Publik, rate limit | Pola 7 hari (FR-27) |
| GET | `/api/cms/public` | Publik, cache 60 detik | Protokol aktif, katalog kafein, skenario, kartu saran, konstanta |
| GET, POST | `/api/logs/daily` | User | Ambil riwayat per rentang tanggal; upsert log harian per tanggal |
| DELETE | `/api/user/data` | User | Hapus tasks, daily_logs, profiles, lalu akun auth (FR-42) |
| GET, POST, PATCH, DELETE | `/api/admin/cms/[resource]` | Admin (demo_admin: GET) | CRUD tabel CMS & app_config; tiap perubahan dicatat sebagai audit |
| GET | `/api/admin/logs` | Admin, demo_admin | Log dengan filter category, level, status, search, paginasi |
| GET, PATCH | `/api/admin/users` | Admin (demo_admin: GET) | Daftar pengguna (email disamarkan untuk demo_admin) & ubah peran |

- **Rate limit AI**: 10 req/menit/IP + batas harian global di `app_config` (bawaan 500). Dihitung dari `system_logs`
  berdasarkan `ip_hash` (SHA-256 IP + salt), karena memori serverless Vercel tidak bertahan antarpermintaan.
- **Format error seragam**: `{ "error": { "code": "RATE_LIMITED", "message": "..." } }`.
- **API browser**: `getUserMedia` (wajib HTTPS), MediaPipe FaceLandmarker, `AudioContext` + `AnalyserNode` + `AudioBuffer`,
  serta Notification API & SpeechRecognition (P2).

---

## 10. Skema Basis Data dan Kebijakan Keamanan

9 tabel di Supabase PostgreSQL, RLS aktif di semua tabel. Implementasi lengkap: [supabase/schema.sql](supabase/schema.sql).

| Tabel | Kolom utama | Kebijakan RLS |
|---|---|---|
| `profiles` | id (FK auth.users), email, full_name, role (`user`/`demo_admin`/`admin`), chronotype, caffeine_sensitivity, target_sleep_hours | User baca & ubah barisnya; perubahan `role` diblokir trigger. Admin & demo_admin baca semua |
| `daily_logs` | user_id, log_date, wake_hour, sleep_hours, screen_hours, screen_intensity, target_bedtime, screen_off_time, mental_state, caffeine_entries (jsonb), recovery_entries (jsonb), fatigue_score/time, noise_category/time, recovery_count, avg_energy, sleep_readiness, journal_text (≤ 280), ai_insight (jsonb); unik (user_id, log_date) | CRUD hanya pemilik. Admin hanya lihat agregat anonim via RPC `admin_daily_stats` |
| `tasks` | user_id, log_date, title, mental_load, scheduled_hour, is_completed, is_deferred, updated_at | CRUD hanya pemilik |
| `cms_recovery_protocols` | title, category (neck/eye/breathing), sensor_type (camera/mic/timer), duration_sec, energy_boost, steps (jsonb), is_active | Publik SELECT baris aktif; admin semua |
| `cms_caffeine_presets` | name, caffeine_mg, icon_name, is_active, sort_order | idem |
| `cms_scenarios` | slug, name, description, payload (jsonb = EngineInput), is_active, sort_order | idem |
| `cms_energy_tips` | zone, factor, template (≤ 240), action, is_active | idem |
| `app_config` | key, value (jsonb), description, updated_by | Publik SELECT; admin INSERT & UPDATE |
| `system_logs` | category (ai/audit/error), level, action, actor_id, ip_hash, latency_ms, status, metadata (jsonb **tanpa teks bebas**) | INSERT hanya server (service role); SELECT admin & demo_admin |

Catatan penting:
- RLS per baris tidak bisa melarang satu kolom → kolom `role` dijaga **trigger `guard_role`**. Pengecualian `current_user`
  memungkinkan admin pertama ditetapkan dari SQL Editor (berjalan sebagai `postgres`).
- Cek peran memakai fungsi `security definer` (`app_role`, `is_admin`, `is_admin_viewer`) untuk menghindari infinite recursion.
- Semua tabel ber-`updated_at` punya trigger otomatis; tabel CMS punya kolom unik agar seed bisa dijalankan ulang.
- Baris `profiles` dibuat otomatis oleh trigger pada `auth.users` dengan peran `user`.
- Hapus akun (FR-42) memakai `auth.admin.deleteUser` di server dengan service role key.
- Seed: 6 preset kafein, 4 protokol pemulihan, 3 skenario, 8 kartu saran, `app_config` (konstanta mesin, rate limit 10, daily cap 500, timeout 5000 ms).

---

## 11. Kebutuhan Non-Fungsional

| Kategori | Kebutuhan | Verifikasi |
|---|---|---|
| Performa | FCP < 2 detik di 4G; update What-If < 16 ms; MediaPipe dimuat lazy | Lighthouse mobile; panel debug |
| Responsif | Rapi dari 360 px sampai 1440 px | DevTools & dua ponsel asli |
| Keandalan | Timeout AI 5 detik lalu fallback; simulator jalan tanpa jaringan | Uji key kosong; mode offline DevTools |
| Privasi | Tidak ada media ke server; jurnal opt-in; log tanpa teks bebas; `track.stop()` setelah sesi | Tab Network; isi system_logs |
| Keamanan | `GEMINI_API_KEY` & `SUPABASE_SERVICE_ROLE_KEY` hanya env server (tanpa `NEXT_PUBLIC_`); RLS semua tabel; rate limit; header CSP & `Permissions-Policy` (`camera=self`, `microphone=self`) | Cari key di bundle; tes RLS dua akun |
| Kompatibilitas | Chrome, Edge, Safari, Firefox terbaru desktop & ponsel; fitur tak didukung disembunyikan | Matriks uji H4 |
| Aksesibilitas | Kontras WCAG AA, slider bisa keyboard, ringkasan teks di bawah grafik, hormati `prefers-reduced-motion` | Lighthouse Accessibility |

---

## 12. Arsitektur Halaman dan Alur Pengguna

### 12.1 Rute halaman
| Rute | Isi utama |
|---|---|
| `/` (Simulator) | Badge status, tombol Mode Demo, panel check-in & kafein, grafik 24 jam + 3 slider What-If, daftar tugas + "Susun dengan AI", kartu insight, tombol cepat scan kamera / cek bising / pemulihan |
| `/recovery` | Protokol aktif dari CMS, sesi 30 detik terverifikasi, latihan napas, ambient sound |
| `/history` | Tren 7 hari, pola mingguan AI, arsip harian dengan filter tanggal, ekspor CSV |
| `/settings` | Profil biologis, sakelar jurnal untuk AI, notifikasi, tema, hapus data |
| `/privacy` | Disclaimer medis & penjelasan aliran data (3.2) |
| `/auth` | Login & daftar, tombol "Masuk sebagai Juri" |
| `/admin` | Dilindungi RBAC; tab Wellbeing CMS, Konstanta, Log AI, Pengguna |

### 12.2 Skenario demo juri (~3,5 menit)
| Waktu | Langkah | Fitur |
|---|---|---|
| 0:00 | Buka URL produksi, langsung masuk simulator tanpa login | FR-01, FR-41 |
| 0:15 | Mode Demo, lalu preset "Begadang & Ngopi Sore"; kurva jatuh ke Kritis | FR-32, FR-23, FR-20, FR-21 |
| 0:40 | Geser tiga slider What-If; kurva putus-putus naik, skor tidur 70 → 85 | FR-22 |
| 1:10 | Scan kelelahan 10 detik; modal privasi & kamera mati otomatis | FR-10, FR-11, FR-12 |
| 1:40 | Cek kebisingan 5 detik; kurva menyesuaikan | FR-14 |
| 1:55 | "Susun dengan AI"; jadwal muncul dengan badge AI Online | FR-25, FR-26 |
| 2:20 | Sesi pemulihan peregangan leher 30 detik, energi naik | FR-13 |
| 2:50 | Buka `/history` untuk tren & pola mingguan | FR-31, FR-27 |
| 3:10 | Masuk sebagai Juri, buka log AI berisi SUCCESS & FALLBACK_LOCAL | FR-04, FR-39, FR-28 |

---

## 13. Rencana Eksekusi 14–18 Desember 2026

Peran: **FE** (frontend & mesin energi), **ML** (sensor kamera & audio), **BE** (Supabase, API, AI, admin).
Jika tim < 3 orang, ML & FE digabung. Tenggat: **18 Des 2026 23.59 WIB** (target internal 20.00 WIB).

| Hari | FE | ML | BE | Titik cek akhir hari |
|---|---|---|---|---|
| H1 (14 Des) | Setup Next.js, Tailwind, shadcn, Zustand; engine.ts + unit test; grafik, What-If, preset, Mode Demo | Uji MediaPipe di URL HTTPS Vercel pada ponsel & laptop; prototipe scan | Proyek Supabase, schema.sql + RLS + seed CMS; deploy preview pertama | Unit test cocok Tabel 8; preview bisa dibuka di ponsel |
| H2 (15 Des) | `/recovery`; hasil sensor masuk ke mesin; mode manual | FR-10 s/d FR-16 & FR-19; kalibrasi ambang | `GET /api/cms/public`; kerangka `/api/ai` dengan fallback lokal lebih dulu | Kalibrasi di dua perangkat; izin ditolak tetap bisa demo |
| H3 (16 Des) | `/history`, dashboard, kartu AI, jurnal, profil | Bantu uji Safari iOS & Firefox; sesi napas | Gemini + Zod + rate limit + log; Auth, RBAC, `/admin` (CMS & Log AI); hapus data | Tes RLS dua akun; key tidak di bundle; fallback saat key kosong |
| H4 (17 Des) | Poles UI, badge, disclaimer, CSV, rincian faktor | Ambient sound; uji lintas perangkat | Konstanta di admin; deploy produksi; Lighthouse | Checklist bagian 7 lengkap; demo lancar di ponsel |
| H5 (18 Des) | Code freeze 12.00 WIB, hanya bug fix | Rekam video demo | README & formulir | Kumpulkan paling lambat 20.00 WIB |

### 13.1 Aturan memotong cakupan
P0 yang belum lulus di akhir hari pindah ke hari berikutnya; P1 hari itu dikorbankan duluan. Urutan pemotongan bila waktu kurang:
**semua P2 → FR-38 → FR-24 → FR-33 → FR-17 → FR-30 → FR-27 → FR-16 → FR-12 → FR-45 → FR-09 → FR-08**.
FR-02 (login) dan FR-04 (akun juri) **tidak boleh dipotong**. Setelah code freeze tidak ada fitur baru.

---

## 14. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Cakupan tidak selesai dalam 4 hari | Tinggi | Prioritas ketat, aturan 13.1, titik cek harian |
| MediaPipe lambat/bermasalah di Safari iOS | Sedang | Diuji sejak H1; model lokal & lazy; mode manual |
| Pengolahan audio browser mengacaukan pembacaan bising | Sedang | Constraint audio dimatikan; kategori relatif; kalibrasi H2 |
| Kuota/latensi Gemini saat penjurian | Sedang | Fallback lokal, rate limit, batas harian, cache hasil di klien 10 menit untuk input sama |
| Kesalahan RLS membocorkan data | Tinggi | Tes dua akun, service role hanya di server, review kebijakan H3 |
| Akun demo disalahgunakan | Sedang | demo_admin hanya baca; kredensial admin penuh tidak dipublikasikan |
| Klaim kesehatan dipertanyakan juri | Sedang | Disclaimer, konstanta transparan di admin, rincian faktor per jam |
| Deploy bermasalah di menit akhir | Tinggi | Deploy preview sejak H1, code freeze H5 12.00 |

---

## 15. Rencana Pengujian
- **Otomatis (Vitest)**: mesin energi (Tabel 8, tiga preset, empat kasus tepi via fixture), skema Zod, algoritma fallback (aturan 8.2 harus selalu terpenuhi).
- **Manual**: tes RLS dengan dua akun user + satu demo_admin; uji fallback dengan API key dikosongkan & timeout dipaksa;
  matriks perangkat Chrome Android, Safari iOS, Chrome & Firefox desktop. HITL dicatat pada checklist bagian 7.

---

## Lampiran

### A. Daftar istilah
| Istilah | Arti |
|---|---|
| PRD | Product Requirements Document |
| FR / NFR | Functional / Non-Functional Requirement |
| P0, P1, P2 | Prioritas wajib, penguat, bonus |
| RBAC | Role-Based Access Control |
| RLS | Row Level Security (akses per baris di PostgreSQL) |
| Edge ML | Model ML yang berjalan di perangkat pengguna |
| Blendshape | Skor 0–1 MediaPipe untuk gerakan otot wajah tertentu |
| PERCLOS | Persentase waktu mata hampir tertutup, indikator kantuk |
| dBFS | Desibel relatif terhadap batas maksimal sinyal digital |
| LLM | Large Language Model (di sini Gemini) |
| Fallback | Jalur cadangan otomatis saat jalur utama gagal |
| Rate limit | Pembatasan jumlah permintaan per waktu |
| Local-first | Data diproses & disimpan di perangkat dulu, server tambahan |
| PWA | Progressive Web App |
| Chronotype | Kecenderungan ritme tubuh: pagi, normal, malam |
| Waktu paruh | Waktu sampai kadar zat tinggal setengahnya |
| Code freeze | Batas waktu setelah itu hanya perbaikan bug |

### B. Perubahan v1 → v2.0 (ringkas)
Rumus utama rekursif + fase tidur + tabel konstanta + contoh sebagai data uji; kafein dengan faktor penyerapan & boost
dibatasi; baterai awal berbasis selisih target tidur; skor tidur dibatasi 0–100 dengan penalti layar bertingkat;
cakupan dirampingkan dengan kolom hari & aturan pemotongan; peran demo_admin hanya baca; rate limit AI; jurnal opt-in;
kolom role dijaga trigger; hapus data mencakup akun auth; mikrofon pakai dBFS relatif.

### C. Perubahan v2.1 (dokumen dibekukan; perubahan berikutnya dicatat di issue tracker / docs/DECISIONS.md)
1. FR-02 & FR-04 naik ke P0; penggabungan data tamu dipisah jadi FR-45 (P1).
2. Lepas layar setelah target tidur tidak lagi dihitung 1.410 menit (rumus 10, ada unit test).
3. `D_target` dari profil; bobot tugas & bonus pemulihan di jam sama dijumlahkan; aturan penempatan tugas tanpa jam (4.4).
4. `max(0, log2(M/50))` pada rumus (8).
5. `updated_at` + trigger pada `tasks`; index `(category, ip_hash, created_at)` pada `system_logs`.
6. `A` pecahan: jam terakhir layar & jam terakhir fase terjaga dihitung sebagian; Tabel 8 dihitung ulang.

### D. Berkas pendamping Hari 1
Sudah diuji: 21 unit test Vitest lulus; schema.sql dijalankan dua kali berturut-turut dan diuji 12 skenario RLS di
PostgreSQL 16 lokal yang meniru fungsi auth Supabase. **Pengujian ulang di proyek Supabase asli tetap perlu di Hari 1.**
