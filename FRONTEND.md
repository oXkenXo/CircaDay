# FRONTEND.md — Panduan Frontend CircaDay

Panduan untuk siapa pun (manusia atau AI) yang membangun tampilan CircaDay.
**Tampilan** (warna, font, bentuk, tokoh, istilah) ada di [DESIGN.md](DESIGN.md). Dokumen ini berisi **aturan perilaku,
desain tiap halaman, dan cara membangunnya**.

> Urutan otoritas: `docs/PRD.md` > DESIGN.md / FRONTEND.md > skill desain > hasil Stitch > selera AI.
> Backend sudah jadi (lihat [BACKEND.md](BACKEND.md)). Frontend **memakai** API dan skema yang ada, tidak mengubahnya.

---

## Daftar isi
0. [Sebelum mulai](#0-sebelum-mulai)
1. [Stack & struktur folder](#1-stack--struktur-folder)
2. [Aturan animasi (20)](#2-aturan-animasi-20) · [2.1 Efek khusus](#21-efek-khusus-dari-daftar-10-efek-yang-tidak-ditambahkan-ai-kecuali-diminta) · [2.2 Mikrointeraksi (11)](#22-mikrointeraksi-11--tambahan-17-des)
3. [Indikator AI slop yang dilarang (20)](#3-indikator-ai-slop-yang-dilarang-20)
4. [Aturan UI (10)](#4-aturan-ui-10)
5. [Tips praktis tampilan (20)](#5-tips-praktis-tampilan-20) · [5.1 Poles sebelum rilis (17)](#51-poles-sebelum-rilis-17) · [5.2 Aturan tipografi (10)](#52-aturan-tipografi-10)
6. [Prinsip psikologi: dipakai & dilarang](#6-prinsip-psikologi-dipakai--dilarang)
7. [Kerangka aplikasi & navigasi](#7-kerangka-aplikasi--navigasi) · [Komposisi](#komposisi-wajib-untuk-semua-halaman)
8. [Desain per halaman](#8-desain-per-halaman)
9. [Komponen kunci & keadaannya](#9-komponen-kunci--keadaannya)
10. [Data, state, dan mesin energi](#10-data-state-dan-mesin-energi)
11. [AI di frontend](#11-ai-di-frontend)
12. [Sensor kamera & mikrofon](#12-sensor-kamera--mikrofon)
13. [Mode Demo](#13-mode-demo)
14. [Tema malam](#14-tema-malam)
15. [Aksesibilitas](#15-aksesibilitas)
16. [Performa](#16-performa)
17. [Testing](#17-testing)
18. [Rencana kerja frontend](#18-rencana-kerja-frontend)
19. [Checklist selesai](#19-checklist-selesai)
20. [Cara kerja per epic](#20-cara-kerja-per-epic-wajib-untuk-ai)
- [Lampiran A — Moodboard](#lampiran-a--moodboard)
- [Lampiran B — Istilah desain (20)](#lampiran-b--istilah-desain-20)

---

## 0. Sebelum mulai

1. Baca `AGENTS.md`, `docs/PROGRESS.md`, `DESIGN.md`, dan bagian `docs/PRD.md` yang relevan (4 mesin, 5 sensor, 6 FR, 12 rute).
2. Pastikan skill desain terpasang (daftar & perintah di `AGENTS.md`). **Kalau belum ada, pasang dulu. Kalau gagal, berhenti dan beri tahu pengguna** — jangan lanjut menebak.
3. Peran skill (tidak saling tumpang tindih):
   | Skill | Dipakai untuk |
   |---|---|
   | Impeccable | Arah desain & kerajinan visual saat membangun komponen/halaman |
   | UI UX Pro Max | Cek pola UX, aksesibilitas, dan konsistensi antar halaman |
   | vercel-react-best-practices | Pola React/Next (server vs client component, render, bundle) |
   | web-design-guidelines | Audit akhir tiap halaman sebelum dianggap selesai |
   | unslop | Audit "rasa AI" pada teks dan tampilan; lawan dari bagian 3 |
4. Jika saran skill bertentangan dengan DESIGN.md/FRONTEND.md, **dokumen ini yang menang**.
5. Rulebook melarang template. Hasil Stitch (`code.html`) hanya acuan visual; **jangan ditempel**. Bangun komponen sendiri.

---

## 1. Stack & struktur folder

### Dependensi yang ditambahkan
| Paket | Alasan |
|---|---|
| `zustand` (+ `persist`) | State lokal (Mode Tamu, FR-01) tersimpan di localStorage |
| `motion` | Animasi (Framer Motion versi baru) |
| `lucide-react` | Satu set ikon (DESIGN.md bagian 6) |
| `recharts` | Grafik tren di `/history` saja (dimuat lazy) |
| `@mediapipe/tasks-vision` | Scan wajah & pemulihan; model + WASM di `/public/mediapipe`, dimuat lazy |
| shadcn/ui (Radix) | Dasar perilaku dialog, popover, slider, tabs, toast. **Tampilan diganti total** dengan token DESIGN.md |
| `@testing-library/react`, `jsdom` (dev) | Tes komponen |

Font: Gabarito + Lexend lewat `next/font/google` (`display: "swap"`, subset `latin`), diekspor sebagai variabel CSS.

### Struktur
```
src/
  app/
    layout.tsx               # font, skrip tema (blocking), AppShell
    page.tsx                 # / Landing (8.0)
    hari-ini/page.tsx        # /hari-ini Simulator (8.1)
    recovery/page.tsx
    history/page.tsx
    settings/page.tsx
    privacy/page.tsx
    auth/page.tsx
    admin/page.tsx           # + admin/layout.tsx
    not-found.tsx
    globals.css              # token @theme (DESIGN.md) + reset
  components/
    shell/                   # TopBar (termasuk baris tab mobile), Footer status, SkipLink
    battery/                 # Battery24, BatteryCell, Markers, Legend, Summary, MiniBattery, Character
    today/                   # Headline, WhatIfPanel, CheckinSummary, CheckinSheet, CaffeineLog, TaskList, InsightPanel, QuickChecks
    recovery/                # ProtocolList, SessionRunner, BreathCircle, AmbientPlayer
    sensors/                 # PrivacyModal, FatigueScan, NoiseCheck, DebugPanel
    history/                 # TrendChart, WeeklyPattern, Archive
    admin/                   # CmsTable, ConstantsForm, AiLogTable, UsersTable
    ui/                      # Button, Panel, Sheet, Dialog, Slider, Input, Tooltip, Toast (berbasis shadcn, sudah dirombak)
  lib/
    engine/                  # (sudah ada) jangan ubah rumusnya
    adapters/toEngineInput.ts
    stores/                  # dayStore, taskStore, profileStore, uiStore, statusStore
    cms/fallback.ts          # salinan lokal CMS (preset, protokol, katalog kafein, kartu saran)
    ai/client.ts             # pemanggil /api/ai/* + cache 10 menit
    sensors/                 # fatigue.ts, noise.ts, recoveryVerify.ts, mediaStream.ts
    demo/seed.ts             # data demo deterministik
    format.ts                # jam desimal ↔ "16.00", angka Indonesia
```

Aturan:
- Halaman adalah Server Component sejauh mungkin; bagian interaktif dipisah ke Client Component kecil (`"use client"` di daun, bukan di `page.tsx`).
- Tidak ada warna hex di komponen. Semua lewat kelas token Tailwind (`bg-surface`, `text-ink-2`, `bg-cell-segar`, ...).
- Tidak ada `dangerouslySetInnerHTML`. Teks AI dan CMS dirender sebagai teks biasa.

---

## 2. Aturan animasi (20)

> **DESIGN.md v2 bagian 9 "Gerak hidup" adalah sumber utama gerak** (token, pegas `snap`/`bouncy`/`soft`, katalog momen M1–M20,
> rangkaian pembuka per halaman). Aturan di bawah tetap berlaku sebagai aturan dasar; jika berbeda, DESIGN.md v2 menang.
> Tidak ada halaman yang boleh hanya memakai transisi warna: momen yang disebut DESIGN 9.2/12 untuk halaman itu wajib ada.

Token gerak: pakai daftar lengkap di DESIGN.md 9.1 (`--dur-instant` … `--dur-story`, `--ease-out`, `--ease-in-out`, pegas Motion di `src/lib/motion.ts`).

| # | Aturan | Di CircaDay |
|---|---|---|
| 1 | Tombol mengecil `scale(0.97)` saat `:active` | Semua tombol & toggle. Bukan di sel baterai (sel tidak menyusut). |
| 2 | Muncul dari `scale(0.95)` + `opacity: 0`, **jangan pernah** dari `scale(0)` | Sheet, popover, tooltip, toast, hasil scan. |
| 3 | Tooltip: setelah satu terbuka, tooltip berikutnya tampil **tanpa jeda dan tanpa animasi** | Tooltip sel baterai saat kursor/arah panah berpindah sel. Radix `delayDuration` 0 setelah yang pertama (`skipDelayDuration`). |
| 4 | `transform-origin` popover = posisi pemicu | Pakai `var(--radix-popover-content-transform-origin)` / `--radix-tooltip-content-transform-origin`. |
| 5 | Animasi UI di bawah 300ms; pilihan 180ms | Lihat token. Pengecualian: sesi pemulihan & lingkaran napas (ritme napas), momen bercerita M3/M8/M9/M12 dan rangkaian pembuka DESIGN 9.3 (berbatas waktu dan bisa disela). |
| 6 | Tidak ada animasi pada apa pun yang digerakkan tombol panah | Perpindahan sel terpilih di baterai, thumb slider, tab. Langsung pindah. |
| 7 | Lewati animasi hover pada item yang banyak/memenuhi area | Baris tugas, baris riwayat, baris tabel admin: hanya ganti latar instan, tanpa transisi gerak. |
| 8 | Hover berkedip? Gerakkan **anak**, bukan elemen yang di-hover | Tombol teks "Lihat detail": geser ikon chevron di dalamnya, bukan tombolnya. |
| 9 | Area sentuh ≥ 44px lewat `::before` | Ikon tutup, tombol hapus kafein, checkbox, sel baterai di mobile. Lihat aturan UI no. 2. |
| 10 | Masuk/keluar: `ease-out`, **jangan** `ease-in` | `--ease-out` untuk semua kemunculan dan penghilangan. |
| 11 | Bergerak di layar: `ease-in-out` | Isi tokoh baterai naik/turun, panel "Gimana kalau" melebar. |
| 12 | Efek hover hanya di `@media (hover: hover) and (pointer: fine)` | Di ponsel tidak ada hover yang "tersangkut". |
| 13 | Pakai kurva kustom, bukan `ease` bawaan | Token `--ease-out` / `--ease-in-out`. |
| 14 | Crossfade: tambahkan `filter: blur(2px)` di tengah transisi | Pergantian kalimat headline biasa ↔ mode "Gimana kalau"; teks saran AI baru. |
| 15 | Kelompok muncul bertahap (`stagger(0.07)`) | Baris jadwal dari "Atur jadwal otomatis"; tiga pola mingguan di `/history`. Maks 6 item yang di-stagger, sisanya langsung. |
| 16 | Tukar elemen: `AnimatePresence mode="popLayout"` | Headline, tombol "Mulai sesi" ↔ "Selesai", label sumber "Dari AI" ↔ "Saran lokal". |
| 17 | Perpindahan menempuh **lengkung** | Saat kopi ditambahkan, titik kecil kopi melengkung dari form ke sel jamnya. Saat sesi pemulihan selesai, "+8%" melengkung ke tokoh baterai. Hanya dua tempat ini. |
| 18 | Di puncak lengkung, `scale(1.3)` dan bayangan membesar | Berlaku untuk dua gerakan no. 17. |
| 19 | Angka berganti dengan **digit bergulir** (odometer) | Persen besar di headline, "Kesiapan tidur", hasil scan. Setiap digit kolom sendiri, `tabular-nums`. |
| 20 | `will-change: transform` untuk animasi yang bergetar | Hanya pada elemen yang sedang dianimasikan (lengkung, digit), dilepas setelah selesai. |

Tambahan wajib:
- **`prefers-reduced-motion: reduce`** → semua gerak diganti fade 120ms atau tanpa animasi; digit langsung berganti; lengkung dihilangkan.
- Perubahan warna sel baterai: transisi `background-color` 180ms `--ease-out`, **tanpa** gerak/skala. Di mode slider aktif (sedang digeser) transisi dimatikan agar terasa langsung (< 16 ms).
- Tidak ada animasi saat halaman di-scroll (lihat slop no. 19), tidak ada animasi yang berulang terus kecuali yang didaftar di DESIGN 9.4 (lingkaran napas, M10, M11, aliran bit, animasi peraga landing) — semuanya berhenti di luar viewport, saat tab tersembunyi, dan saat `prefers-reduced-motion`. Perubahan keadaan wajib mengikuti DESIGN 9.5 (tidak ada yang kaku).

### 2.1 Efek khusus (dari daftar "10 efek yang tidak ditambahkan AI kecuali diminta")
Hanya efek yang **menjelaskan data atau menghidupkan tokoh** yang dipakai. Semuanya mati saat `prefers-reduced-motion`.

| Efek | Keputusan | Penerapan |
|---|---|---|
| Mata yang mengikuti | **Dipakai** | Mata (titik) tokoh di panggung hero bergeser maks 2px ke arah kursor, `ease-out` 120ms. Hanya pointer halus (desktop); di HP mata diam. Tidak berlaku saat ekspresi terpejam (Kehabisan) dan saat tokoh < 64px. |
| Heat map | **Dipakai** | `/history` panel "Peta energi minggu ini": 7 baris hari × 24 kolom jam, tiap kotak = warna zona (token sel yang sama dengan baterai), radius 3px. Hover/fokus = tooltip `Sen 16.00 · 22% · Kehabisan`. Ada ringkasan teks di bawahnya. Bagian dari FR-31, bukan fitur baru. |
| Zoom ke layar | **Dipakai** | Klik baris arsip riwayat: mini baterai membesar menjadi baterai detail (Motion `layoutId`, 240ms `ease-in-out`), isi detail muncul setelahnya. Satu-satunya tempat. |
| Pergantian musim | **Diadaptasi** | Diwakili tema malam setelah HP off (bagian 14). Pergantian tema tetap instan, tanpa animasi sapuan. |
| Galaxy hover, sky tear, ASCII reveal, video ribbon, swimming pixel animals | **Tidak dipakai** | Dekoratif, tidak menjelaskan data, menambah beban JS/GPU, dan bertentangan dengan konsep tenang (DESIGN.md bagian 1). |
| Halftone hover | **Tidak dipakai** | Termasuk efek dithering/grain (indikator slop no. 20). |

### 2.2 Mikrointeraksi (11) — tambahan 17 Des
Dari daftar "11 More Microinteractions". Sama seperti 2.1: hanya yang **memberi umpan balik atas tindakan** atau
**menjelaskan perubahan data** yang dipakai. Semua memakai token gerak DESIGN 9, mati saat `prefers-reduced-motion`,
dan tidak boleh ada yang kaku (DESIGN 9.5). Kolom Status: **Ada** = sudah di kode (cukup dicek), **P2** = boleh
ditambah hanya jika A–D lulus dan tidak mengganggu code freeze.

| # | Mikrointeraksi | Keputusan | Penerapan di CircaDay | Status |
|---|---|---|---|---|
| 1 | Pergantian tema | **Dipakai** | Siang ↔ Malam lewat View Transition radial clip-path dari tombol tema (`applyThemeToDocument`), bukan `html * { transition }`. | Ada |
| 2 | Indikator progres | **Dipakai** | Onboarding: 3 bar yang terisi meluncur (bukan "1/3"). Scan wajah & cek Mode kerja: cincin hitung mundur. Sesi pemulihan: "Langkah 2 dari 3" + bar. Tur Betra: titik langkah yang memanjang. | Ada |
| 3 | Transisi skeleton | **Dipakai** | Skeleton berbentuk sama dengan isi akhir, `band` polos tanpa shimmer, lalu crossfade ke isi tanpa geser tata letak (DESIGN 9). Panggung /hari-ini tidak boleh kosong ±2 detik. | Ada |
| 4 | Umpan balik input | **Dipakai** | Token kalimat hari ini menyala saat dipilih; angka berubah dengan `RollingNumber`; galat form muncul meluncur di bawah kolom + fokus pindah ke galat; tombol menekan (`btn-press`). Tanpa getar (shake) berlebihan. | Ada |
| 5 | Overscroll elastis | **Diadaptasi** | Bukan untuk gulir halaman (biarkan bawaan browser). Dipakai pada **penanda yang diseret** di garis waktu: diseret melewati batas jam, penanda melawan sedikit (rubber band, maks 8px) lalu kembali ke batas dengan pegas `snap`, sehingga terasa ada ujungnya, bukan macet. | P2 |
| 6 | Aksi usap | **Diadaptasi** | Mobile: usap kiri/kanan mengganti segmen Kondisimu \| Lakukan ini. Usap kiri pada baris tugas = tombol hapus muncul (tetap ada tombol hapus biasa + toast Batalkan). | Segmen ada; tugas P2 |
| 7 | Tahan untuk konfirmasi | **Diadaptasi** | Hanya untuk aksi merusak tanpa ketik konfirmasi: **"Hapus semua data" untuk tamu** dan "Hapus data contoh" — tahan 1 detik, cincin terisi, lepas = batal. Akun login tetap wajib ketik `HAPUS` (`deleteUserDataSchema`). Ada alternatif keyboard (Enter ditahan / tombol konfirmasi biasa di dialog). | P2 |
| 8 | Toolbar mengambang | **Diadaptasi** | Tidak ada toolbar seleksi teks. Satu-satunya bilah mengambang: pita Mode kerja di bawah layar (ikon jeda/stop). Tidak ditambah lagi. | Ada |
| 9 | Umpan balik partikel | **Diadaptasi** | Bukan konfeti. Saat bonus pemulihan masuk: bit LED sel naik berurutan dari bawah + "+8%" muncul di atas tokoh, lalu pudar sebagai grup (5.1 no. 8). | Ada (cek) |
| 10 | Tumpukan multi-pilihan | **Tidak dipakai** | CircaDay tidak punya pilih-banyak (tugas diolah satu per satu). Menambahnya = fitur di luar PRD. | — |
| 11 | Transisi keadaan kosong | **Dipakai** | Onboarding: baterai kosong bergaris putus-putus terisi sel demi sel sesuai jawaban. Daftar tugas kosong → tugas pertama masuk dengan `AnimatePresence`, teks kosong memudar keluar (tidak berganti mendadak). | Ada |

---

## 3. Indikator AI slop yang dilarang (20)

Setiap halaman wajib lolos daftar ini sebelum selesai. Kolom kanan = apa yang dilakukan CircaDay sebagai gantinya.

| # | Dilarang | Sebagai gantinya |
|---|---|---|
| 1 | Panah → di setiap tombol | Ikon hanya jika menambah arti (`coffee`, `plus`). Tombol utama tanpa panah. |
| 2 | Titik "·" di antara kata sebagai hiasan | Boleh hanya di footer status sebagai pemisah data. Tidak di judul atau tombol. |
| 3 | Eyebrow (label kecil di atas judul) di mana-mana | Tidak ada eyebrow. Judul berdiri sendiri. |
| 4 | Latar krem/beige | Latar `bg` `#F3F7F5` (abu-hijau sangat pucat). |
| 5 | Satu kata italic di headline | Tidak ada italic sama sekali. |
| 6 | Ikon sparkle ✨ untuk AI | Teks polos "Dari AI" / "Saran lokal". |
| 7 | Semua isi dibungkus kartu | Hanya **panel** satu tingkat per kelompok isi (DESIGN.md 4.1). Isi panel = baris bergaris, bukan kartu. |
| 8 | Kata "quiet/tenang" sebagai hiasan suasana | "Tenang" hanya sebagai kategori bising resmi (5.2). |
| 9 | Bagian bernomor "01 / 02 / 03" | Tidak ada penomoran dekoratif. Langkah sesi pemulihan memakai teks "Langkah 2 dari 3". |
| 10 | Titik hijau berkedip "live" | Status sistem = teks diam di footer. |
| 11 | Cahaya buram/glow di belakang hero | Panggung `stage` polos (DESIGN 4.1) di atas `bg` polos, tanpa glow dan tanpa pola latar. |
| 12 | Font Instrument Serif (atau serif dekoratif) | Gabarito + Lexend saja. |
| 13 | Border kiri berwarna pada kotak | Tidak ada. Pembeda pakai label teks. |
| 14 | Tiga kartu ikon berjajar ("Cepat · Aman · Pintar") | Landing (8.0) menjelaskan lewat baterai beranotasi dan daftar bergaris, bukan blok kartu fitur. |
| 15 | Pil kecil di atas headline ("Baru!", "Powered by AI") | Tidak ada. |
| 16 | Kata "real/nyata/sesungguhnya" | Dilarang di semua teks UI. |
| 17 | Statistik karangan ("90% pengguna lebih segar") | Semua angka berasal dari mesin atau data pengguna. Data demo berlabel "Data contoh". |
| 18 | Kalimat dramatis dua kata ("Energi. Terkendali.") | Kalimat lengkap dan biasa. |
| 19 | Bagian yang fade-in saat di-scroll | Konten langsung tampil. |
| 20 | Efek dithering/noise/grain | Permukaan datar. |

**Tambahan (revisi 14 & 17 Des, ikut dicek di G3):** radius wadah besar (> 6px) di setiap kartu; motif vektor di dalam/sudut kartu (aksen ruang sepi — `AccentVector` maupun `percikan-energi` `EnergySplash` — hanya di luar wadah sesuai peta DESIGN 4.9, maks 2/halaman, tanpa gradasi ungu-biru, tanpa glassmorphism, tanpa blur/blob generik acak);
`SectionDivider` atau ornamen bervektor di tengah garis pemisah; lebih dari satu grid kartu seragam per halaman; kolom
sempit di tengah layar lebar; tokoh di luar lokasi DESIGN 8.4; nomor indeks bagian ("01", "04"); perubahan keadaan
tanpa transisi (lihat DESIGN 9.5). Gantinya: DESIGN 4.2, 4.7, 4.8, 4.9, 8.4, 9.5.

---

## 4. Aturan UI (10)

| # | Aturan | Di CircaDay |
|---|---|---|
| 1 | Tombol submit dinonaktifkan selama request berjalan dan labelnya berubah | "Atur jadwal otomatis" → "Menyusun jadwal…"; "Masuk" → "Masuk…"; "Hapus semua data" → "Menghapus…"; "Simpan" (admin) → "Menyimpan…". Lebar tombol tidak berubah (pakai `min-width`). |
| 2 | Area sentuh 44px lewat pseudo-element `inset: -10px` | Komponen `HitArea` / kelas `.hit` pada ikon 20–24px. Pastikan area tidak tumpang tindih antar tombol bersebelahan. |
| 3 | Tema gelap diset lewat skrip blocking di `<head>` | Bagian 14. Tidak boleh ada kedipan tema terang saat halaman malam dibuka. |
| 4 | Gambar punya `aspect-ratio` atau `width/height` | SVG tokoh, gambar OG, video kamera (`aspect-ratio: 4/3`). Tidak ada layout bergeser. |
| 5 | Input dibungkus `<form onSubmit>` agar Enter mengirim | Form check-in, tambah kafein, tambah tugas, login/daftar, form admin. |
| 6 | `scroll-margin-top` = tinggi header sticky | Semua target anchor (`#jadwal`, `#saran`, skip link) diberi `scroll-margin-top: 72px`. |
| 7 | Validasi saat blur atau submit; setelah error tampil, cek ulang saat mengetik | Zod skema yang sama (`dailyLogSchema`, `taskSchema`). Pesan error dari skema (sudah berbahasa Indonesia). |
| 8 | Gagal → tampilkan apa yang terjadi + tombol coba lagi | Pola teks DESIGN.md bagian 9. Berlaku untuk sync, login, simpan admin, muat riwayat. AI tidak pernah gagal di mata pengguna (fallback). |
| 9 | Toast berhenti saat di-hover dan saat tab tersembunyi | Durasi 5 detik; jeda saat `pointerenter`/fokus dan saat `document.visibilityState === "hidden"`. |
| 10 | Gambar Open Graph 1200×630 | `app/opengraph-image.png` dibuat sendiri: tokoh baterai + baterai 24 sel + wordmark di latar `band`. |

---

## 5. Tips praktis tampilan (20)

| # | Tips | Penerapan |
|---|---|---|
| 1 | Teks panjang rata kiri | Semua paragraf, saran AI, halaman privasi. Tidak ada teks tengah selain angka di tokoh. |
| 2 | Teks mengisi ±setengah lebar tombol | Padding samping 20px; tombol tidak dipaksa lebar penuh kecuali di sheet mobile. |
| 3 | Teks utama bobot regular | Lexend 400. Tebal hanya judul (Gabarito 700) dan label tombol (500). |
| 4 | Abu-abu diberi sedikit warna | Semua abu (`bg`, `border`, `ink`, `ink-2`) condong ke hijau ±150–160°, bukan abu netral. |
| 5 | Tombol Hapus jauh dari Simpan | Di Pengaturan, "Hapus semua data" berada di bagian terpisah paling bawah. Di dialog, tombol batal di kiri, aksi berbahaya di kanan dengan jarak 24px. |
| 6 | Line-height judul rapat | Gabarito 1.08–1.27 (DESIGN.md bagian 3). |
| 7 | Bayangan berlapis, hanya untuk elemen mengambang | Satu token bayangan (DESIGN.md bagian 4). |
| 8 | Sentence case | "Atur jadwal otomatis", bukan "Atur Jadwal Otomatis". |
| 9 | Teks di atas warna diberi warna sejenis | Teks di atas sel `cell-segar` memakai `on-ink`; di atas sel pucat memakai `ink`, bukan abu. |
| 10 | Sejajarkan pada baseline | Angka besar dan label di sebelahnya (`18%` + "saat tidur") sejajar baseline (`items-baseline`). |
| 11 | Label, bukan placeholder | Semua input punya `<label>` di atas. Placeholder hanya contoh format ("16.00"). |
| 12 | Satu warna = satu hue | Zona hanya hijau bertingkat + coral untuk Kehabisan. Tidak ada biru/kuning tambahan. |
| 13 | Padding samping lebih besar | Tombol 20px samping / 12px atas-bawah; panel 24px. |
| 14 | Tombol menyebut hasilnya | "Simpan check-in", "Mulai sesi", bukan "OK". |
| 15 | Ruang di atas judul lebih besar dari di bawah | 48px di atas judul bagian, 16px di bawah. |
| 16 | Warna diredam di mode gelap | Token tema malam (DESIGN.md bagian 10). |
| 17 | Angka rata kanan | Kolom angka di tabel riwayat & admin, mg kafein. |
| 18 | Jarak = tinggi teks kecil | Jarak antar elemen kecil 12–16px. |
| 19 | Ada tombol aksi di keadaan kosong | Bagian 9.2. |
| 20 | CTA besar di landing | Tombol "Buka simulator" di landing (8.0) tinggi 56px, teks 17px/500 — satu-satunya tombol yang lebih besar dari 48px. |

### 5.1 Poles sebelum rilis (17)
Dicek sekali lagi di akhir setiap halaman, sebelum deploy produksi.

| # | Poles | Penerapan |
|---|---|---|
| 1 | Sedikit garis rata | Maksimal **dua tepi kiri** per halaman: tepi konten (32/24/16px) dan tepi isi panel (+24px). Judul, teks, tombol, dan tabel mulai dari salah satu tepi itu, tidak ada indentasi lain. |
| 2 | Meta tag + gambar pratinjau | Per halaman: `title`, `description`, `lang="id"`, `theme-color`, favicon dari tokoh, `openGraph` + `twitter: summary_large_image` dengan gambar 1200×630 (aturan UI no. 10). Lewat `metadata` Next.js. |
| 3 | Animasi ≥ 24 fps | Animasikan hanya `transform` dan `opacity` (warna sel adalah pengecualian ringan). Overlay landmark digambar di `requestAnimationFrame` meski analisis MediaPipe 5–10 fps. Uji dengan CPU throttle 4× di DevTools. |
| 4 | Semua tingkat satu hue | Hijau zona ±150–155°, coral ±12–13°, abu (`bg`, `border`, `band`, `ink`, `ink-2`) ±150–160°. `cell-tidur` biru pucat adalah satu-satunya hue sendiri (fase tidur). Warna baru wajib mengikuti hue keluarganya. |
| 5 | Teks tombol satu baris | `white-space: nowrap` di semua tombol. Label dibuat cukup pendek agar muat di 360px; kalau tidak muat, ganti kata, jangan dibungkus ke dua baris. |
| 6 | Gradasi dengan easing | CircaDay tidak memakai gradasi. Satu-satunya pengecualian (fade di tepi tabel yang bisa di-scroll) memakai gradasi bertitik banyak (eased), bukan dua titik linear. |
| 7 | Nol bergaris di kode | Teks monospace (panel debug, ID di admin, log AI) memakai `font-variant-numeric: slashed-zero tabular-nums`. Tidak berlaku untuk angka Gabarito/Lexend. |
| 8 | Fade elemen tumpuk sebagai grup | Elemen yang saling menumpuk (tooltip + panahnya, tokoh + "+8%", penanda + labelnya) di-fade lewat opacity **pembungkusnya**, bukan tiap anak, supaya bagian tumpukan tidak tembus pandang. |
| 9 | Sorotan menonjol keluar | Sel terpilih: outline di luar sel (offset 2px). Penanda "Sekarang" menjulur di atas baterai. Garis aktif nav menempel di tepi bawah top bar. Sorotan tidak terpotong oleh wadahnya (`overflow: visible`). |
| 10 | Pakai design system | Hanya token DESIGN.md; tidak ada hex, ukuran font, radius, atau bayangan di luar token. |
| 11 | Pertahankan cincin fokus | Tidak ada `outline: none` tanpa pengganti. Semua elemen interaktif punya `:focus-visible` 2px `ink` offset 2px, termasuk sel baterai dan thumb slider. |
| 12 | Tidak ada scroll menyamping | Uji di 360px: `document.documentElement.scrollWidth === innerWidth`. Pengecualian hanya tabel admin di dalam pembungkus scroll sendiri. |
| 13 | Tidak ada teks kecil yang tipis | Bobot minimal 400 di semua ukuran; tidak ada Lexend 300 atau lebih tipis. Teks ≤ 15px tidak boleh memakai `ink-2` di atas sel berwarna. |
| 14 | Urgensi lewat kata | Hal mendesak selalu dikatakan, bukan hanya diwarnai: `Energimu tinggal 4% saat tidur`, `Jam ini energimu sedang habis.` Warna `accent` hanya menguatkan. Tanpa tanda seru dan tanpa nada menakut-nakuti. |
| 15 | Layar penuh pakai `svh` | Sesi pemulihan dan layar scan `min-height: 100svh`; sheet mobile `max-height: 90svh`; `/auth` di tengah dengan `min-height: 100svh`. Jangan `100vh` (terpotong bar browser HP). |
| 16 | Bayangan diberi warna | Bayangan memakai warna `ink` (`rgba(31,46,41,…)`), bukan hitam murni. Di atas permukaan berwarna (mis. titik coral saat melengkung), bayangan memakai hue warna itu. |
| 17 | Tanda kutip menggantung | Teks berkutip (catatan harian di detail riwayat, kutipan di halaman privasi) memakai `hanging-punctuation: first` + cadangan `text-indent: -0.4em` agar huruf pertama sejajar tepi teks, bukan tanda kutipnya. |

> **Catatan poin 4:** `ink` dan `ink-2` sudah diseragamkan ke hue ±160° (sebelumnya `#1F2A2E` / `#56656B`, hue 196°). Semua tetap lolos AA.

### 5.2 Aturan tipografi (10)
Berlaku di setiap UI yang dibangun. Ukuran mengikuti skala DESIGN.md bagian 3.

| # | Aturan | Penerapan |
|---|---|---|
| 1 | Tab tidak menggeser layout saat dipilih | Tab admin, tab Masuk/Daftar, filter 7/30 hari, kontrol segmented (intensitas layar, tema), tautan nav: `.tab { display: inline-grid }`, label dan salinan tersembunyi di `grid-area: 1 / 1`; `.tab::after { content: attr(data-text); font-weight: 500; visibility: hidden }` (500 = bobot aktif kita, bukan 700). |
| 2 | Teks label & tombol benar-benar di tengah | `text-box-trim: trim-both; text-box-edge: cap alphabetic` di tombol, pil, label segmented, sel tab. Dibungkus `@supports (text-box-trim: trim-both)`; tanpa dukungan (Firefox) tetap rapi karena tinggi tombol tetap + flex center. |
| 3 | Garis bawah tautan tidak menabrak g/y | `text-underline-offset: 0.2em`, ketebalan 1px (2px saat hover di pointer halus). |
| 4 | Superskrip tidak merenggangkan baris | `sup { line-height: 0; position: relative; vertical-align: baseline; top: -0.5em }`. Dipakai di halaman privasi bila ada catatan kaki. |
| 5 | Ukuran judul mengalir, bukan lompat di breakpoint | `clamp()` sesuai rentang DESIGN.md: angka besar `clamp(2rem, 1.4rem + 1.9vw, 3rem)` (32→48px), judul halaman `clamp(1.75rem, 1.25rem + 1.6vw, 2.5rem)` (28→40px), judul bagian `clamp(1.25rem, 1.15rem + 0.3vw, 1.375rem)` (20→22px). Rumus contoh `clamp(2rem, 1rem + 5vw, 4rem)` tidak dipakai karena sampai 64px, di luar skala kita. |
| 6 | Akronim pakai small caps | `font-variant-caps: all-small-caps` untuk AI, CSV, PDF, CMS, dBFS, ID di teks berjalan (`<abbr>`). Tidak di wordmark. |
| 7 | Tanda kutip & apostrof melengkung | Selalu “ ” dan ’, tidak pernah " atau '. Berlaku di teks UI, CMS fallback, dan pesan error. Cek dengan pencarian `"` di string JSX sebelum commit. |
| 8 | Nama file dipotong di tengah | Nama file ekspor (`circaday-riwayat-2026-12-14.csv`) di toast/daftar: baris flex `.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }` + `.ext { flex-shrink: 0 }` sehingga `.csv` selalu terlihat. |
| 9 | Kolom sempit memakai pemenggalan | `hyphens: auto` hanya di kolom sempit (tooltip, sel tabel admin di mobile, label legenda). **`<html lang="id">` tetap**, bukan `lang="en"`: teks kita berbahasa Indonesia dan pembaca layar harus memakai suara Indonesia. Kalau browser tidak punya kamus Indonesia, teks hanya tidak dipenggal (aman). |
| 10 | Judul maksimal dua baris | CircaDay tidak memakai kartu; aturan ini berlaku untuk judul baris: judul tugas, nama protokol, judul saran AI, judul di tabel CMS — `display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden`, judul lengkap ada di `title`/tooltip. |

---

## 6. Prinsip psikologi: dipakai & dilarang

CircaDay adalah aplikasi kesejahteraan. Prinsip dipakai untuk **memudahkan**, tidak untuk membuat orang ketagihan.

### 6.1 Dipakai
| Prinsip | Penerapan |
|---|---|
| Aesthetic-usability | Tampilan rapi membuat simulasi terasa bisa dipercaya; jaga kerapian token. |
| Proximity | Penanda (kopi, HP off, tidur) tepat di bawah sel jamnya. Label dekat input. |
| Von Restorff | Satu-satunya warna mencolok (`accent`) untuk hal mendesak: energi saat tidur rendah. |
| Zeigarnik | Tugas belum selesai tetap terlihat di jadwal; centang memberi rasa tuntas. |
| Tesler (kompleksitas pindah ke sistem) | Pengguna cukup isi jam; rumus, zona, batas kopi dihitung aplikasi. |
| Prägnanz | Satu bentuk utama (baterai), persegi panjang sederhana. |
| Serial position | Hal terpenting di awal (headline + baterai) dan di akhir (saran untukmu). |
| Progressive disclosure | Angka detail di balik "Lihat detail" dan tooltip sel. |
| Common region | Panel putih mengelompokkan isi terkait (DESIGN.md 4.1). |
| Goal-gradient | Langkah sesi pemulihan "Langkah 2 dari 3" + garis progres. |
| Similarity | Semua penanda waktu memakai garis putus-putus yang sama. |
| Recognition over recall | Preset skenario dan katalog kopi dipilih, bukan diketik. |
| Pareto | Tiga tuas What-If (kopi, tidur siang, HP off) mewakili sebagian besar dampak. |
| Occam | Satu grafik, bukan banyak grafik. |
| Parkinson | Sesi pemulihan 30 detik, scan 10 detik — batas waktu jelas dan pendek. |
| Uniform connectedness | Baterai dan penanda di bawahnya disatukan garis jam yang sama. |
| Paradox of the active user | Aplikasi bisa dipakai tanpa membaca apa pun; bantuan muncul di tempat (tooltip), bukan tutorial. |
| Cognitive load | Maks satu tombol utama per area; check-in diringkas jadi satu kalimat. |
| Default effect | Nilai bawaan masuk akal (bangun 06.00, tidur 23.00, layar sedang) agar kurva langsung muncul. |
| Peak-end | Puncak = momen "Gimana kalau" (energi naik); akhir sesi pemulihan = tokoh tersenyum + energi naik. |
| Commitment/consistency (lembut) | "Kalimat hari ini" merangkum pilihan pengguna sendiri, tanpa janji atau target paksa. |
| Endowed progress | Baterai sudah terisi dari tidur semalam saat pertama dibuka. |
| Curiosity gap (lembut) | Tombol "Gimana kalau" mengundang mencoba, tanpa clickbait. |
| Framing (jujur) | "Naik 14 poin" — selalu dengan angka asal dan disclaimer. Tidak melebih-lebihkan. |
| Fresh start | Setiap hari baterai baru; riwayat tidak menghukum hari buruk. |
| Identity-based habits | Bahasa "kamu yang tidur lebih teratur", bukan "kamu gagal". |
| IKEA effect | Pengguna menyusun hari sendiri (tugas, kopi) dan melihat baterainya berubah. |

### 6.2 Dilarang
FOMO, kelangkaan ("tinggal hari ini"), hadiah acak (variable reward), tekanan kehilangan ("streak-mu hilang!"),
sunk cost, decoy, jangkar harga, status/papan peringkat, social proof palsu, notifikasi pemancing kembali,
trik timbal balik, dan rasa bersalah ala Tamagotchi (tokoh **tidak pernah** sedih karena pengguna tidak membuka aplikasi;
ekspresinya hanya mengikuti energi yang dihitung).

---

## 7. Kerangka aplikasi & navigasi

**Revisi 14 Des:** navigasi **selalu di atas** di semua ukuran. Bottom nav dihapus: perpindahan posisi dari atas
(desktop/landing) ke bawah (mobile) terasa lompat dan membuat web terasa seperti aplikasi HP (temuan uji pengguna).

### Top bar (≥ 768px)
Tinggi 64px, sticky, latar `bg`, garis bawah 1px `border` saat halaman sudah di-scroll.
Kiri: logo tokoh 24px (statis) + wordmark "CircaDay". Tengah-kiri: tab Hari ini · Pemulihan · Riwayat · Pengaturan
(aktif = teks `ink` 500 + indikator garis bawah 2px yang **meluncur** antar tab, `layoutId` + pegas `snap`; lainnya
`ink-2`). Kanan: tombol tema, tombol teks "Mode demo", ikon akun (menu: Masuk / Keluar, Admin jika berperan
admin/demo_admin).

### Header mobile (< 768px): dua baris, tetap di atas
- Baris 1 (56px): logo + judul halaman aktif (16/600), kanan tombol tema + ikon akun. "Mode demo" di menu akun.
- Baris 2 (48px, sticky bersama baris 1): 4 tab ikon 18px + label 14px — Hari ini (`battery`), Pemulihan (`wind`),
  Riwayat (`calendar-clock`), Pengaturan (`settings`). Indikator aktif meluncur. Area sentuh ≥ 44px. Bila tidak
  muat, baris tab bisa digeser menyamping di dalam wadahnya sendiri (tanpa scrollbar terlihat), tab aktif
  di-scroll ke tampilan.
- Saat halaman di-scroll ke bawah, baris 1 menyusut halus (judul memudar, tinggi 56 → 0, hanya `transform`/
  `clip-path`); baris tab tetap terlihat. Scroll ke atas → baris 1 kembali.
- Gaya: latar `bg`, garis bawah 1px `border`, sudut tegas, tanpa bayangan.

### Landing → aplikasi
Header landing dan header aplikasi berada di posisi yang sama. Saat pindah, header berubah mulus
(`<ViewTransition name="header">`, DESIGN 9.6): tautan landing (Cara kerja · Sensor · Privasi) memudar silang
menjadi tab aplikasi. Tidak ada elemen yang muncul tiba-tiba di bawah layar.

### Rute & kunjungan berulang
- `/` = landing (8.0), `/hari-ini` = simulator. Semua rute lain tetap.
- Logo di top bar aplikasi menuju `/hari-ini`. Landing bisa dibuka lagi dari tautan footer "Tentang CircaDay" (`/?tentang=1`).
- Klik "Buka simulator" atau "Lihat contoh hari yang melelahkan" menyetel cookie `cd_seen=1` (1 tahun, `SameSite=Lax`, bukan data pribadi). `proxy.ts` mengalihkan `/` → `/hari-ini` (307) jika cookie ada dan tidak ada `?tentang=1`. Pengguna lama tidak melihat landing lagi; juri yang membuka URL pertama kali melihatnya.
- Landing tidak memakai AppShell: top bar sendiri (posisi & tinggi sama dengan header aplikasi), tanpa footer status.

### Footer (semua halaman kecuali admin dan landing)
Teks 14px `ink-2`, dua baris:
1. Status (FR-41): `Sensor: di perangkat · Saran: AI aktif` (atau `saran lokal`) `· Data: tersimpan lokal` (atau `tersinkron`).
2. `Bukan alat medis. Baca halaman Privasi.` (tautan) — memenuhi FR-43.

### Lain-lain
- Skip link "Lewati ke isi" sebagai elemen pertama.
- `<main id="isi">` satu per halaman, `<h1>` satu per halaman.
- Judul tab: "Hari ini — CircaDay", dst.


### Komposisi (wajib untuk semua halaman)
Aturan ini ditambahkan setelah review 14 Des: versi pertama patuh token, tetapi terasa seperti dokumen/dashboard admin
karena sketsa dibaca sebagai layout. **Sketsa di bagian 8 adalah urutan isi; komposisi diatur oleh aturan di bawah dan
tabel "lipatan pertama" tiap halaman.**

| # | Aturan | Cara cek |
|---|---|---|
| K1 | **Satu bintang per halaman** yang mengambil ≥ 40% layar pertama (lihat tabel di bawah). | Screenshot 1440×900 dan 375×812: bintang terlihat utuh tanpa scroll. |
| K2 | **Tidak ada separuh layar kosong.** Jika teks hanya satu kolom di desktop, kolom lainnya berisi bintang. | Bagi screenshot 1440 jadi dua: kedua sisi berisi elemen bermakna. |
| K3 | **Kontras skala**: minimal 3 tingkat ukuran yang jelas; elemen terbesar ≥ 4× tinggi teks utama. | Ukur di DevTools. |
| K4 | **Ritme bergantian.** Dua bagian berurutan tidak boleh memakai susunan yang sama (mis. judul kiri + paragraf + panel, lagi dan lagi). Variasi: lebar penuh · terbelah asimetris (5/7 atau 4/8) · kolom sempit. | Daftar susunan tiap bagian; tidak ada yang sama berturut-turut. |
| K5 | **Maksimal 2 baris teks kecil (≤ 15px) berturut-turut** di area mana pun. Info tambahan pindah ke tooltip, "Lihat detail", atau sheet. | Hitung baris teks `ink-2` yang berdempetan. |
| K6 | **Form tertutup secara bawaan.** Saat diam, panel hanya menampilkan isi + satu pemicu ("Tambah…", "Ubah"). Maksimal satu input terlihat per panel saat diam. | Buka halaman baru: tidak ada form multi-input yang terbuka. |
| K7 | **Jangan tampilkan tombol utama nonaktif saat diam.** Kalau syaratnya belum terpenuhi, ganti dengan kalimat yang menjelaskan syaratnya. | Tidak ada tombol abu-abu saat halaman baru dibuka. |
| K8 | **Satu momen khas per halaman** (interaksi yang membuat orang tersenyum atau berkata "oh"), tercantum di tabel di bawah. Momen ini dikerjakan paling teliti. | Bisa ditunjuk dan didemokan dalam 5 detik. |
| K9 | **Manipulasi langsung.** Kalau nilai punya posisi di waktu (jam kopi, HP off, tidur siang, jadwal tugas), nilai itu digeser **di garis waktu baterai**, bukan di slider terpisah. | Nilai berwaktu bisa diubah dengan menyeret penandanya. |
| K10 | **Tokoh hidup secukupnya.** Tokoh bereaksi pada perubahan (ekspresi, isi, mata) di halaman yang memuatnya. Tidak pernah diam seperti stiker. | Ubah nilai → tokoh ikut berubah. |

**Bintang, lipatan pertama, dan momen khas tiap halaman**
| Halaman | Bintang (K1) | Wajib terlihat tanpa scroll (1440×900 dan 375×812) | Momen khas (K8) |
|---|---|---|---|
| `/` landing | Instrumen baterai hidup | h1, instrumen (tokoh + kalimat hidup + baterai + penanda kopi yang bisa diseret), tombol "Buka simulator" | Cangkir kopi "jatuh" ke jam 16.00 saat dibuka, lalu bisa diseret; angka & tokoh langsung bereaksi |
| `/hari-ini` | Baterai 24 sel + garis waktu | Headline, tokoh, baterai, garis waktu dengan penanda, tombol "Gimana kalau" | Menyeret penanda kopi/HP off di garis waktu, sel berubah, headline berganti |
| `/recovery` | Sesi yang sedang berjalan / daftar sesi dengan bonus hari ini | Bonus hari ini + tiga sesi + tombol mulai | Akhir sesi: "+8%" melengkung ke tokoh, tokoh naik ekspresi |
| `/history` | Peta energi 7×24 | Pemilih rentang + peta energi utuh | Menyorot satu hari di peta → baris arsip yang sama menyala; klik → mini baterai membesar (zoom) |
| `/settings` | Kalimat profil ("Aku tipe pagi, …") | Profil tubuh + akun | Ubah tipe ritme → pratinjau mini baterai berubah di samping |
| `/auth` | Form masuk | Tokoh + form + "Masuk sebagai juri" | Tokoh menutup mata saat kata sandi diketik, membuka saat "Tampilkan" |
| `/admin` | Tabel aktif | Tab + filter + baris pertama tabel | Status SUCCESS/FALLBACK dengan hitungan di atas tabel |

---

## 8. Desain per halaman

Semua sketsa di bawah memakai urutan **atas → bawah** untuk mobile. Desktop menjelaskan perbedaannya saja.

> **DESIGN.md v2 berlaku untuk semua halaman di bagian 8:** hero data duduk di **panggung gelap** (`stage`, DESIGN 4.1 & 7),
> bukan di pita `band` atau panel putih. Pembagian kolom hanya dari DESIGN 5.2, kerapian A1–A12, dan daftar
> "maksimal tiap halaman" DESIGN 12 wajib dipenuhi. Sketsa ASCII di bawah = urutan dan hubungan, bukan piksel.

### 8.0 `/` — Landing

**Tugas halaman ini:** dalam 5 detik pengunjung (dan juri) paham CircaDay dan **sudah mencoba**. Hero-nya adalah
**instrumen** — baterai 24 sel yang hidup (mesin energi asli) dengan penanda kopi yang bisa diseret di garis waktunya.

**Rasa:** alat ukur yang ramah. Bayangkan panel radio Braun atau papan instrumen misi NASA yang dibuat untuk keluarga:
garis tipis, skala jam yang rapi, satu tokoh yang bereaksi. "Keren" datang dari **interaksi langsung, skala besar, dan
ketelitian**, bukan dari efek.

**Ritme bagian (K4):** hero terbelah 5/7 → lebar penuh → terbelah 4/8 → lebar penuh (puncak) → kolom sempit → penutup lebar.

#### Desktop 1440×900 — lipatan pertama
```
┌ TOP BAR (64px, di atas `bg`) ─────────────────────────────────────────────┐
│ [tokoh] CircaDay                                   Cara kerja   Privasi  [Buka simulator]
├ HERO (`bg` polos), 12 kolom, tinggi = 100svh − 64px, isi di tengah vertikal ───┤
│ kolom 1–5                          │ kolom 6–12: INSTRUMEN (PANGGUNG stage, r 4 + potong)│
│                                    │ ┌──────────────────────────────────────────────┐  │
│ Lihat kapan                        │ │ [Tokoh 120]  Energimu tinggal 4%              │  │
│ energimu habis,                    │ │              saat tidur jam 00.00             │  │
│ sebelum benar-                     │ │              Kesiapan tidur 70                │  │
│ benar habis.        (h1 64–72px)   │ │ ┌ BATERAI 24 SEL, tinggi 104 ─────────────┐▐  │  │
│                                    │ │ └─────────────────────────────────────────┘   │  │
│ CircaDay menghitung baterai        │ │ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  │  │  skala jam (tick tiap jam)
│ energimu dari tidur, kopi, layar,  │ │ 06.00      12.00      18.00      00.00        │  │
│ dan tugas.                         │ │                 [☕]  ← seret                  │  │  penanda kopi (K9)
│                                    │ │ Contoh: tidur 5 jam, kopi sore, HP sampai     │  │
│ [Buka simulator]                   │ │ larut.                                        │  │
│ Lihat contoh hari yang melelahkan  │ └──────────────────────────────────────────────┘  │
└────────────────────────────────────┴─────────────────────────────────────────────────────┘
```
- Kolom teks di **kiri**, rata atas dengan tepi atas instrumen. h1 4 baris pada 72px tidak boleh: atur lebar kolom
  agar h1 3–4 baris dengan `text-wrap: balance`, maksimal tinggi blok teks = tinggi instrumen.
- Instrumen adalah **satu panggung gelap** (`stage`, radius 4 + sudut terpotong DESIGN 4.7, padding 32, DESIGN 7 varian `stage-hero`), bukan kartu bertumpuk. Di dalamnya tidak ada panel lain. Angka 4% memakai **angka panggung** (DESIGN 3) dan tokoh 200px (mobile 120px).
- **Seluruh instrumen dan tombol "Buka simulator" terlihat tanpa scroll** di 1440×900, 1280×800, dan 1024×768.

#### Mobile 375×812 — lipatan pertama
```
[tokoh] CircaDay                    [Buka]      ← top bar 56px, tombol kecil
Lihat kapan energimu habis,                     ← h1 34–40px, 3 baris
sebelum benar-benar habis.
┌ INSTRUMEN ─────────────────────────┐
│ [Tokoh 72] Energimu tinggal 4%      │
│            saat tidur jam 00.00     │
│ ┌ BATERAI 24 SEL, tinggi 72 ─────┐▐ │
│ └────────────────────────────────┘  │
│ 06.00   12.00   18.00   00.00       │
│            [☕] ← seret              │
└─────────────────────────────────────┘
[Buka simulator]                                 ← tombol penuh lebar 56px
Lihat contoh hari yang melelahkan
(Sub-judul pindah ke bawah tombol, di luar lipatan pertama)
```

#### Instrumen (bintang halaman)
- `Battery24` varian `hero` + `simulate()` asli dengan preset "Begadang & Ngopi Sore" (`lib/cms/fallback.ts`, tanpa jaringan).
- **Skala jam** di bawah baterai: garis tick 1px `ink-2` tiap jam sejajar pusat sel, tick lebih panjang + label tiap 6 jam.
- **Penanda kopi yang bisa diseret** (K9) — inilah slider-nya:
  - Bentuk: lingkaran 40px `surface`, garis 2px `ink`, ikon `coffee` 20px, dengan garis tegak putus-putus naik ke sel jamnya.
  - Diseret sepanjang skala jam (rentang 08.00–20.00, langkah 15 menit, menempel ke kelipatan 15 menit). Ujung kiri di luar rentang = zona "Tanpa kopi" (penanda berubah jadi `coffee` dicoret).
  - Saat diseret: label waktu muncul di atas penanda (`13.30`), sel/headline/tokoh dihitung ulang setiap frame (< 16 ms, tanpa transisi warna).
  - Aksesibilitas: `role="slider"`, `aria-label="Jam kopi terakhir"`, `aria-valuetext="13.30"`, panah kiri/kanan = 15 menit, `PageUp/PageDown` = 1 jam, `Home` = "Tanpa kopi". Area sentuh 48px.
  - Setelah pertama kali diseret: muncul baris kecil di bawah baterai `Naik 14 poin dari 4%.` (teks, bukan badge) dan petunjuk "← seret" hilang permanen (sessionStorage).
- Tokoh 200px desktop / 120px mobile (DESIGN 8.3): isi, ekspresi, mata (2.1), kedip M10, napas M11, dan reaksi M12 mengikuti hasil. Rangkaian pembuka = DESIGN 9.3.
- Hero tidak menulis ke store. "Buka simulator" → `/hari-ini`. "Lihat contoh hari yang melelahkan" → `/hari-ini?demo=1`.

#### Bagian 2 — "Satu hari, 24 sel" (lebar penuh, latar `surface` selebar layar)
- Susunan: judul + satu kalimat di kiri atas (kolom 1–4), lalu **baterai beranotasi besar selebar 1120px, tinggi 140px**.
- Anotasi gaya gambar teknik: garis 1px `ink` dengan titik 4px, label 15px `ink` di atas **dan** di bawah baterai secara bergantian supaya tidak bertabrakan: `Satu sel = satu jam`, `Warna = sisa energi`, `Batas kopi`, `HP off`, `Waktu tidur`, `Sel tidur mengisi ulang`.
- Legenda zona dengan rentang angka di satu baris di bawahnya.
- Mobile: baterai tetap mendatar selebar layar; anotasi jadi daftar di bawahnya, tiap item diawali penanda yang sama (kotak warna / ikon), bukan nomor.

#### Bagian 3 — "Neraca energi" (terbelah 4/8)
- Kiri (kolom 1–4, `position: sticky` saat scroll di desktop): judul `Yang menguras dan mengisi energimu` + satu kalimat.
- Kanan (kolom 5–12): **satu panel** berisi diagram neraca: sumbu tegak di tengah; faktor penguras sebagai batang sel yang tumbuh **ke kiri** dari sumbu, faktor pengisi **ke kanan**. Tiap baris: nama faktor (17px), batang 1–4 sel (sel 20×28px, warna `cell-habis` untuk penguras, `cell-segar` untuk pengisi), satu kalimat 15px.
- Besar batang dihitung dari `DEFAULT_CONSTANTS` (bukan karangan). Baris kopi: batang kanan bergaris putus-putus + teks `naik, lalu turun lagi`.
- Mobile: sumbu tetap di tengah, nama faktor di atas batang.

#### Bagian 4 — "Satu perubahan kecil, malamnya beda" (lebar penuh, puncak halaman)
- Latar `band`. Dua baterai **ukuran penuh** (tinggi 88px, bukan mini) ditumpuk dengan sumbu jam yang sama:
  baris 1 `Hari ini · kopi jam 16.00`, baris 2 `Kalau kopi jam 13.00`.
- Di kanan tiap baterai, angka besar Gabarito 48px: `4%` (`accent-text`) dan `18%` (`ink`), lalu label `saat tidur`.
- Sel yang membaik di baris 2: garis putus-putus 2px + `arrow-up`. Garis tegak tipis menghubungkan kolom jam tidur kedua baterai.
- Di bawah: `Kesiapan tidur 70 → 85.` + tombol sekunder **"Coba sendiri di simulator"** → `/hari-ini?demo=1&gimana=kopi-13`.
- Mobile: dua baterai tetap bertumpuk, angka pindah ke atas tiap baterai.

#### Bagian 5 — "Kamera dan mikrofon tetap di perangkatmu" (kolom sempit 720px)
- Diagram mendatar di desktop, tegak di mobile. Semua label **≥ 15px** (bukan 13px). Kotak radius 4px, garis 1,5px `ink`.
- Dua paragraf pendek (maks 65ch) + tautan "Baca halaman privasi".

#### Bagian "Kenapa bisa dipercaya" (tambahan 15 Des, FR-47) — sebelum Penutup
Menjawab "ga ada landasan ilmiahnya". Terbelah 7/5, tanpa kartu:
- Kiri: judul dua bobot `Bukan tebakan. **Dibangun dari riset tidur.**`, lalu 4–5 baris faktor dipisah garis rambut:
  nama faktor (bold) · satu kalimat temuan · sumber singkat (`Borbély 1982`) dalam `text-ink-3` tabular. Baris terakhir
  jujur: `Bobot angkanya masih perkiraan awal dan bisa dikalibrasi.`
- Kanan: kurva dua proses kecil (tekanan tidur naik saat terjaga, turun saat tidur) yang **terus bergerak pelan** (DESIGN 9.4)
  dengan titik "sekarang" berjalan. Bukan ilustrasi; data dari mesin (`simulateDay` contoh).
- Tautan teks `Lihat cara kerjanya →` ke `/cara-kerja`.

#### Penutup (lebar penuh)
- Pita `band`, lanskap bukit satu hue di dasar, **tokoh 96px berdiri di puncak bukit** dengan ekspresi Segar (momen kecil, statis).
- Judul `Mulai dari hari ini. Tanpa akun.` + satu tombol "Buka simulator".
- Footer satu baris 14px `ink-2`.

#### Gerak di landing
- **Satu urutan pembuka saja** (sekali per sesi): (1) 24 sel terisi kiri → kanan (`stagger(0.02)`, tiap sel 180ms `--ease-out`); (2) penanda kopi turun melengkung (aturan no. 17–18) dari atas instrumen ke jam 16.00; (3) sel sore berubah ke Kehabisan dan angka headline bergulir ke 4%; (4) penanda bergeser sedikit ke kiri-kanan sekali (±8px, 400ms) sebagai petunjuk bisa diseret. Total ≤ 1,6 detik. Pengecualian sadar atas batas 300ms (aturan no. 5) karena momen pembuka. Bisa diinterupsi: begitu pengguna menyentuh penanda, urutan langsung selesai.
- Mata tokoh mengikuti kursor (2.1). Slider, tooltip, sel membaik mengikuti aturan simulator.
- **Tidak ada** fade/slide saat scroll (slop no. 19), parallax, video latar, atau glow. Bagian di bawah hero tampil langsung.
- `prefers-reduced-motion`: semua langsung di keadaan akhir, tanpa urutan pembuka; mata diam.

#### Teks (final, boleh dipoles tapi tetap pendek)
| Tempat | Teks |
|---|---|
| h1 | Lihat kapan energimu habis, sebelum benar-benar habis. |
| Sub | CircaDay menghitung baterai energimu dari tidur, kopi, layar, dan tugas. Geser jam kopinya, lihat bedanya. |
| Bagian 2 | Satu hari, 24 sel |
| Bagian 3 | Yang menguras dan mengisi energimu (diagram: neraca energi) |
| Bagian 4 | Satu perubahan kecil, malamnya beda |
| Bagian 5 | Kamera dan mikrofon tetap di perangkatmu |
| Penutup | Mulai dari hari ini. Tanpa akun. |

#### Meta & performa
- `title`: `CircaDay — Simulator baterai energi 24 jam`; `description` satu kalimat sub; OG 1200×630 (aturan UI no. 10).
- Halaman Server Component; hanya hero yang Client Component (engine ±10 KB). JS klien landing < 90 KB gz. LCP = teks h1 (bukan gambar). Tidak ada gambar raster.
- Lighthouse mobile landing: Performance ≥ 95, Accessibility ≥ 95.

#### Anti-slop khusus landing (cek sebelum selesai)
- [ ] Tidak ada eyebrow/pil di atas h1, tidak ada "Powered by AI", tidak ada ✨.
- [ ] Tidak ada tiga kartu fitur berikon, tidak ada testimoni atau statistik karangan.
- [ ] Semua angka dari mesin; data contoh diberi label.
- [ ] Instrumen + tombol "Buka simulator" terlihat tanpa scroll di 1440×900, 1024×768, dan 375×812 (K1).
- [ ] Hero bisa dicoba dengan menyeret penanda kopi, tanpa klik lain (K9).
- [ ] Tidak ada dua bagian berurutan dengan susunan sama (K4); tidak ada separuh layar kosong (K2).
- [ ] Teks lolos kamus istilah DESIGN.md 9 (tanpa "revolusioner", "optimal", tanda seru).

### 8.1 `/hari-ini` — Hari ini (simulator)

Halaman utama sekaligus inti penilaian. Tanpa login, langsung bisa dipakai (FR-01).
**Bintang:** baterai 24 sel + garis waktu yang penanda-penandanya bisa diseret. **Momen khas:** menyeret penanda kopi /
HP off di garis waktu → sel berubah warna saat itu juga → headline berganti → tokoh bereaksi.

#### Desktop 1440×900 — lipatan pertama
```
┌ TOP BAR 64 ──────────────────────────────────────────────────────────────────────────┐
├ PANGGUNG (stage, r 4 + potong), 12 kolom ────────────────────────────────────────────┤
│ kolom 1–8                                              │ kolom 9–12 (rata kanan)      │
│ Energimu tinggal 4% saat tidur jam 23.00  (h1 40px)    │        [Tokoh 128]           │
│ Kopi jam 4 sore dan HP sampai larut paling banyak      │  Kesiapan tidur   70         │  angka Gabarito 32
│ menguras energimu.                       (17px ink-2)  │  Lihat detail                │
│ [Gimana kalau]  [Pilih skenario ▾]                     │                              │
│                                                                                       │
│ Sekarang ▾                                                                            │  label di atas sel
│ ┌ BATERAI 24 SEL, tinggi 112 ───────────────────────────────────────────────────────┐▐│
│ └───────────────────────────────────────────────────────────────────────────────────┘ │
│ | | | | | | | | | | | | | | | | | | | | | | | |    ← skala jam (tick tiap jam)         │
│ 06.00         12.00         18.00         00.00         03.00                         │
│              [☕ 16.00]                   [📵 22.00]  ●tidur 23.00                       │  GARIS WAKTU: penanda
│ ■ Segar ■ Cukup ■ Mulai lelah ■ Kehabisan ■ Tidur        Segar sampai 11.00, …        │  1 baris: legenda | ringkasan
└───────────────────────────────────────────────────────────────────────────────────────┘
┌ KALIMAT HARI INI (lebar penuh, panel) ───────────────────────────────────────────────┐
│ Hari ini aku bangun jam [06.00], tidur [7 jam], main HP [6 jam, sedang],              │
│ HP off jam [22.00], dan rasanya [biasa saja].                     Tambah catatan       │
└───────────────────────────────────────────────────────────────────────────────────────┘
```
- Seluruh blok di atas (headline, tokoh, baterai, garis waktu, legenda) duduk di **satu panggung gelap** 12 kolom (DESIGN 7 varian `stage-full`). Headline tampil sebagai label instrumen + **angka panggung** + kata zona (DESIGN 7 ①②③); `<h1>` tetap berisi kalimat utuh untuk pembaca layar. Tokoh 144px.
- Lipatan pertama 1440×900 wajib memuat: headline, tokoh, kesiapan tidur, tombol "Gimana kalau", baterai, garis waktu, legenda (K1).
- Di bawah baterai **hanya** garis waktu + satu baris legenda/ringkasan (K5). Ringkasan zona yang panjang dipotong satu baris dengan elipsis di layar; versi lengkapnya ada di `sr-only` dan "Lihat detail".

#### Mobile 375×812 — lipatan pertama
```
[logo]                                   [akun]
Energimu tinggal 33%           [Tokoh 80]      ← h1 28px, tokoh kanan atas
saat tidur jam 23.00
Kurang tidur dan layar 6 jam paling menguras.   ← maks 2 baris
┌ BATERAI, tinggi 72, sel jarak 2px ─────────┐▐
└────────────────────────────────────────────┘
06.00     12.00     18.00     00.00
      [☕]             [📵]  ●
[Gimana kalau]  [Skenario ▾]                    ← dua pil sama tinggi, satu baris
Kesiapan tidur 70 · Lihat detail
```
- "Ini contoh dari nilai bawaan…" **tidak** di antara tombol dan baterai (menurunkan baterai). Pindahkan ke kalimat hari ini (lihat di bawah).
- Legenda di mobile: satu baris yang bisa di-scroll menyamping **di dalam wadahnya sendiri** (bukan halaman), atau dua baris maksimal.

#### Garis waktu (K9) — bagian dari Battery24 varian `full`
- Skala jam sama dengan landing (tick tiap jam, label tiap 6 jam di mobile, tiap 3 jam di desktop).
- Penanda: `coffee` (kopi terakhir), `smartphone-off` (HP off), titik `accent` + `moon` (tidur). Bentuk penanda = lingkaran 36px (mobile 40px) dengan garis tegak putus-putus ke sel jamnya.
- **Mode biasa:** penanda hanya menunjukkan; klik penanda = tooltip penjelas (`Batas kopi hari ini 14.00. Kopimu jam 16.00 masih tersisa 62 mg saat tidur.`).
- **Mode "Gimana kalau":** penanda kopi dan HP off **bisa diseret** (spesifikasi seret = penanda kopi landing 8.0). Muncul penanda ketiga `Tidur siang`: balok selebar durasinya (0–30 menit) yang bisa diseret posisinya dan ditarik ujung kanannya untuk mengubah durasi. Ketiganya `role="slider"` (FR-22 tetap terpenuhi: tiga pengatur, bisa keyboard).
- Penanda tidak boleh saling menutupi: jika jaraknya < 44px, yang belakangan pindah ke baris kedua garis waktu.

#### Headline & Penjelasan Zona Merah (FR-21, revisi uji pengguna 15 Des)
- **Dua angka berlabel sejajar:** angka besar panggung adalah `energyAtBed` dengan label dua baris tegas di atasnya: baris keterangan singkat + **`Saat tidur nanti · {jamTidur}`** (`text-on-stage`, bukan `text-on-stage-2` pudar); di sebelahnya tampil **Energimu sekarang** berlabel **`Sekarang · {jamSekarang}`** berukuran **28–32px** bold (`Gabarito`) berwarna sesuai zona sekarang (`stage-segar`, `stage-cukup`, `on-stage-2`, atau `accent`). `<h1>` `sr-only` tetap menyebut keduanya beserta jamnya.
- **Kalimat sebab mulai zona merah (`describeRedZoneOnset`):** di bawah pasangan angka, tampil satu kalimat menunjuk jam pertama baris terjaga yang masuk `Kehabisan` beserta penguras terbesarnya (mis. `Mulai Kehabisan sejak 16.00, terkuras paparan layar dan terjaga panjang.` atau `..., setelah kopi terakhir habis efeknya.`). Jika seluruh jam terjaga aman: `Energimu aman sampai tidur.`
- **Penanda baterai `full`/`stage-full`:** di atas bodi 24 sel terdapat penanda **`Sekarang`** dan **`Tidur`** tepat di atas sel masing-masing (digabung bila jatuh di sel yang sama). Di bawah rentang sel `Kehabisan` sebelum tidur tampil kurung bawah tipis berlabel **`zona merah`** yang meluncur mulus melalui proyeksi `layout` Motion (`DESIGN.md` 9.5, tidak lompat).
- Angka bergulir (`RollingNumber`, DESIGN 9.5). Dropdown "Contoh hari" selalu memberi keterangan `saat tidur` pada persentase pratinjau.

#### Mode "Gimana kalau" (FR-22, README 4.10)
- Toggle "Gimana kalau" aktif → pita hero mendapat garis putus-putus tipis di tepi atas baterai sebagai tanda "ini simulasi", penanda berubah jadi bisa diseret (ada pegangan kecil `grip-vertical` di sisinya), dan di bawah legenda muncul **satu baris**:
  `Menampilkan: kopi jam 13.00, tidur siang 20 menit, HP off 21.00.   [Kembalikan]`
- Baterai menampilkan **hasil** `applyWhatIf`. Sel yang zonanya membaik: garis putus-putus 2px `ink` + `arrow-up` 14px (desktop) / garis saja (mobile). Tooltip sel: `Jadi 42% (sebelumnya 22%)`.
- **Headline berganti** (aturan no. 14 + 16): `Kalau kopi jam 1 siang, energimu jadi 18% saat tidur` + `Naik 14 poin dari 4%. Kesiapan tidur 70 → 85.` Kalimat menyebut tuas yang paling berdampak.
- Tokoh ikut berubah. "Kembalikan" = penanda kembali ke posisi asli (tetap di mode). Mematikan toggle keluar dari mode. **Data asli tidak pernah ditimpa.**
- Tidak ada kopi hari itu → penanda kopi tidak muncul; baris info menulis `Belum ada kopi hari ini.`
- Hitung ulang < 16 ms; saat diseret tidak ada transisi warna sel.
- Parameter `?gimana=kopi-13` (dari landing) menyalakan mode dengan penanda kopi di 13.00.

#### Kalimat hari ini (FR-05) — pengganti panel "Hari ini kamu"
- Panel lebar penuh tepat di bawah pita hero. Isinya **satu kalimat isian** 20px (mobile 17px, line-height 1.8):
  `Hari ini aku bangun jam [06.00], tidur [7 jam], main HP [6 jam, sedang], HP off jam [22.00], dan rasanya [biasa saja].`
- Setiap `[nilai]` adalah tombol bergaris bawah putus-putus (bukan pil), teks `ink` 500. Klik → popover kecil berisi **satu** pengatur untuk nilai itu (pemilih jam 15 menit, stepper jam tidur 3–10 langkah 0,5, segmented intensitas, segmented perasaan). Perubahan langsung terlihat di baterai (optimistis) dan tersimpan otomatis; toast hanya jika gagal.
- Validasi `dailyLogSchema` per nilai; pesan error tampil di popover.
- Selama check-in belum pernah disimpan, di bawah kalimat ada satu baris 15px `ink-2`: `Ini masih nilai bawaan. Ketuk angka yang berwarna untuk menyesuaikan.` Hilang setelah satu nilai diubah.
- "Tambah catatan" (tombol teks, kanan) membuka micro-journal (FR-08) sebaris: textarea 280 karakter + penghitung + teks `Hanya dikirim ke AI jika kamu mengizinkan di Pengaturan.`
- Sheet check-in lengkap tetap ada untuk keyboard/pembaca layar: tombol teks "Ubah semua" di akhir kalimat.

#### Tata letak tiga zona (revisi 14 Des, menggantikan "Area bawah" yang menumpuk)
Temuan uji pengguna: "fiturnya banyak, tapi penyajiannya cuma ditumpuk ke bawah". Halaman disusun mengikuti alur
**KONDISIMU → ENERGIMU → LAKUKAN INI**, sehingga setiap perubahan input langsung terlihat efeknya.

```
┌ TOP BAR ───────────────────────────────────────────────────────────────────────────────┐
├ ENERGIMU: PANGGUNG stage-full 12 kolom (seperti lipatan pertama di atas) ────────────────┤
│ ...headline, tokoh, baterai 24 sel, garis waktu, legenda...                              │
└──────────────────────────────────────────────────────────────────────────────────────────┘
   saat di-scroll melewati panggung → INSTRUMEN RINGKAS sticky di bawah top bar (64px):
   [24 sel mini] Sekarang 32% · Saat tidur 4% · Kehabisan · Kesiapan tidur 70   [Coba ubah kebiasaan]  (tanpa tokoh)

┌ kolom 1–5: KONDISIMU ──────────────────┐ ┌ kolom 6–12: LAKUKAN INI ──────────────────────┐
│ Kondisimu  (judul zona, dua bobot)      │ │ Lakukan ini                                     │
│ Yang kamu isi di sini mengubah baterai. │ │ Saran dari baterai hari ini.                    │
│ ─ Kalimat hari ini (kalimat isian)      │ │ ─ Lakukan sekarang: 1–3 langkah 1 baris         │
│ ─ Kopi hari ini (daftar + tambah cepat) │ │   + efek pendek di kanan ("+4 poin", "+6–10%")  │
│ ─ Cek kondisimu: Scan wajah · Cek bising│ │ ─ Saran untukmu: judul 16px + "Selengkapnya"    │
│   · Mode kerja (baris, bukan kartu)     │ │ ─ Jadwal hari ini: 3 tugas terdekat + "Lihat    │
│                                         │ │   semua (N)" + Tambah tugas & Atur otomatis     │
│                                         │ │ ─ Pengingat (dilipat, 3 sakelar)                │
└─────────────────────────────────────────┘ └─────────────────────────────────────────────────┘
```
- **Dua zona = dua wadah**, bukan banyak kartu. Isi tiap zona adalah **baris bergaris rambut** (sub-judul 17/600 +
  isi), bukan panel di dalam panel. Maks satu Panel utama per zona boleh bersudut terpotong (DESIGN 4.7).
- Zona kiri lebih sempit (input), zona kanan lebih lebar (hasil). Keduanya `items-start`; zona kiri **sticky**
  (`top` = top bar + instrumen ringkas) bila lebih pendek dari kanan, sehingga input tetap terjangkau.
- **Instrumen ringkas (`CompactInstrumentBar`)**: muncul mulus (meluncur turun + memudar) saat panggung keluar layar, hilang saat panggung kembali. Menampilkan **dua nilai berlabel**: `Sekarang {nowPct}%` (berwarna zona sekarang) dan `Saat tidur {bedPct}% · {Zona}` + Kesiapan tidur. Di mobile (`<640px`), 24 sel mini boleh disembunyikan, namun label **`Saat tidur`** (atau ringkas `Tidur {bedPct}%` di lebar `<390px`) wajib tetap tampil bersama `Sekarang {nowPct}%`. Angka & sel ikut berubah live saat input diubah (`RollingNumber`, transisi sel). Klik → scroll halus ke panggung. Bukan panggung kedua (tinggi 64px, latar `stage`, tanpa tokoh), jadi aturan "maks 1 panggung per lipatan" tetap terpenuhi.
- **Hubungan sebab-akibat terlihat**: mengubah nilai di Kondisimu → sel yang berubah di instrumen ringkas berkedip
  lembut sekali (M3) dan baris "Lakukan sekarang" yang terdampak ditandai `diperbarui` 1,2 detik.
- **1024px**: tetap dua zona (5+7). **768px**: dua zona 6+6.
- **Mobile (< 768px)**: panggung → instrumen ringkas sticky → **kontrol bersegmen sticky** `Kondisimu | Lakukan ini`
  (indikator meluncur). Isi zona berganti dengan geser horizontal mulus (arah sesuai segmen), bukan ditumpuk.
  Usap kiri/kanan di area isi ikut mengganti segmen. Bawaan: `Kondisimu` saat data kosong, `Lakukan ini` saat
  sudah ada data.
- Kunjungan pertama (kosong): zona Lakukan ini menampilkan satu keadaan kosong ("Isi kondisimu dulu, sarannya
  muncul di sini") alih-alih panel-panel kosong.

- **Jadwal hari ini (FR-07, FR-25):**
  - Bawaan menampilkan **3 tugas berikutnya yang belum selesai**, diurutkan dari jam terdekat terhadap jam sekarang (1 baris `truncate` per tugas); tugas selebihnya, tugas selesai, dan tugas yang digeser ke besok dilipat di balik tombol teks `Lihat semua (N)` / `Tutup` (animasi tinggi mulus `AnimatePresence` + `EASE_OUT`, mati saat reduced motion).
  - Saat diam hanya satu baris input `Tambah tugas, tekan Enter…` sebaris dengan tombol `Atur jadwal otomatis` (K6 & K7: tombol tampil bila ada ≥ 2 tugas belum selesai). Setelah mulai mengetik, muncul tombol Simpan + segmented beban (Ringan/Sedang/Berat, bawaan Sedang) dan pemilih jam opsional.
  - Baris tugas: checkbox, judul (1 baris `truncate`, tooltip judul penuh), beban (`ink-2`), jam (rata kanan), hapus. Tugas yang punya jam juga muncul sebagai **tick kecil persegi** di garis waktu baterai pada jamnya (uniform connectedness). Tugas berat di jam Kehabisan menampilkan `Jam ini energimu sedang habis.`.
- **Saran untukmu (FR-26):** bawaan ringkas — judul saran 16px + tombol teks `Selengkapnya` (plus label sumber `Dari AI` / `Saran lokal`). Saat dibuka dengan animasi tinggi mulus, tampil paragraf penjelasan, tombol aksi sekunder, dan `Perbarui saran` (cache 10 menit). Status memuat dan keadaan tanpa saran tetap berfungsi.
- **Lakukan sekarang:** 1 baris per langkah (`min-h 48px`), judul 16px di kiri (`truncate`), efek singkat di kanan (`+4 poin`, `+6–10%`, `14px tabular`, warna segar bila positif; untuk `Sesi pemulihan 30 detik` disertai angka bonus `0/40%` di `sm+` tanpa blok duplikat "Isi ulang energi 30 detik" terpisah). Baris pertama berlatar `band` tipis.
- **Kopi hari ini (FR-06):** baris entri (nama, mg rata kanan, jam, hapus 44px). **Tambah cepat**: 3 tombol sekunder kecil (tinggi 40px, area 44px) berisi 3 item katalog yang paling sering dipakai — satu ketukan menambah kopi di **jam sekarang** lalu animasi lengkung ke sel jamnya. "Lainnya…" membuka combobox katalog + "Isi sendiri". Di bawah: `Sisa kafein saat tidur 62 mg · Batas kopi 14.00` (satu baris).
- **Cek kondisimu (FR-11/14):** di zona Kondisimu ("Cek kondisimu di perangkat"), baris bergaris untuk Scan wajah, Cek bising, dan Mode kerja: ikon 22px, nama 16px/500, subjudul ringkas `10 detik` / `10 detik · lelah 64` dan `5 detik` / `5 detik · bising` (tanpa mengulang `di perangkat` agar tidak pecah janggal di mobile kecil), tombol "Mulai scan" / "Mulai cek". **Isi ulang energi (FR-13)** diakses lewat langkah "Sesi pemulihan 30 detik" di `Lakukan sekarang` (tanpa blok duplikat terpisah).
- **Mobile:** lihat "Tata letak tiga zona" di atas (segmen `Kondisimu | Lakukan ini`, bukan tumpukan).

#### Kunjungan pertama: onboarding 30 detik (FR-46, tambahan 15 Des)
Masalah: pengguna baru langsung melihat baterai penuh + tugas yang tidak pernah ia isi ("data hardcode").
- **Tidak ada nilai karangan.** `createDefaultDailyLog` tidak lagi dipakai untuk mengisi tampilan pertama. Bila log hari ini
  belum ada, panggung menampilkan **baterai kosong bergaris putus-putus** (24 sel `cell-empty`) + tokoh Malu kecil di
  tempat tokoh biasa, dan panel pertanyaan di dalam panggung (bukan modal).
- **Tiga pertanyaan, satu per layar, meluncur horizontal** (`AnimatePresence`, arah maju/mundur):
  1. `Jam berapa kamu bangun tadi?` — pemilih jam besar (stepper 30 menit, bawaan = jam sekarang dibulatkan ke bawah, maks).
  2. `Semalam tidur berapa jam?` — 4 tombol pil `< 5`, `5–6`, `7–8`, `> 8` + stepper halus.
  3. `Sudah ngopi hari ini?` — `Belum` / `Sudah, jam …` (jam pil).
  Indikator langkah = 3 bar tipis yang terisi meluncur (bukan angka "1/3").
- Setiap jawaban **langsung mengisi sel** di baterai (sel menyala dari kiri sesuai jam bangun, warna sesuai energi) sehingga
  pengguna melihat sebab-akibat sejak awal. Selesai → toast `Baterai dihitung dari jawabanmu. Ubah kapan saja di kalimat hari ini.`
- Nilai lain (layar, kondisi mental, target tidur) memakai **profil** (FR-08) bila ada; bila tidak, kalimat hari ini
  menandai bagian itu `belum diisi` (garis bawah putus-putus `ink-3`) dan mesin memakai nilai netral yang disebut terang-terangan
  di "Lihat detail".
- Tautan kecil di bawah pertanyaan: `Lewati, pakai contoh hari` → mengisi contoh **dengan pita** `Data contoh · Kosongkan`.
  Semua data contoh (preset, mode demo) selalu memakai pita itu.
- Daftar tugas kosong secara bawaan: keadaan kosong `Belum ada tugas. Tambah satu, AI akan cari jam terbaiknya.` (tanpa ilustrasi).

#### Energi sekarang, hidup (FR-48)
- Di panggung, angka `Energimu sekarang` (28–32px berwarna zona sekarang) duduk sejajar di sebelah angka `Saat tidur nanti`, dihitung dari kurva per menit (interpolasi linear antar jam), angka bergulir saat berubah (DESIGN 9.5). Penunjuk "Sekarang" di atas sel baterai ikut bergeser tiap menit.
- Saat zona berganti (mis. masuk `Kehabisan`), tokoh berganti ekspresi dengan morf dan keterangan diperbarui; tanpa reload.
- `document.title` = `{nowPct}% sekarang · Hari ini — CircaDay`. Timer berhenti saat `visibilitychange` hidden; disinkron ulang saat kembali.
- Penurunan terlihat nyata di layar = bukti "live" untuk juri.

#### Pengingat (FR-36, naik ke P1)
- Baris `Ingatkan aku` di zona LAKUKAN INI: tiga sakelar kecil — `Batas kopi (14.00)`, `30 menit sebelum Kehabisan`,
  `Waktunya lepas layar (22.00)`; jamnya dari hasil mesin.
- Menyalakan sakelar pertama kali → sheet penjelasan dulu (`CircaDay akan mengirim notifikasi dari browser ini saja. Tidak ada
  server push.`) → baru `Notification.requestPermission()`. Ditolak → sakelar kembali mati + teks `Izin ditolak di browser.`
- Penjadwalan: `setTimeout` lokal dihitung ulang tiap kali hasil mesin berubah; hanya selama tab terbuka (jujur disebut di
  sheet). Notifikasi berisi satu kalimat + klik membuka `/hari-ini`. Tidak didukung → baris disembunyikan.

#### Mode kerja (FR-49, README 5.5)
- Tombol di zona KONDISIMU, di bawah Cek kondisimu: `Mode kerja` + teks kecil `Cek kondisi tiap 25 menit, kamera mati di antaranya`.
- Mulai → modal privasi yang sama dengan scan (FR-12) + pilihan sesi `25 / 50 menit` dan interval `15 / 25` (segmented).
- Saat aktif: **pita tipis menempel di bawah layar** (`fixed bottom-0`, tidak bertabrakan dengan instrumen ringkas & segmen mobile di atas; toast otomatis naik di atas pita via `--workmode-offset`): titik `accent` berdenyut pelan + `Mode kerja · Cek berikutnya 12.40 · sisa 38 menit` (ringkas `Cek 12.40 · 38 menit` di `<sm`) + ikon pause/stop 44×44px (bukan teks "Hentikan"). Pita meluncur masuk/keluar dari bawah.
- Saat cek: pratinjau kecil 160×120 muncul di pojok kanan tepat di atas pita (sheet mungil, radius 6px) dengan cincin hitung mundur 10 detik, lalu menutup sendiri, mematikan semua track kamera, dan menampilkan hasil satu baris di pita (`Mata lelah ringan · kepala tegak`).
- Pemicu jeda → notifikasi + toast `Kepalamu menunduk 10 menit terakhir. Jeda 30 detik?` [Isi ulang energi].
- Setelah sesi: ringkasan di toast (`Sesi Mode kerja selesai · 3 cek · 1 saran jeda.`) dan Indeks Kelelahan terakhir masuk ke kalimat hari ini.

#### Pilih skenario (FR-23)
Popover berisi preset dari CMS (`Begadang & Ngopi Sore`, `Hari Kerja Padat`, `Ritme Ideal`); tiap pilihan menampilkan **mini baterai** preset itu + satu kalimat, sehingga pilihannya terlihat sebelum diklik. Memilih = mengisi check-in, kopi, dan tugas dalam satu klik, lalu toast `Skenario “Begadang & Ngopi Sore” dipakai. [Batalkan]`. CMS gagal → `lib/cms/fallback.ts` tanpa pesan.

#### "Lihat detail" (FR-21, FR-24)
Sheet (mobile) / popover lebar (desktop): Kesiapan tidur + penjelasan, batas kopi, sisa kafein saat tidur, rata-rata energi, ringkasan zona lengkap, dan tabel 24 baris (jam, energi, zona, penguras utama) dengan angka rata kanan.

#### Mode demo (FR-32)
Tombol teks di top bar. Klik → dialog konfirmasi: `Isi 7 hari data contoh? Data yang ada akan diganti.` [Batal] [Isi data contoh]. Setelah aktif, pita tipis di bawah top bar: `Sedang memakai data contoh.` + tombol teks "Hapus data contoh" (reset, FR-32). Bagian 13.

### 8.2 `/recovery` — Isi ulang energi (FR-13, FR-15, FR-16, FR-17)

**Komposisi.** Bintang: daftar sesi + bonus hari ini. Momen khas: akhir sesi (lengkung "+8%" ke tokoh).
- **Desktop (terbelah 5/7):** kiri = h1, satu kalimat, **meter bonus** (10 sel mini mendatar, tiap sel = 4%, terisi sesuai bonus; angka `8 dari 40%` Gabarito 32) dan tokoh 112px dengan energi sekarang. Kanan = daftar sesi sebagai baris besar (tinggi 88px): ikon garis 32px, nama 20px/500, `Kamera · 30 detik · +8%` 15px, tombol "Mulai" (sekunder; baris pertama yang belum dilakukan hari ini = tombol utama). Suara latar = **satu strip tipis** di bawah daftar (bukan panel kedua yang setara).
- **Mobile:** h1 + meter bonus (sel penuh lebar) → daftar sesi → strip suara latar.
- **Lipatan pertama:** meter bonus + ketiga sesi terlihat di 1440×900 dan 375×812.
- **Sesi berjalan (layar penuh):** desktop terbelah 7/5 (video kiri, instruksi kanan, instruksi Gabarito 32px); mobile video 4:3 di atas, instruksi di bawah. Hitung mundur sebagai angka besar + garis progres, bukan cincin berwarna.


**Daftar (keadaan awal):**
```
h1 Isi ulang energi
Sesi singkat 30 detik. Energimu naik sesuai jenis sesi, maksimal 40% per hari.
Bonus hari ini: 8 dari 40%   ▓▓░░░░░░░░                 (garis progres, ink)
┌ PANEL ───────────────────────────────────────────────────────────┐
│ Peregangan leher   Kamera · 30 detik · +8%            [Mulai]    │
│ Senam mata         Kamera · 30 detik · +6%            [Mulai]    │
│ Napas perlahan     Mikrofon · 30 detik · +10%         [Mulai]    │
└──────────────────────────────────────────────────────────────────┘
┌ PANEL "Suara latar" (P1) ────────────────────────────────────────┐
│ Brown noise  [Putar]   Hujan lembut  [Putar]    Volume [──●──]   │
└──────────────────────────────────────────────────────────────────┘
```
Protokol dari CMS (yang dinonaktifkan admin tidak muncul). Kalau batas 40% tercapai: tombol "Mulai" tetap ada, teks berubah `Sesi tetap bisa dilakukan, bonus hari ini sudah penuh.`

**Sesi (halaman penuh, top bar disembunyikan, ada tombol "Hentikan" kiri atas):**
1. **Modal privasi** (FR-10) sebelum dialog izin browser: apa yang dipakai (kamera/mikrofon), bahwa video/audio tidak keluar dari perangkat, kamera mati otomatis setelah sesi, plus disclaimer. Tombol: [Pakai tanpa kamera] (sekunder, kiri) dan [Izinkan kamera] (utama).
2. **Berjalan:** kiri/atas video 4:3 (radius 4, overlay titik landmark FR-12 dengan tombol "Sembunyikan video"); kanan/bawah instruksi langkah besar (Gabarito 28px), `Langkah 2 dari 3`, garis progres langkah, dan indikator verifikasi teks (`Tahan… 2 detik lagi`). Langkah tidak lanjut sebelum terverifikasi (5.3).
3. **Mode tanpa sensor** (FR-15): sama, tanpa video; tiap langkah = hitung mundur besar + tombol "Lanjut" aktif saat hitungan selesai. Izin ditolak → langsung ke mode ini tanpa pesan error.
4. **Napas** (FR-16): lingkaran 240px di tengah, membesar 4 detik / mengecil 6 detik (`ease-in-out`); hembusan ke mikrofon membuat lingkaran bergetar halus. Teks `Tarik napas` / `Hembuskan`.
5. **Akhir (momen puncak):** tokoh baterai 112px dengan ekspresi naik satu tingkat, isi tokoh naik, "+8%" melengkung ke tokoh (animasi no. 17–18), kalimat `Energimu naik 8% jam 14.00.` Tombol [Kembali ke hari ini] (utama) dan [Sesi lain] (sekunder). Kamera sudah mati (`track.stop()`) sebelum layar ini muncul.

### 8.3 Scan lelah (dialog, FR-10/11/12/15)

**Komposisi.** Satu fokus: video + hitung mundur. Angka hitung mundur Gabarito 48px menempel di pojok kiri bawah video (di atas lapisan gelap tipis agar terbaca). Hasil menggantikan video di tempat yang sama (`popLayout`), bukan muncul di bawahnya. Tidak ada teks lain selain satu instruksi.

Dialog 560px (desktop) / sheet layar penuh (mobile).
1. Modal privasi (sama dengan 8.2) → izin browser.
2. Video 4:3 + overlay landmark, hitung mundur 10 detik besar di bawah video, teks `Lihat ke kamera dan berkedip seperti biasa.` Tombol "Sembunyikan video" dan "Batal".
3. Hasil: `Tingkat lelah 62` (angka bergulir) + kalimat zona (`Kamu cukup lelah. Baterai sudah disesuaikan.`), lalu tombol [Selesai]. Baterai di belakang sudah terbarui.
4. Wajah < 70% frame: `Wajahmu kurang terlihat. Coba di tempat lebih terang.` + [Coba lagi] [Isi manual].
5. Manual (FR-15): slider "Seberapa lelah kamu?" 0–100 dengan label ujung "Segar" dan "Sangat lelah" + [Simpan].

### 8.4 Cek bising (dialog, FR-14/15)

**Komposisi.** Sama dengan scan: satu area besar berisi lima batang level (tinggi 120px) + hitung mundur 48px; hasil menggantikan batang di tempat yang sama.

1. Modal privasi versi mikrofon.
2. Lima batang level sederhana (persegi panjang `ink`, bukan gelombang warna-warni) + hitung mundur 5 detik.
3. Hasil kategori besar: `Ruangan sedang` + kalimat dampak (`Bising sedang sedikit menambah lelah.`). Tidak menampilkan angka dBFS kecuali di `?debug=1`.
4. Manual: tiga pilihan Tenang / Sedang / Bising.

### 8.5 `/history` — Riwayat (FR-30, FR-31, FR-27, FR-33)

**Komposisi (menggantikan urutan sketsa di bawah).** Bintang: **peta energi 7×24**. Momen khas: menyorot satu hari di peta menyalakan baris arsipnya; klik → mini baterai membesar jadi detail.
- **Urutan & ritme:** filter + Unduh CSV (satu baris) → **peta energi lebar penuh** (sel desktop 40×28px, jarak 2px; label hari di kiri, jam di atas tiap 3 jam) → terbelah 8/4: grafik tren (kiri) + empat angka ringkas bertumpuk (kanan, Gabarito 32 + label) → kolom sempit 720px: pola minggu ini → arsip lebar penuh.
- **Mobile:** peta tetap 24 kolom (sel ±12px, jarak 1px, label jam tiap 6 jam); ketuk sel = tooltip di atas peta. Angka ringkas jadi kisi 2×2 (tanpa kartu, dipisah garis).
- **Lipatan pertama:** filter + peta utuh di 1440×900 dan 375×812.

```
h1 Riwayat
[7 hari] [30 hari] [Pilih tanggal]                 [Unduh CSV]
┌ PANEL "Tren energi" ─────────────────────────────────────────────┐
│ Grafik garis rata-rata energi per hari (Recharts, garis ink 2px, │
│ titik 6px, garis bantu 40 & 70 putus-putus border)               │
│ Ringkasan teks: Rata-rata 58, tertinggi Senin 71, terendah ...   │
│ ─────────────────────────────────────────────────────────────────│
│ Sesi pemulihan 9 │ Tidur rata-rata 6,4 jam │ Layar rata-rata 7 jam│  angka Gabarito 32 + label
│ Penguras terbesar minggu ini: layar malam hari                   │
└──────────────────────────────────────────────────────────────────┘
┌ PANEL "Peta energi minggu ini" ─────────────────────────────────┐
│ 7 baris hari × 24 kolom jam, warna zona (bagian 2.1)             │
└──────────────────────────────────────────────────────────────────┘
┌ PANEL "Pola minggu ini"  Dari AI ────────────────────────────────┐
│ 1. Energi turun di hari kamu ngopi setelah jam 3 sore.           │  (daftar biasa; bukan kartu)
│ 2. ...                                                           │
│ Coba minggu depan: HP off jam 22.00 selama 3 hari.               │
└──────────────────────────────────────────────────────────────────┘
┌ PANEL "Arsip harian" ────────────────────────────────────────────┐
│ Sen, 14 Des  [mini baterai 24 sel]  Rata-rata 58  Tidur 70   ›   │
│ ...                                                              │
└──────────────────────────────────────────────────────────────────┘
```
- Grafik dimuat lazy. Warna grafik hanya `ink` + area tipis `cell-cukup` 20% opasitas; tidak ada palet tambahan.
- Pola mingguan butuh ≥ 3 hari data; kurang dari itu: `Pola muncul setelah 3 hari tercatat. Sekarang baru {n}.`
- Klik baris arsip → halaman detail (sheet di mobile): baterai hari itu (tanpa mode Gimana kalau), check-in, kopi, tugas, catatan.
- "Unduh CSV" membuat file di klien (riwayat, kafein, tugas), nama `circaday-riwayat-YYYY-MM-DD.csv`.

### 8.6 `/settings` — Pengaturan (FR-09, FR-08, FR-35, FR-36, FR-42)

**Komposisi.** Bintang: **kalimat profil** + pratinjau. Momen khas: mengubah tipe ritme langsung menggeser mini baterai pratinjau.
- **Desktop:** kolom kiri 3/12 = daftar loncat sticky (Profil tubuh, AI & privasi, Tampilan, Akun, Hapus data; aktif = garis kiri 2px `ink` pada **tautan**, bukan pada kotak); kolom kanan maks 640px = panel-panel.
- **Profil tubuh sebagai kalimat isian** (pola sama dengan kalimat hari ini): `Aku tipe [pagi], sensitivitas kafeinku [normal], dan aku butuh tidur [8 jam].` Di kanan kalimat: mini baterai hari contoh yang dihitung ulang dengan profil ini (`Pratinjau hari yang sama`). Simpan otomatis; tidak ada tombol "Simpan profil".
- **Mobile:** daftar loncat jadi baris tab yang bisa di-scroll di dalam wadahnya; panel bertumpuk.

Satu kolom, lebar maks 640px, panel per kelompok:
1. **Profil tubuh** — Tipe ritme (Pagi / Tengah / Malam, dengan satu kalimat penjelas), Sensitivitas kafein (Rendah / Normal / Tinggi), Target tidur (jam). Tombol "Simpan profil".
2. **AI & privasi** — sakelar "Sertakan catatan harian saat meminta saran AI" (bawaan mati) + penjelasan apa yang dikirim. Tautan ke `/privacy`.
3. **Tampilan** — Tema: Siang / Malam / Otomatis setelah HP off (segmented).
4. **Pengingat** (P1, FR-36) — sakelar yang sama dengan baris `Ingatkan aku` di /hari-ini (satu store); tersembunyi jika Notification API tidak didukung. Pengaturan Mode kerja: interval & panjang sesi bawaan.
5. **Akun** — nama panggilan, email, ubah kata sandi, keluar. Rinciannya di 8.6.1.
6. **Hapus data** (paling bawah, terpisah 64px) — penjelasan apa yang terhapus, tombol sekunder bergaris `accent-text` "Hapus semua data". Dialog konfirmasi: untuk akun login wajib mengetik `HAPUS` (sesuai `deleteUserDataSchema`); tamu cukup konfirmasi. Tombol aksi "Hapus permanen" di kanan, "Batal" di kiri.

#### 8.6.1 Panel "Akun" & edit akun (tambahan di luar PRD, lihat DECISIONS)

**Tujuan:** pengguna bisa memberi nama panggilan dan mengganti kata sandi tanpa halaman baru.
Tidak ada ganti email, foto profil, atau data pribadi lain (prinsip data seminimal mungkin).

**Data yang dipakai (tanpa ubah database):**
| Data | Sumber | Catatan |
|---|---|---|
| Nama panggilan | `profiles.full_name` (kolom sudah ada) | Diubah lewat browser client: `supabase.from("profiles").update({ full_name }).eq("id", user.id)`. RLS `profiles_update_own` sudah mengizinkan. **Hanya kirim `full_name`**, jangan pernah kirim `email`/`role` (trigger `guard_role` menolak role, tapi `email` tidak dijaga). |
| Email | `auth.users.email` | Hanya dibaca. |
| Kata sandi | Supabase Auth | `supabase.auth.updateUser({ password })` dari browser; tidak perlu endpoint baru. |
| Peran | `profiles.role` | Hanya dibaca; menentukan tampilan juri. |
| Nama (tamu) | `profileStore.displayName` (localStorage) | Saat login pertama (FR-45): kalau `full_name` di server kosong, nama lokal diunggah. Kalau dua-duanya ada, server menang. |

##### A. Tampilan panel (di `/settings`, `id="akun"`)

**Belum masuk:**
```
┌ PANEL "Akun" ────────────────────────────────────────────────────┐
│ Tanpa akun. Datamu tersimpan di perangkat ini saja.              │
│ ─────────────────────────────────────────────────────────────────│
│ Nama panggilan          Keanu                          [Ubah]    │
│ ─────────────────────────────────────────────────────────────────│
│ Masuk supaya datamu tersimpan di akun dan bisa dibuka di          │
│ perangkat lain.                               [Masuk atau daftar]│
└──────────────────────────────────────────────────────────────────┘
```

**Sudah masuk (user/admin):**
```
┌ PANEL "Akun" ────────────────────────────────────────────────────┐
│ Nama panggilan          Keanu                          [Ubah]    │
│ ─────────────────────────────────────────────────────────────────│
│ Email                   keanu@contoh.com                         │
│                         Email tidak bisa diganti.                │
│ ─────────────────────────────────────────────────────────────────│
│ Kata sandi              ••••••••                       [Ubah]    │
│ ─────────────────────────────────────────────────────────────────│
│ Data                    Tersinkron 14.32                          │
│ ─────────────────────────────────────────────────────────────────│
│                                                       [Keluar]   │
└──────────────────────────────────────────────────────────────────┘
```

**Akun juri (`demo_admin`):**
```
┌ PANEL "Akun" ────────────────────────────────────────────────────┐
│ Akun juri                juri@contoh.com                         │
│ Akun ini dipakai bersama oleh semua juri, jadi nama dan kata     │
│ sandinya tidak bisa diubah.                                      │
│ ─────────────────────────────────────────────────────────────────│
│ Peran                   Juri (hanya melihat panel admin)         │
│ ─────────────────────────────────────────────────────────────────│
│                                                       [Keluar]   │
└──────────────────────────────────────────────────────────────────┘
```
- Baris = komponen "Baris daftar" (DESIGN.md 8): label kiri 15px `ink-2` lebar tetap 180px (mobile: label di atas nilai), nilai 17px `ink`, aksi tombol teks rata kanan.
- Tanpa nama: nilai tertulis `Belum diisi` (`ink-2`) dan tombol `Isi`.
- "Ubah" tombol teks dengan area sentuh 44px. Peran **admin** ditampilkan sebagai baris "Peran: Admin" + tautan "Buka panel admin".
- Panel "Hapus data" tetap terpisah di bawah (tips no. 5: tombol berbahaya jauh dari tombol simpan).

##### B. Ubah nama panggilan (edit sebaris)
1. "Ubah" → baris berubah jadi form sebaris (tanpa sheet):
   ```
   Nama panggilan   [Keanu_______________]  [Batal] [Simpan nama]
                    Dipakai di sapaan halaman Hari ini. Maks 24 karakter.   12/24
   ```
   Fokus langsung ke input, teks terpilih. `autocomplete="nickname"`, `maxLength=24`, `enterKeyHint="done"`.
2. Validasi (Zod `displayNameSchema` baru di `src/lib/schemas/account.ts`, dipakai klien saja):
   - `trim()`, 1–24 karakter; boleh huruf (Unicode, termasuk huruf beraksen), spasi, titik, tanda hubung, apostrof.
   - Spasi ganda dirapikan jadi satu. Tidak boleh hanya spasi.
   - Pesan error: `Nama hanya boleh berisi huruf, spasi, titik, tanda hubung, atau apostrof.` / `Nama maksimal 24 karakter.`
   - Validasi saat blur/submit, lalu ulang saat mengetik setelah error muncul (aturan UI no. 7).
3. Enter = simpan, Esc = batal (kembali ke nilai lama, fokus kembali ke tombol "Ubah").
4. Simpan **optimistis** (Lampiran B no. 6): nilai langsung tampil, tombol jadi "Menyimpan…" sampai server membalas.
   Gagal → nilai lama dikembalikan + toast `Nama belum tersimpan. Coba lagi.` + [Coba lagi]. Tamu: langsung tersimpan lokal, tanpa request.
5. "Hapus nama" (tombol teks kecil di bawah input, hanya jika ada nama) → simpan `full_name = ""`.
6. Nama tampil di:
   - Headline `/hari-ini`: `Keanu, energimu tinggal 4% saat tidur jam 23.00`. Nama > 12 karakter atau layar < 400px → nama dipotong dengan elipsis (`text-overflow`) agar headline tetap 2 baris.
   - Header menu akun di top bar: nama (500) + email (`ink-2`).
   - Toast setelah login: `Kamu masuk sebagai Keanu.` (bukan "Selamat datang", lihat DESIGN.md 9).
   - Tidak dikirim ke AI dan tidak masuk `system_logs`.

##### C. Ubah kata sandi (sheet)
Dibuka dari "Ubah" di baris kata sandi. Sheet mobile / dialog 480px desktop. Judul `Ubah kata sandi`.
```
Kata sandi sekarang        [••••••••••      ] (ikon mata)
Kata sandi baru            [••••••••••      ] (ikon mata)
  Minimal 8 karakter, berisi huruf dan angka.
  ✓ 8 karakter atau lebih   ✓ Ada huruf   ✗ Ada angka
Ulangi kata sandi baru     [••••••••••      ] (ikon mata)
☐ Keluarkan akun ini dari perangkat lain
                                  [Batal]   [Simpan kata sandi]
```
- Tiga input dalam satu `<form onSubmit>`; `autocomplete`: `current-password`, `new-password`, `new-password`. Di dalam form juga ada input `username` tersembunyi (`autocomplete="username"`, berisi email) agar pengelola kata sandi browser menyimpan ke akun yang benar.
- Ikon mata = tombol `aria-label="Tampilkan kata sandi"` / `"Sembunyikan kata sandi"` + `aria-pressed`; area sentuh 44px.
- Daftar syarat di bawah kata sandi baru diperbarui saat mengetik: ikon `check` / `x` + teks (bukan warna saja), `aria-live="polite"`. Tidak ada meteran kekuatan berwarna.
- Validasi Zod `passwordChangeSchema` (`src/lib/schemas/account.ts`):
  | Aturan | Pesan |
  |---|---|
  | Sekarang wajib diisi | `Isi kata sandi sekarang.` |
  | Baru ≥ 8 dan ≤ 72 karakter | `Kata sandi baru minimal 8 karakter.` / `Kata sandi maksimal 72 karakter.` |
  | Baru berisi huruf dan angka | `Tambahkan setidaknya satu huruf dan satu angka.` |
  | Baru ≠ sekarang | `Kata sandi baru harus berbeda dari yang sekarang.` |
  | Baru tidak memuat bagian depan email | `Jangan pakai bagian dari emailmu.` |
  | Ulangi = baru | `Kata sandi tidak sama.` |
- Atur juga **Supabase › Authentication › Minimum password length = 8** agar aturan server sama dengan klien (catat di BACKEND.md saat setup).
- **Alur simpan:**
  1. Validasi klien. Error → fokus ke input pertama yang salah, pesan terhubung `aria-describedby`.
  2. Tombol jadi `Menyimpan…`, semua input `readOnly` (bukan `disabled`, agar tetap terbaca pembaca layar).
  3. Cek kata sandi sekarang: `supabase.auth.signInWithPassword({ email, password: sekarang })`. Gagal → pesan di input pertama `Kata sandi sekarang salah.` (tidak membuka detail lain).
  4. `supabase.auth.updateUser({ password: baru })`.
  5. Jika dicentang: `supabase.auth.signOut({ scope: "others" })`.
  6. Sukses → sheet tertutup, fokus kembali ke tombol "Ubah", toast `Kata sandi sudah diganti.` (+ ` Perangkat lain sudah dikeluarkan.` jika dicentang).
- **Error dari Supabase → teks:**
  | Kode/keadaan | Pesan |
  |---|---|
  | `weak_password` | `Kata sandi ini terlalu mudah ditebak. Coba yang lain.` |
  | `same_password` | `Kata sandi baru harus berbeda dari yang sekarang.` |
  | `over_request_rate_limit` / 429 | `Terlalu banyak percobaan. Coba lagi dalam 1 menit.` + tombol nonaktif 60 detik dengan hitung mundur di label |
  | Sesi kedaluwarsa | `Sesi berakhir. Masuk lagi untuk mengganti kata sandi.` + tombol `Masuk lagi` |
  | Offline / jaringan | `Sedang offline. Kata sandi belum diganti.` + [Coba lagi] |
- Lima kali salah kata sandi sekarang berturut-turut → tombol simpan nonaktif 60 detik (di klien; batas server tetap dari Supabase).
- Menutup sheet saat ada isian → tidak perlu konfirmasi (kata sandi memang tidak disimpan); semua isian dihapus dari state saat sheet tertutup.
- Kata sandi tidak pernah disimpan di store, localStorage, log, atau dikirim ke endpoint CircaDay.

##### D. Keluar
- Tombol sekunder `Keluar` di panel Akun dan di menu akun top bar.
- Jika ada perubahan yang belum tersinkron (`statusStore.sync === "pending"`), dialog:
  `Ada data yang belum tersimpan ke akun. Kalau keluar sekarang, data itu tetap ada di perangkat ini sebagai data tanpa akun.` [Batal] [Keluar]
- Setelah keluar: `supabase.auth.signOut()` → kembali ke `/hari-ini`, toast `Kamu sudah keluar.` Data akun yang sudah tersinkron dihapus dari localStorage (perangkat bisa dipakai bersama); data tamu tidak tersentuh.

##### E. Akun juri (wajib, keamanan)
- UI: form nama & kata sandi **tidak dirender** untuk `demo_admin` (bukan sekadar disembunyikan dengan CSS).
- UI saja tidak cukup: juri tetap bisa memanggil `updateUser` dari DevTools. Maka **backend** (`POST /api/auth/demo`) wajib mengembalikan kata sandi dan `full_name` akun juri ke nilai env (`auth.admin.updateUserById` dengan service role) **sebelum** login juri. Dengan begitu tombol "Masuk sebagai juri" selalu berhasil walau ada yang mengganti kata sandinya. → tugas BE, catat di PROGRESS.

##### F. Aksesibilitas & tes
- Panel punya `h2` "Akun"; tiap baris = `<div role="group" aria-labelledby>`; status sinkron `aria-live="polite"`.
- Unit: `displayNameSchema` (huruf beraksen lolos, emoji/`<` ditolak, 25 karakter ditolak), `passwordChangeSchema` (semua baris tabel di atas).
- Komponen: Enter/Esc di edit nama; rollback saat gagal; tombol simpan nonaktif + label berubah; panel juri tidak berisi input.
- Manual: ganti kata sandi → keluar → masuk dengan sandi baru berhasil, sandi lama gagal; centang "perangkat lain" → tab lain keluar saat refresh; juri: tombol "Masuk sebagai juri" tetap berhasil setelah sandinya diganti lewat DevTools.

### 8.7 `/privacy` — Privasi (FR-43)

**Komposisi.** Kolom baca 680px; di desktop daftar isi sticky di kiri (3/12). Diagram aliran data yang sama dengan landing (bagian 5) di paling atas sebagai ringkasan visual.

Halaman bacaan, kolom 680px, judul + paragraf rata kiri, tanpa panel. Isi: disclaimer bukan alat medis; tabel aliran data (README 3.2): apa yang tetap di perangkat (video, audio, data tamu), apa yang dikirim (ringkasan angka ke AI, jurnal jika diizinkan, data akun jika login), apa yang dicatat server (log tanpa teks bebas); cara menghapus data. Tanggal pembaruan di akhir.

### 8.8 `/auth` — Masuk & daftar (FR-02, FR-04, FR-45)

**Komposisi.** Bintang: form + tokoh. Momen khas: **tokoh menutup mata saat kata sandi diketik** dan membuka mata saat "Tampilkan" ditekan (ekspresi garis, 120ms).
- **Desktop (terbelah 6/6):** kiri = pita `band` setinggi layar dengan lanskap bukit dan tokoh 160px berdiri di bukit; kanan = form 400px di tengah vertikal.
- **Mobile:** tokoh 96px di atas form; lanskap tipis di dasar layar.

Satu kolom 400px di tengah layar, tokoh 96px di atas.
- Tab "Masuk" / "Daftar". Email + kata sandi (label di atas, tombol tampilkan sandi), tombol utama "Masuk" / "Buat akun".
- Garis pemisah dengan teks `atau`, lalu tombol sekunder "Masuk sebagai juri" + teks kecil `Akun khusus penilai. Bisa melihat panel admin, tidak bisa mengubah.`
- Teks bawah: `Tidak wajib. Semua fitur bisa dipakai tanpa akun.` + tautan "Kembali ke hari ini".
- Setelah login pertama dengan data tamu: toast `Data di perangkat ini sudah disimpan ke akunmu.` (FR-45). Konflik diselesaikan otomatis (`updated_at` terbaru), tanpa dialog.
- Error login: `Email atau kata sandi salah.` di atas tombol, fokus pindah ke pesan.

### 8.9 `/admin` — Panel admin (FR-37, FR-38, FR-39, FR-40)

**Komposisi.** Lebih padat tetapi tetap satu bahasa visual.
- **Desktop:** rel tab tegak di kiri (200px) + area kerja. Di atas tabel Log AI: baris ringkasan teks `SUCCESS 42 · FALLBACK_LOCAL 7 · rata-rata 1.240 ms` (angka Gabarito 22px), lalu filter, lalu tabel.
- **Mobile:** tab jadi baris yang bisa di-scroll; tabel di wadah scroll sendiri dengan kolom pertama sticky.

Lebih padat, token sama. Layout: judul "Panel admin" + tabs (Konten, Konstanta, Log AI, Pengguna). Untuk `demo_admin`, pita di atas: `Mode juri: kamu bisa melihat semua, perubahan tidak disimpan.`
- **Konten (CMS)** — sub-tab: Protokol pemulihan, Katalog kafein, Skenario, Kartu saran. Tabel (baris 48px, garis antar baris, angka rata kanan), sakelar Aktif per baris, tombol "Tambah" membuka sheet form. Simpan oleh juri → API menolak → toast `Akun juri hanya bisa melihat. Perubahan tidak disimpan.`
- **Konstanta** (P1) — form bertabel: nama konstanta, deskripsi, nilai (input angka) dengan rentang di `ink-2`, validasi rentang saat blur. Pratinjau mini baterai skenario contoh berubah saat nilai diubah. Tombol "Simpan konstanta".
- **Log AI** — filter status (Semua / SUCCESS / FALLBACK_LOCAL), fitur, rentang waktu; tabel waktu, fitur, latensi (ms, rata kanan), status (teks + ikon `check` / `rotate-ccw`, bukan warna saja), alasan.
- **Pengguna** (P2) — statistik anonim + tabel peran dengan dropdown ubah peran.
- Mobile: tabel dibungkus scroll horizontal sendiri; kolom pertama sticky.

### 8.10 404 & error global

**Komposisi.** Lanskap bukit di dasar, tokoh 96px di bukit, satu kalimat, satu tombol. Tidak ada teks lain.

- `not-found.tsx`: tokoh 96px ekspresi "Mulai lelah", `Halaman ini tidak ada.` + tombol "Ke hari ini".
- `error.tsx`: `Ada yang tidak beres saat memuat halaman ini.` + [Coba lagi] + tautan ke hari ini. Data lokal tidak terhapus.

---

### 8.11 `/cara-kerja` — Cara kerja & dasar ilmiah (FR-47, tambahan 15 Des)
Halaman publik, tautan di footer, landing, dan tombol "Kenapa?" di simulator. **Bintang:** satu baterai contoh yang
faktornya bisa dinyalakan/dimatikan satu per satu. **Momen khas:** mematikan "Kafein" → sel sore meredup, sumbernya muncul.
- **Atas (panggung, lebar penuh):** Battery24 contoh + deretan sakelar faktor (`Kurang tidur`, `Ritme tubuh`, `Kafein`,
  `Layar malam`, `Bising`, `Kelelahan`). Tiap sakelar mengubah hasil mesin secara langsung (pakai `simulateDay` dengan faktor
  dinolkan — hanya untuk peragaan, tidak mengubah rumus).
- **Tengah:** rumus dalam bahasa biasa, satu baris per faktor (pemisah garis rambut, DESIGN 4.8):
  `Energi jam ini = energi jam lalu − kuras terjaga − kuras layar − kuras bising + dorongan kafein + ritme tubuh`.
  Setiap faktor: apa yang terjadi di tubuh (1 kalimat) · bagaimana CircaDay menghitungnya (1 kalimat + rumus monospace kecil
  opsional) · sumber (README 4.0). `id` anchor per faktor (`#kafein`) agar tombol "Kenapa?" bisa meloncat ke sana.
- **Bawah:** `Yang belum kami klaim` — jujur: bobot = perkiraan awal, bukan alat medis, kamera mengukur PERCLOS bukan diagnosis,
  dikalibrasi lewat panel admin. Lalu daftar pustaka lengkap (format APA singkat), teks biasa.
- **Tombol "Kenapa?"** di simulator: ikon `HelpCircle` 16px di samping tiap faktor di "Lihat detail" dan di kalimat hari ini;
  klik → popover 2 kalimat + sumber + `Selengkapnya →` (`/cara-kerja#faktor`).
- Tanpa tokoh, tanpa vektor (DESIGN 4.9 & 8.4).

## 9. Komponen kunci & keadaannya

### 9.1 Battery24

**Data masuk:** `result` dari `simulate()` (dan opsional `compare` dari `applyWhatIf()`), `bedTime`, `caffeineCutoff`, `screenOffTime`, entri kafein.

**Struktur visual** — **DESIGN.md v2 bagian 7 (anatomi instrumen) menggantikan detail visual di bawah** untuk varian panggung: bodi 112/80px garis `on-stage-2`, isi `stage-well`, ramp panggung, kilau `sheen`, sel tidur berarsir, penunjuk "Sekarang", skala jam bertingkat, penanda pil. Poin di bawah tetap berlaku untuk perilaku dan varian `mini`.
- Wadah (varian `mini`): `surface`, garis 1,5px `ink`, radius 6px. Tutup baterai di kanan.
- 24 sel (`rows[0..23]`, dimulai dari jam bangun). Sel = `flex-1`, radius 6px, jarak 4px (mobile 2px). Warna = token zona `rows[i].zone`; `phase === "tidur"` → `cell-tidur`.
- Sel saat ini (jam sekarang, hanya untuk tanggal hari ini): garis atas 3px `ink` di dalam sel + label kecil "Sekarang" di atas baterai.
- Sel terpilih: outline 2px `ink` offset 2px (zona Kehabisan: `accent`).
- Mode banding: sel yang zonanya membaik → garis putus-putus 2px `ink` + `arrow-up`. Sel yang memburuk → garis putus-putus 2px `accent` + `arrow-down` (jarang, tetap ditangani).
- Di bawah baterai, satu baris penanda yang sejajar sel: garis vertikal putus-putus + ikon + teks (`batas kopi 14.00`, `HP off 22.00`, titik `accent` + `tidur 23.00`). Penanda yang bertabrakan ditumpuk ke baris kedua.
- Label jam di bawah: tiap 3 jam (desktop) / 6 jam (mobile), format `06.00`.

**Interaksi**
- Pola roving tabindex: wadah `role="group"` `aria-label="Baterai energi 24 jam"`; tiap sel `<button>` dengan `aria-label="Jam 16.00, energi 22%, kehabisan"`. Hanya satu sel `tabIndex=0`.
- `←/→` pindah sel, `Home/End` ke awal/akhir, `Enter/Space` buka/tutup tooltip, `Esc` tutup. Tanpa animasi saat pindah (aturan animasi no. 6).
- Hover (pointer halus) atau tap → tooltip: baris 1 `16.00 · 22% · Kehabisan`; baris 2 dua penguras terbesar (`Layar −6 · Tugas berat −4`) dan dorongan (`Kopi +3`). Mode banding menambah `Sebelumnya 8%`.
- Sel di mobile: area sentuh diperluas vertikal (aturan UI no. 2); tooltip muncul di atas baterai, lebar penuh.

**Ringkasan teks** (wajib, NFR aksesibilitas): satu kalimat di bawah legenda yang dibangkitkan dari rentang zona berurutan, mis. `Segar 07.00–11.00, cukup sampai 16.00, mulai lelah sampai 19.00, kehabisan mulai 20.00, tidur 23.00.` Juga tabel tersembunyi (`sr-only`) 24 baris untuk pembaca layar.

**Varian**
| Varian | Pakai | Beda |
|---|---|---|
| `full` (= DESIGN `stage-full`) | `/hari-ini` | Semua di atas, di panggung |
| `hero` (= `stage-hero`) | Landing `/` | Seperti `full`, interaktif, data dari preset; tinggi 112px desktop |
| `annotated` / `compare` | Landing bagian 2 & 4, mode Gimana kalau | DESIGN 7 `stage-annotated` / `stage-compare` (sel hantu) |
| `mini` | Arsip riwayat, pratinjau admin | Tinggi 24px, garis 1,5px, radius 6px, sel radius 2px jarak 1px, tanpa interaksi, `aria-hidden` + teks ringkas di baris |
| `static` | Detail riwayat | Tooltip aktif, tanpa mode banding |

**Kinerja:** sel adalah komponen memo; hanya warna/kelas yang berubah. Tidak ada re-mount saat slider digeser.

### 9.2 Keadaan halaman & panel
| Keadaan | Tampilan |
|---|---|
| **Pertama kali buka** | Nilai bawaan check-in langsung menghasilkan baterai (bukan layar kosong). Kalimat hari ini menambahkan baris `Ini masih nilai bawaan. Ketuk angka yang berwarna untuk menyesuaikan.` (8.1). Tidak ada teks tambahan di pita hero. Hilang setelah satu nilai diubah. |
| **Kosong — tugas** | Tokoh 96px tidak dipakai di sini (terlalu sering). Teks `Belum ada tugas. Tambahkan supaya jadwalmu bisa disusun.` + form tambah tugas langsung terbuka. |
| **Kosong — kopi** | `Belum ada kopi hari ini.` + "+ Tambah kopi". |
| **Kosong — riwayat** | Tokoh 96px + `Belum ada riwayat. Isi hari ini dulu, nanti trennya muncul di sini.` + [Isi hari ini] + tombol teks "Pakai data contoh". |
| **Memuat — saran AI** | Kerangka 3 baris diam (`border`, radius 2px; tanpa shimmer dan tanpa denyut, sesuai aturan "tidak ada animasi berulang") + teks `Menyiapkan saran…`, maks 5 detik, lalu konten (AI atau saran lokal). |
| **Memuat — riwayat/admin** | Kerangka baris tabel. Grafik: kotak `border` setinggi grafik. |
| **Saran lokal** | Tampilan sama persis dengan AI; hanya label berubah ke "Saran lokal". Tidak ada pesan "AI gagal". |
| **Offline** | Simulator tetap jalan. Footer `Data: tersimpan lokal`. Aksi yang butuh jaringan (login, sync) menampilkan `Sedang offline. Coba lagi saat tersambung.` + [Coba lagi]. |
| **Error sync/simpan** | Toast `Gagal menyimpan ke akun. Data aman di perangkat ini.` + [Coba lagi]. |
| **Rate limit (429)** | `Terlalu banyak permintaan. Coba lagi sebentar lagi.` Tombol dinonaktifkan 60 detik dengan hitung mundur di labelnya. |
| **Fitur tidak didukung** | Disembunyikan (README NFR), bukan dinonaktifkan dengan pesan. Mis. Notification API, Web Speech. |

### 9.3 Komponen lain
- **Character** — props `zone`, `fill` (0–100), `size`. SVG inline, isi naik/turun `ease-in-out` 240ms. `role="img"` + `aria-label="Tokoh baterai, {zona}"`. Tampilan di DESIGN.md bagian 7.
- **Panel** — `<section aria-labelledby>` dengan judul `h2` di dalamnya; tampilan DESIGN.md 4.1.
- **Sheet** — mobile dari bawah (radius atas 6px, pegangan 4×36px), desktop sebagai dialog tengah 560px. Fokus terkunci, `Esc` menutup, kembali fokus ke pemicu.
- **Toast** — aturan UI no. 9. Maks satu toast sekaligus; yang baru menggantikan yang lama (`popLayout`).
- **SourceLabel** — `Dari AI` / `Saran lokal`, teks 14px `ink-2`, `aria-live="polite"`.
- **TimeInput** — pemilih jam kelipatan 15 menit; tampil `16.00`, nilai jam desimal (16.25 = 16.15).

---

## 10. Data, state, dan mesin energi

### 10.1 Store (Zustand + persist, kunci berawalan `circaday:v1:`)
| Store | Isi | Persist |
|---|---|---|
| `dayStore` | `logs: Record<log_date, DailyLogRecord>` — **bentuk sama dengan `dailyLogSchema`** (snake_case) agar sync FR-45 tinggal kirim | ya |
| `taskStore` | `tasks: TaskRecord[]` (bentuk `taskSchema`; beban `light/medium/heavy` → UI Ringan/Sedang/Berat) | ya |
| `profileStore` | chronotype, sensitivitas kafein, target tidur, sakelar jurnal, tema | ya |
| `uiStore` | mode Gimana kalau + nilai tiga slider, sel terpilih, sheet terbuka | **tidak** |
| `statusStore` | sumber AI terakhir, status sync, mode demo aktif | sebagian (mode demo) |
| `cmsStore` | hasil `GET /api/cms/public` + waktu ambil | ya (cache 1 jam), cadangan `lib/cms/fallback.ts` |

Setiap perubahan mengisi `updated_at` (ISO). Data dibaca dari localStorage hanya di klien (hindari mismatch hidrasi: tampilkan kerangka baterai sampai store terhidrasi, maks satu frame).

### 10.2 Adapter
`lib/adapters/toEngineInput.ts` — fungsi murni `toEngineInput(log, tasks, profile, sensor)` → `EngineInput` (camelCase):
`wake_hour→wakeHour`, `target_bedtime→bedTime`, `sleep_hours→sleepHours`, `screen_hours→screenHours`,
`screen_intensity→screenIntensity`, `screen_off_time→screenOffTime`, `mental_state→mentalState`,
`caffeine_entries→caffeine`, `recovery_entries→recovery`, `fatigue_score→fatigue`, `noise_category→noise`,
profil → `chronotype`, `caffeineSensitivity`, `targetSleepHours`; tugas → `tasks` (beban + jam).
Konstanta = `withConstants(cms.constants ?? DEFAULT_CONSTANTS)`. Adapter punya unit test.

### 10.3 Menghitung
- `useEnergy()` = `useMemo(() => simulate(input), [input])`; `useWhatIf()` = `useMemo(() => applyWhatIf(input, sliders), [input, sliders])`.
- **Jangan** mengubah atau menyalin rumus engine di komponen. Zona selalu dari `rows[].zone` / `zoneOf()`.
- Setelah check-in disimpan, `avg_energy` dan `sleep_readiness` hasil engine ikut disimpan ke log (untuk riwayat).
- Format jam lewat `lib/format.ts` saja (`formatHour(16.5) → "16.30"`, `formatPct`, `formatMg`).

---

## 11. AI di frontend

| Fitur | Endpoint | Pemicu |
|---|---|---|
| Saran untukmu (FR-26) | `POST /api/ai/insight` | Setelah check-in disimpan, scan/cek bising selesai, atau tombol "Perbarui saran" |
| Atur jadwal otomatis (FR-25) | `POST /api/ai/schedule` | Tombol saja |
| Pola minggu ini (FR-27) | `POST /api/ai/weekly-pattern` | Membuka `/history` dengan ≥ 3 hari data |

- `lib/ai/client.ts`: cache per hash isi permintaan selama **10 menit** (sessionStorage); request yang sama tidak dikirim dua kali.
- Kirim hanya ringkasan yang diminta skema (`src/lib/ai/schemas.ts`); jurnal hanya jika sakelar aktif.
- Respons selalu 200 dengan `source`. Set `statusStore.aiSource` dari respons terakhir → footer & label.
- Teks dirender sebagai teks biasa (`{text}`), dipotong di batas panjang skema.
- Batas waktu sisi klien 8 detik (server sudah 5 detik + fallback); kalau klien tetap gagal (jaringan), pakai fallback lokal yang sama dari `src/lib/ai/fallback/*` (fungsi murni, aman di klien) dan label "Saran lokal".

---

## 12. Sensor kamera & mikrofon

- Urutan wajib README 5.4: **modal privasi → izin browser → sesi → `track.stop()`** (selesai, batal, tutup dialog, pindah halaman, tab tersembunyi > 10 detik).
- `lib/sensors/mediaStream.ts` membungkus `getUserMedia` dan mengembalikan fungsi `stop()`; komponen memanggilnya di cleanup `useEffect`.
- MediaPipe (`FaceLandmarker`) dan WASM dimuat lazy dengan `import()` saat scan pertama; file model di `/public/mediapipe/`. Tampilkan `Menyiapkan kamera…` selama memuat.
- Mikrofon: `echoCancellation`, `noiseSuppression`, `autoGainControl` = `false`; median per 100 ms selama 5 detik (5.2).
- Izin ditolak / perangkat tidak ada → langsung mode manual, tanpa error.
- **Tidak ada** frame, gambar, atau audio yang dikirim ke server. Hanya angka hasil (`fatigue_score`, `noise_category`) masuk ke `dayStore`.
- **Panel debug** (`?debug=1`, FR-19): panel mengambang kanan bawah, teks 14px monospace sistem, berisi blendshape utama, sudut kepala, dBFS, fps, waktu hitung `simulate()` terakhir (ms). Tidak muncul tanpa parameter.

---

## 13. Mode Demo

- `lib/demo/seed.ts`: pembangkit data 7 hari dengan PRNG ber-seed tetap (mis. mulberry32, seed `20261214`) → **hasil selalu sama** (FR-32). Hari terakhir = skenario "Begadang & Ngopi Sore" agar demo juri langsung menunjukkan zona Kehabisan.
- Mengganti isi `dayStore` & `taskStore`; data lama dicadangkan di memori sampai "Hapus data contoh" (yang mengosongkan semua data lokal sesuai FR-32).
- Semua tempat yang menampilkan data demo diberi teks `Data contoh` (pita di bawah top bar sudah cukup untuk `/hari-ini`; riwayat menampilkan label di judul panel).
- Unit test: dua kali `seed()` menghasilkan JSON identik.

---

## 14. Tema malam (FR-35, bawaan)

- Token malam di DESIGN.md bagian 15 sebagai `[data-theme="dark"]` di `globals.css`.
- **Tema bawaan adalah Malam (`dark`)**: `src/app/layout.tsx` merender `data-theme="dark"` langsung pada `<html>` (dengan `suppressHydrationWarning`) dan `viewport.themeColor = "#141A1C"` sehingga kunjungan pertama langsung gelap tanpa kedipan terang→gelap.
- Skrip blocking eksternal `public/theme-init.js` di `<head>` (tanpa `dangerouslySetInnerHTML` / skrip inline) membaca preferensi tersimpan (`circaday:v1:profile` → fallback `circaday:v1:theme`: `dark` / `light` / `auto`) dan, untuk `auto`, jam HP off hari ini dari cache `circaday:v1:screenOff`; lalu menyetel `document.documentElement.dataset.theme` sebelum paint pertama.
- `<meta name="theme-color">` ikut berganti (`#141A1C` ↔ `#F3F7F5`). Pergantian manual Siang ↔ Malam oleh pengguna memakai GPU Radial Clip-Path View Transition (`applyThemeToDocument`, mati saat `prefers-reduced-motion`).

---

## 15. Aksesibilitas

- WCAG 2.2 AA: kontras sudah dicek di DESIGN.md; cincin fokus 2px `ink` offset 2px pada semua elemen interaktif (`:focus-visible`).
- Semua slider bisa keyboard (Radix), dengan `aria-valuetext` berbahasa manusia (`13.00`, `20 menit`).
- Zona tidak pernah hanya warna (label, tooltip, ringkasan teks).
- Perubahan headline diumumkan lewat `aria-live="polite"` (sekali setelah slider berhenti, debounce 500 ms).
- Dialog: fokus terkunci, judul terhubung `aria-labelledby`, `Esc` menutup.
- Bahasa dokumen `lang="id"`. Target sentuh 44px. Hormati `prefers-reduced-motion`.
- Uji: Lighthouse Accessibility ≥ 95, navigasi penuh dengan keyboard di `/` dan `/hari-ini`, satu kali uji pembaca layar (NVDA/VoiceOver) untuk baterai.

---

## 16. Performa

| Target | Cara |
|---|---|
| FCP < 2 detik di 4G | `/` dan `/hari-ini` sebagian besar Server Component; JS klien landing < 90 KB gz, `/hari-ini` < 150 KB gz; font dengan `next/font` |
| Update Gimana kalau < 16 ms | Engine murni + `useMemo`; sel memo; tanpa transisi saat drag; ukur di panel debug |
| MediaPipe tidak memperberat awal | `import()` lazy di dialog scan/sesi saja |
| Recharts tidak di `/` atau `/hari-ini` | `next/dynamic` hanya di `/history` |
| Tanpa layout bergeser | `aspect-ratio` gambar/video, kerangka setinggi isi akhir |

Lighthouse mobile untuk `/` dan `/hari-ini`: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95.

---

## 17. Testing

- **Unit (Vitest):** `toEngineInput`, `format.ts`, ringkasan teks baterai, seed demo deterministik, cache AI, kategori bising dari dBFS, verifikasi langkah pemulihan (dengan data buatan).
- **Komponen (Testing Library):** Battery24 (24 sel, label aria, navigasi panah), mode Gimana kalau (data asli tidak berubah, headline berganti, Kembalikan), form check-in (error Zod tampil saat blur), tombol async (nonaktif + label berubah).
- **Manual (sebelum H4 selesai):** skenario demo juri README 12.2 di laptop & ponsel; izin kamera/mic ditolak; offline; 360/768/1024/1440px; Chrome, Edge, Safari iOS, Firefox.
- `npx vitest run`, `npx tsc --noEmit`, `npm run lint`, `npm run build` hijau sebelum commit.

---

## 18. Rencana kerja frontend

Mengikuti prioritas README 13 dan aturan pemotongan 13.1 (P2 dipotong duluan).

| Urutan | Pekerjaan | FR |
|---|---|---|
| 1 | Token `globals.css`, font, AppShell (top bar + baris tab mobile, footer), komponen `ui/` dasar | — |
| 2 | Store + adapter + Battery24 + headline + legenda + ringkasan | FR-01, 20, 21 |
| 3 | Check-in sheet, kopi, tugas | FR-05, 06, 07 |
| 4 | Mode Gimana kalau + preset + Mode Demo | FR-22, 23, 32 |
| 4b | Landing `/` (memakai ulang Battery24, preset, `applyWhatIf`) + pengalihan cookie | — (DECISIONS) |
| 5 | Scan lelah, cek bising, `/recovery`, mode manual | FR-10, 11, 13, 14, 15 |
| 6 | Saran AI, atur jadwal, footer status | FR-25, 26, 28, 41 |
| 7 | `/auth`, sync, `/settings` (hapus data), `/privacy` | FR-02, 04, 42, 43, 45 |
| 8 | `/admin` (CMS, Log AI) | FR-37, 39 |
| 9 | `/history` + pola mingguan + CSV | FR-31, 27, 30, 33 |
| 10 | P1/P2 sisa: overlay landmark, napas, ambient, rincian faktor, konstanta, tema malam, debug | FR-12, 16, 17, 19, 24, 38, 35 |
| 11 | Poles: audit skill, checklist bagian 19, Lighthouse | — |

---

## 19. Checklist selesai

Untuk setiap halaman/fitur:
- [ ] Sesuai sketsa bagian 8 dan token DESIGN.md (tidak ada hex di komponen).
- [ ] Lolos aturan komposisi K1–K10 dan tabel lipatan pertama (bagian 7), dengan bukti screenshot.
- [ ] Lolos 20 indikator slop (bagian 3), 10 aturan UI (bagian 4), aturan animasi (bagian 2), 17 poles sebelum rilis (bagian 5.1), 10 aturan tipografi (bagian 5.2), kolom "Di CircaDay" Lampiran B.
- [ ] Tidak memakai prinsip yang dilarang (bagian 6.2).
- [ ] Semua keadaan ada: kosong, memuat, error, saran lokal, offline (bagian 9.2).
- [ ] Rapi di 360 / 768 / 1024 / 1440px; bisa dipakai penuh dengan keyboard.
- [ ] Kriteria FR terkait di README bagian 7 lulus.
- [ ] Audit skill: `web-design-guidelines` + `unslop` tanpa temuan penting.
- [ ] Tidak ada secret di bundle; tidak ada media dikirim ke server (cek tab Network).
- [ ] `docs/PROGRESS.md` diperbarui.


## 20. Cara kerja per epic (wajib untuk AI)

Versi pertama frontend selesai FE0–FE11 dalam ±70 menit dan auditnya hanya di atas kertas. Mulai sekarang pekerjaan UI
dibagi menjadi **epic**. Satu epic = satu sesi chat baru. Tidak ada epic yang selesai dalam satu balasan.

### 20.1 Daftar epic
| Epic | Isi | Tujuan UX (diuji di gerbang G3) |
|---|---|---|
| **E1 Fondasi & baterai** | Token, AppShell, `Battery24` + garis waktu + penanda bisa diseret, `Character`, komponen `ui/` | Baterai terbaca tanpa legenda dalam 5 detik; penanda bisa diseret dengan mouse, jari, dan keyboard; zona tidak bergantung warna |
| **E2 Hari ini** | `/hari-ini` lengkap (8.1) | Pengguna baru paham "berapa energi saat tidur" dalam 5 detik; menambah kopi ≤ 2 ketukan; mengubah satu nilai check-in ≤ 2 ketukan; Gimana kalau dipahami tanpa penjelasan |
| **E3 Landing** | `/` (8.0) | Juri mencoba instrumen tanpa diarahkan; tombol "Buka simulator" ditemukan tanpa scroll |
| **E4 Sensor & pemulihan** | Modal privasi, scan, cek bising, `/recovery`, sesi, napas, ambient | Izin ditolak tidak pernah buntu; pengguna tahu kamera mati; akhir sesi terasa sebagai hadiah |
| **E5 Riwayat** | `/history` (8.5) | Pola minggu terlihat dari peta dalam 10 detik; detail hari terbuka ≤ 1 klik |
| **E6 Akun & pengaturan** | `/auth`, `/settings` + 8.6.1, `/privacy` | Masuk sebagai juri ≤ 1 klik; hapus data tidak bisa terjadi tanpa sengaja |
| **E7 Admin** | `/admin` (8.9) | Juri menemukan log FALLBACK_LOCAL ≤ 3 klik; ditolak menyimpan dengan pesan jelas |
| **E8 Poles & demo** | Lintas halaman, skenario demo README 12.2, Lighthouse | Skenario demo berjalan tanpa jeda canggung di HP dan laptop |

Urutan wajib E1 → E2 dulu (halaman emas). Epic lain mengikuti kualitas E2.

### 20.2 Gerbang tiap epic
| Gerbang | Yang dilakukan AI | Selesai jika |
|---|---|---|
| **G0 Brief** | Tulis brief (maks 1 halaman): bintang halaman, komposisi per breakpoint (1440, 1024, 768, 375) dalam sketsa, momen khas, aturan yang paling berisiko dilanggar, skenario uji UX dari tabel 20.1. **Tidak menulis kode.** | Pengguna membalas "lanjut" |
| **G1 Bangun** | Bangun hanya isi epic. Komponen bersama boleh diubah setelah disebut di brief. | Build, tsc, lint, test hijau |
| **G2 Lihat sendiri** | Buka halaman di browser. Screenshot 1440×900, 1024×768, 768×1024, 375×812, plus keadaan kosong, memuat, error, mode gelap jika ada. **Rekam video/GIF pendek (3–8 detik) setiap momen gerak** yang dipakai halaman (DESIGN 9.2, mis. M3 sel mengisi daya, M7 seret penanda, M12 reaksi tokoh, rangkaian pembuka 9.3). Uji keyboard penuh dan `prefers-reduced-motion` (rekam juga versi reduced). | Screenshot + rekaman dilampirkan ke pengguna |
| **G3 Kritik** | Jalankan skill `impeccable` (critique/audit), `ui-ux-pro-max`, `unslop`. Isi **tabel bukti**: setiap aturan K1–K10, slop 1–20, aturan UI 1–10, tipografi 1–10, **kerapian A1–A12, momen gerak DESIGN 9.2, daftar DESIGN 12 untuk halaman ini, polesan DESIGN 13** → `lolos` + bukti (`file:baris` atau nama screenshot) atau `gagal` + rencana. Tulis **10 kelemahan** halaman sendiri (visual dan UX: alur, beban pikir, pesan error, kejelasan), perbaiki minimal 5 teratas, ulangi G2. Jalankan skenario uji UX dan laporkan jumlah klik/ketukan nyata. | Tabel bukti tanpa `gagal` pada K1–K10 dan slop |
| **G4 Serah** | Laporan singkat: sebelum/sesudah, sisa kelemahan, yang perlu diputuskan pengguna. Update PROGRESS & DECISIONS. | Pengguna bilang oke → commit `feat(fe): E{n} …` |

Aturan tambahan:
- "Lolos" tanpa bukti dihitung **gagal**.
- Minimal **dua putaran bangun** (G1 → G3 → G1) per epic. Satu putaran saja = belum selesai.
- Jangan menyentuh halaman di luar epic. Bug di luar epic dicatat di PROGRESS, tidak diperbaiki diam-diam.
- Jika spesifikasi tidak cukup untuk keputusan desain, tanyakan di G0, jangan menebak di G1.

### 20.3 Prompt pembuka epic (salin, ganti `{E#}`)
```text
Kerjakan epic {E#} CircaDay sesuai FRONTEND.md bagian 20. Hanya epic ini.
1. Baca AGENTS.md, docs/PROGRESS.md, DESIGN.md v2 (seluruhnya, terutama 4, 5, 7, 9, 10, 12, 13), FRONTEND.md (bagian 2–7 termasuk "Komposisi", bagian halaman untuk epic ini, 9, 20, Lampiran B).
2. Pakai skill di .agents/skills (impeccable, ui-ux-pro-max, vercel-react-best-practices, web-design-guidelines, unslop). Kalau tidak bisa dipakai, berhenti dan lapor.
3. Mulai dari G0: tulis brief lalu BERHENTI menunggu saya membalas "lanjut". Jangan menulis kode sebelum itu.
4. Setelah "lanjut": G1 → G2 → G3 → (ulang G1–G3 minimal sekali) → G4. Lampirkan screenshot dan tabel bukti.
5. Jangan push. Commit hanya setelah saya bilang oke.
Ambil waktu. Kualitas visual dan UX lebih penting daripada kecepatan.
```

---

## Lampiran A — Moodboard

Opsional, sebagai rasa, bukan untuk disalin. Paling cocok:
- **Dieter Rams / Braun** — sedikit elemen, label jelas, satu warna aksen untuk yang penting.
- **NASA Graphics Standards Manual** — sistem grid dan tipografi yang konsisten.
- **Ruang kendali misi** — status penting terbaca sekilas; teks status yang tenang dan faktual.

Inspirasi lain dari daftar pengguna boleh dilihat untuk rasa, tapi tidak mengubah token atau aturan di atas.

---

## Lampiran B — Istilah desain (20)

Kamus singkat supaya manusia dan AI memakai arti yang sama. Kolom kanan **wajib diikuti**.

| # | Istilah | Arti singkat | Di CircaDay |
|---|---|---|---|
| 1 | Kerning | Jarak antar pasangan huruf tertentu (mis. "AV") | `font-kerning: normal` (bawaan font). Jangan dimatikan. |
| 2 | Optical centre | Titik tengah yang *terlihat* tengah, bukan tengah matematis | Ikon segitiga/panah di tombol bulat digeser 1px; tokoh baterai di panggung sejajar dengan tinggi huruf kapital judul, bukan kotak teksnya. |
| 3 | Tabular numbers | Semua digit lebar sama sehingga angka tidak "goyang" | `tabular-nums` di semua angka (DESIGN.md 3), wajib untuk digit bergulir dan tabel. |
| 4 | Layout shift | Elemen melompat karena isi lain baru dimuat | Kerangka setinggi isi akhir, `aspect-ratio` gambar/video, tab dengan lebar tebal dicadangkan (5.2 no. 1). CLS < 0,1. |
| 5 | Tracking | Jarak huruf untuk seluruh teks (`letter-spacing`) | Hanya judul & angka besar Gabarito (−0,01 s/d −0,02em). Teks Lexend 0. Tidak ada tracking lebar pada label. |
| 6 | Optimistic update | Tampilan berubah dulu, server menyusul | Centang tugas, tambah/hapus kopi, simpan check-in langsung mengubah baterai (local-first). Sync ke akun di belakang; gagal → toast + coba lagi, data lokal tetap. Simpan admin **tidak** optimistis (juri harus melihat penolakan). |
| 7 | x-height | Tinggi huruf kecil seperti "x" | Lexend dipilih karena x-height tinggi → mudah dibaca semua umur di 14–17px. Jangan ganti font teks. |
| 8 | Touch target | Area yang bisa ditekan jari | Minimal 44×44px (aturan UI no. 2), termasuk sel baterai di mobile. |
| 9 | Leading | Jarak antar baris (`line-height`) | Teks 1.6, judul 1.08–1.27 (DESIGN.md 3). |
| 10 | Origin-aware animation | Animasi tumbuh dari elemen pemicunya | Popover/tooltip memakai `transform-origin` dari Radix (aturan animasi no. 4); sheet mobile muncul dari bawah. |
| 11 | OKLCH | Ruang warna yang terangnya konsisten di mata | Token di `globals.css` boleh ditulis `oklch()` (bawaan Tailwind v4) dengan nilai setara hex DESIGN.md. Warna turunan (hover, aktif) dibuat dengan mengubah **L saja**, hue & chroma tetap, agar tetap satu hue (5.1 no. 4). |
| 12 | Widow | Satu kata tersisa sendirian di baris terakhir | Judul `text-wrap: balance`; paragraf `text-wrap: pretty`. Headline baterai dicek di 360px agar tidak ada kata yatim. |
| 13 | Safe area | Area layar yang tidak tertutup notch/bar sistem | Sheet & footer: `padding-bottom: env(safe-area-inset-bottom)`; `viewport-fit=cover` di meta viewport. |
| 14 | Stagger | Elemen grup muncul bergantian sedikit-sedikit | `stagger(0.07)`, maks 6 item (aturan animasi no. 15). |
| 15 | Line length | Jumlah karakter per baris | Paragraf maks `65ch` (halaman privasi 680px, saran AI, penjelasan di Pengaturan). Teks tidak pernah membentang selebar 1120px. |
| 16 | Affordance | Tampilan yang memberi tahu "ini bisa ditekan/digeser" | Tombol berbentuk pil, tautan bergaris bawah, sel baterai `cursor: pointer` + outline saat hover, thumb slider bergaris. Teks biasa tidak pernah terlihat seperti tombol. |
| 17 | Combobox | Input ketik + daftar pilihan yang tersaring | "Tambah kopi": ketik untuk mencari katalog CMS (mis. "susu"), pilih dengan panah + Enter, atau pilih "Isi sendiri". Pakai pola ARIA combobox (shadcn Command / Radix), bukan `<select>` panjang. |
| 18 | Interruptible animation | Animasi bisa dibelokkan di tengah jalan tanpa menunggu selesai | Animasi interaktif (sheet, panel Gimana kalau, isi tokoh, digit) memakai Motion/transition CSS, **bukan keyframes**, sehingga bisa dibalik saat pengguna menekan lagi di tengah animasi. |
| 19 | Progressive disclosure | Detail ditampilkan bertahap saat dibutuhkan | "Lihat detail", tooltip sel, sheet check-in (prinsip 6.1). |
| 20 | Shared element transition | Elemen yang sama "berpindah" antar tampilan | Mini baterai arsip → baterai detail (`layoutId`, efek "zoom ke layar" di 2.1). Satu-satunya pemakaian. |
