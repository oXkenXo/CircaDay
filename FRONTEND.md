# FRONTEND.md — Panduan Frontend CircaDay

Panduan untuk siapa pun (manusia atau AI) yang membangun tampilan CircaDay.
**Tampilan** (warna, font, bentuk, tokoh, istilah) ada di [DESIGN.md](DESIGN.md). Dokumen ini berisi **aturan perilaku,
desain tiap halaman, dan cara membangunnya**.

> Urutan otoritas: README (PRD) > DESIGN.md / FRONTEND.md > skill desain > hasil Stitch > selera AI.
> Backend sudah jadi (lihat [BACKEND.md](BACKEND.md)). Frontend **memakai** API dan skema yang ada, tidak mengubahnya.

---

## Daftar isi
0. [Sebelum mulai](#0-sebelum-mulai)
1. [Stack & struktur folder](#1-stack--struktur-folder)
2. [Aturan animasi (20)](#2-aturan-animasi-20) · [2.1 Efek khusus](#21-efek-khusus-dari-daftar-10-efek-yang-tidak-ditambahkan-ai-kecuali-diminta)
3. [Indikator AI slop yang dilarang (20)](#3-indikator-ai-slop-yang-dilarang-20)
4. [Aturan UI (10)](#4-aturan-ui-10)
5. [Tips praktis tampilan (20)](#5-tips-praktis-tampilan-20) · [5.1 Poles sebelum rilis (17)](#51-poles-sebelum-rilis-17) · [5.2 Aturan tipografi (10)](#52-aturan-tipografi-10)
6. [Prinsip psikologi: dipakai & dilarang](#6-prinsip-psikologi-dipakai--dilarang)
7. [Kerangka aplikasi & navigasi](#7-kerangka-aplikasi--navigasi)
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
- [Lampiran A — Moodboard](#lampiran-a--moodboard)
- [Lampiran B — Istilah desain (20)](#lampiran-b--istilah-desain-20)

---

## 0. Sebelum mulai

1. Baca `AGENTS.md`, `docs/PROGRESS.md`, `DESIGN.md`, dan bagian README yang relevan (4 mesin, 5 sensor, 6 FR, 12 rute).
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
    page.tsx                 # / Hari ini
    recovery/page.tsx
    history/page.tsx
    settings/page.tsx
    privacy/page.tsx
    auth/page.tsx
    admin/page.tsx           # + admin/layout.tsx
    not-found.tsx
    globals.css              # token @theme (DESIGN.md) + reset
  components/
    shell/                   # TopBar, BottomNav, Footer status, SkipLink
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

Token gerak (taruh di `globals.css`):
```
--dur-fast: 120ms;     /* hover, tekan */
--dur-select: 180ms;   /* pilih, toggle, buka tooltip */
--dur-base: 240ms;     /* masuk/keluar panel, sheet */
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
--ease-in-out: cubic-bezier(0.645, 0.045, 0.355, 1);
```

| # | Aturan | Di CircaDay |
|---|---|---|
| 1 | Tombol mengecil `scale(0.97)` saat `:active` | Semua tombol & toggle. Bukan di sel baterai (sel tidak menyusut). |
| 2 | Muncul dari `scale(0.95)` + `opacity: 0`, **jangan pernah** dari `scale(0)` | Sheet, popover, tooltip, toast, hasil scan. |
| 3 | Tooltip: setelah satu terbuka, tooltip berikutnya tampil **tanpa jeda dan tanpa animasi** | Tooltip sel baterai saat kursor/arah panah berpindah sel. Radix `delayDuration` 0 setelah yang pertama (`skipDelayDuration`). |
| 4 | `transform-origin` popover = posisi pemicu | Pakai `var(--radix-popover-content-transform-origin)` / `--radix-tooltip-content-transform-origin`. |
| 5 | Animasi UI di bawah 300ms; pilihan 180ms | Lihat token. Sesi pemulihan & lingkaran napas adalah pengecualian karena mengikuti ritme napas. |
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
- Tidak ada animasi saat halaman di-scroll (lihat slop no. 19), tidak ada animasi yang berulang terus kecuali lingkaran napas saat sesi berjalan.

### 2.1 Efek khusus (dari daftar "10 efek yang tidak ditambahkan AI kecuali diminta")
Hanya efek yang **menjelaskan data atau menghidupkan tokoh** yang dipakai. Semuanya mati saat `prefers-reduced-motion`.

| Efek | Keputusan | Penerapan |
|---|---|---|
| Mata yang mengikuti | **Dipakai** | Mata (titik) tokoh di pita hero bergeser maks 2px ke arah kursor, `ease-out` 120ms. Hanya pointer halus (desktop); di HP mata diam. Tidak berlaku saat ekspresi terpejam (Kehabisan) dan saat tokoh < 64px. |
| Heat map | **Dipakai** | `/history` panel "Peta energi minggu ini": 7 baris hari × 24 kolom jam, tiap kotak = warna zona (token sel yang sama dengan baterai), radius 3px. Hover/fokus = tooltip `Sen 16.00 · 22% · Kehabisan`. Ada ringkasan teks di bawahnya. Bagian dari FR-31, bukan fitur baru. |
| Zoom ke layar | **Dipakai** | Klik baris arsip riwayat: mini baterai membesar menjadi baterai detail (Motion `layoutId`, 240ms `ease-in-out`), isi detail muncul setelahnya. Satu-satunya tempat. |
| Pergantian musim | **Diadaptasi** | Diwakili tema malam setelah HP off (bagian 14). Pergantian tema tetap instan, tanpa animasi sapuan. |
| Galaxy hover, sky tear, ASCII reveal, video ribbon, swimming pixel animals | **Tidak dipakai** | Dekoratif, tidak menjelaskan data, menambah beban JS/GPU, dan bertentangan dengan konsep tenang (DESIGN.md bagian 1). |
| Halftone hover | **Tidak dipakai** | Termasuk efek dithering/grain (indikator slop no. 20). |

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
| 11 | Cahaya buram/glow di belakang hero | Pita `band` + grid titik halus (DESIGN.md 4.2), tanpa glow. |
| 12 | Font Instrument Serif (atau serif dekoratif) | Gabarito + Lexend saja. |
| 13 | Border kiri berwarna pada kotak | Tidak ada. Pembeda pakai label teks. |
| 14 | Tiga kartu ikon berjajar ("Cepat · Aman · Pintar") | Tidak ada blok fitur. Aplikasi langsung dipakai, bukan dipromosikan. |
| 15 | Pil kecil di atas headline ("Baru!", "Powered by AI") | Tidak ada. |
| 16 | Kata "real/nyata/sesungguhnya" | Dilarang di semua teks UI. |
| 17 | Statistik karangan ("90% pengguna lebih segar") | Semua angka berasal dari mesin atau data pengguna. Data demo berlabel "Data contoh". |
| 18 | Kalimat dramatis dua kata ("Energi. Terkendali.") | Kalimat lengkap dan biasa. |
| 19 | Bagian yang fade-in saat di-scroll | Konten langsung tampil. |
| 20 | Efek dithering/noise/grain | Permukaan datar. |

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
| 20 | CTA besar di landing | Tidak berlaku: CircaDay tidak punya landing page; `/` langsung simulator. |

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
| Commitment/consistency (lembut) | "Hari ini kamu" merangkum pilihan pengguna sendiri, tanpa janji atau target paksa. |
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

### Top bar (desktop ≥ 1024px, tablet)
Tinggi 64px, sticky, latar `bg`, garis bawah 1px `border` saat halaman sudah di-scroll.
Kiri: logo tokoh 24px + wordmark "CircaDay". Tengah-kiri: tautan Hari ini · Pemulihan · Riwayat · Pengaturan
(aktif = teks `ink` 500 + garis bawah 2px; lainnya `ink-2`). Kanan: tombol teks "Mode demo" dan ikon akun
(menu: Masuk / Keluar, Admin jika berperan admin/demo_admin).

### Bottom nav (mobile < 768px)
Empat item ikon + label 14px: Hari ini (`battery`), Pemulihan (`wind`), Riwayat (`calendar-clock`), Pengaturan (`settings`).
Tinggi 64px + `env(safe-area-inset-bottom)`, latar `surface`, garis atas 1px `border`. Top bar mobile hanya logo + ikon akun.
"Mode demo" pindah ke menu akun di mobile.

### Footer (semua halaman kecuali admin)
Teks 14px `ink-2`, dua baris:
1. Status (FR-41): `Sensor: di perangkat · Saran: AI aktif` (atau `saran lokal`) `· Data: tersimpan lokal` (atau `tersinkron`).
2. `Bukan alat medis. Baca halaman Privasi.` (tautan) — memenuhi FR-43.

### Lain-lain
- Skip link "Lewati ke isi" sebagai elemen pertama.
- `<main id="isi">` satu per halaman, `<h1>` satu per halaman.
- Judul tab: "Hari ini — CircaDay", dst.

---

## 8. Desain per halaman

Semua sketsa di bawah memakai urutan **atas → bawah** untuk mobile. Desktop menjelaskan perbedaannya saja.

### 8.1 `/` — Hari ini

Halaman utama sekaligus inti penilaian. Tanpa login, langsung bisa dipakai (FR-01).

```
┌ PITA HERO (latar band) ───────────────────────────────────────────┐
│ [Tokoh 128px]  Energimu tinggal 4% saat tidur jam 23.00           │  h1 + angka besar accent-text
│                Kopi jam 4 sore dan HP sampai larut menguras        │  ink-2, 1 kalimat sebab utama
│                energimu.                                            │
│                [Gimana kalau]  [Pilih skenario ▾]                  │  toggle + dropdown preset
│                                                                    │
│ ┌ BATERAI 24 SEL ───────────────────────────────────────────────┐▐ │
│ └───────────────────────────────────────────────────────────────┘  │
│  06.00   09.00   12.00   15.00   18.00   21.00   00.00   03.00     │  label jam tiap 3 jam
│                         ┊ batas kopi 14.00   ┊ HP off 22.00  ● tidur 23.00
│  ■ Segar  ■ Cukup  ■ Mulai lelah  ■ Kehabisan  ■ Tidur            │  legenda
│  Segar 07.00–11.00, cukup sampai 16.00, kehabisan mulai 20.00.     │  ringkasan teks (aksesibilitas)
│  Kesiapan tidur 70 · Lihat detail                                   │
└────────────────────────────────────────────────────────────────────┘
┌ PANEL "Hari ini kamu" ───────┐ ┌ PANEL "Jadwal hari ini" ───────────┐
│ Bangun 06.00, tidur 7 jam,   │ │ ☐ Laporan praktikum   Berat  09.00 │
│ layar 6 jam (sedang),        │ │ ☐ Rapat organisasi    Sedang 13.00 │
│ HP off 22.00, perasaan biasa.│ │ ☑ Balas email         Ringan       │
│                      [Ubah]  │ │ + Tambah tugas                      │
│ ─────────────────────────────│ │ [Atur jadwal otomatis]              │
│ Kopi hari ini                │ └────────────────────────────────────┘
│ ☕ Kopi susu 150 mg   16.00 ✕ │ ┌ PANEL "Saran untukmu"  Dari AI ────┐
│ + Tambah kopi                │ │ Headline saran                      │
│ Sisa kafein saat tidur 62 mg │ │ 2–3 kalimat rekomendasi.            │
└──────────────────────────────┘ │ [Aksi saran]                        │
┌ PANEL "Cek kondisimu" ───────────────────────────────────────────┐ │
│ 📷 Scan lelah  10 detik   Mulai │ 🎚 Cek bising  5 detik   Mulai    │ │
│ 🌬 Isi ulang energi  30 detik  Mulai                              │ │
└──────────────────────────────────────────────────────────────────┘
FOOTER status + disclaimer
```
(Ikon di sketsa hanya penanda posisi; di implementasi pakai Lucide.)

**Desktop:** pita hero penuh lebar; konten di bawahnya dua kolom (kiri 5/12: "Hari ini kamu" + "Cek kondisimu"; kanan 7/12: "Jadwal hari ini" + "Saran untukmu"). Tokoh di kiri headline.
**Mobile:** satu kolom; tokoh 88px di kanan atas headline; baterai 72px tinggi, sel jarak 2px, label jam tiap 6 jam; urutan panel: Jadwal → Saran → Hari ini kamu → Cek kondisimu.

#### Headline (FR-21)
- Bentuk: `Energimu tinggal {energyAtBed}% saat tidur jam {bedTime}` (angka besar, warna `accent-text` jika zona Kehabisan/Mulai lelah, `ink` jika Cukup/Segar).
  Zona Segar/Cukup: `Energimu masih {n}% saat tidur jam {jam}`.
- Kalimat kedua = penguras terbesar dari `rows[].factors` (dua faktor teratas, bahasa biasa). Jika tidak ada data: `Isi hari ini untuk melihat baterai energimu.`
- Angka bergulir (animasi no. 19).

#### Mode "Gimana kalau" (FR-22, README 4.10)
Toggle "Gimana kalau" (DESIGN.md bagian 8) membuka area tepat di bawah legenda, **masih di dalam pita hero**:
```
Gimana kalau…
Kopi terakhir jam   [──●────────] 13.00     (ujung kiri = "Tanpa kopi")
Tidur siang         [───●───────] 20 menit
HP off jam          [─────●─────] 21.00
Menampilkan: kopi jam 13.00, tidur siang 20 menit, HP off 21.00.   [Kembalikan]
```
- Tiga slider selalu terlihat saat mode aktif (desktop: tiga kolom sejajar; mobile: bertumpuk). Langkah 15 menit (kopi, HP off) dan 5 menit (tidur siang).
- Baterai menampilkan **hasil** `applyWhatIf`. Sel yang zonanya membaik: garis putus-putus 2px `ink` + ikon `arrow-up` 14px di dalam sel (desktop) / hanya garis (mobile). Tooltip sel: `Jadi 42% (sebelumnya 22%)`.
- **Headline berganti** (animasi no. 14 + 16): `Kalau kopi jam 1 siang, energimu jadi 18% saat tidur` + baris kedua `Naik 14 poin dari 4%. Kesiapan tidur 70 → 85.` Kalimat menyebut tuas yang paling berdampak.
- Tokoh ikut berubah ekspresi sesuai hasil.
- "Kembalikan" mengembalikan slider ke nilai asli (tetap di mode). Mematikan toggle keluar dari mode. **Data asli tidak pernah ditimpa.**
- Kalau tidak ada kopi hari itu, slider kopi nonaktif dengan teks "Belum ada kopi hari ini".
- Perhitungan ulang < 16 ms (bagian 16); saat slider digeser tidak ada transisi warna sel.

#### Pilih skenario (FR-23)
Dropdown/popover berisi preset dari CMS (`Begadang & Ngopi Sore`, `Hari Kerja Padat`, `Ritme Ideal`) dengan satu kalimat penjelas. Memilih = mengisi check-in, kopi, dan tugas hari ini dalam satu klik, lalu toast `Skenario "Begadang & Ngopi Sore" dipakai. [Batalkan]`. CMS gagal dimuat → pakai `lib/cms/fallback.ts` tanpa pesan.

#### "Lihat detail" (FR-21, FR-24)
Membuka sheet (mobile) / popover lebar (desktop): Kesiapan tidur + penjelasan, batas kopi, sisa kafein saat tidur, rata-rata energi, dan tabel 24 baris (jam, energi, zona, penguras utama) dengan angka rata kanan.

#### Panel "Hari ini kamu" (FR-05, FR-06)
- Ringkasan check-in sebagai **satu kalimat** (Default effect: berisi nilai bawaan sampai diubah). Tombol teks "Ubah" membuka sheet **Check-in**:
  - Jam bangun (pemilih jam 15 menit), Durasi tidur (slider 3–10 jam, langkah 0,5), Durasi layar (0–16 jam) + Intensitas (tiga pilihan segmented: Rendah/Sedang/Tinggi), Target jam tidur, Jam HP off, Perasaan hari ini (Baik/Biasa/Tertekan).
  - Tombol utama "Simpan check-in". Validasi `dailyLogSchema`. Baterai di belakang sheet sudah ikut berubah saat nilai diubah (pratinjau langsung), disimpan saat tombol ditekan.
- Sub-bagian "Kopi hari ini": baris per entri (nama, mg rata kanan, jam, tombol hapus `x` dengan area 44px). "+ Tambah kopi" membuka popover: pilih dari katalog CMS (grid 2 kolom nama + mg) atau tab "Isi sendiri" (mg + jam). Setelah ditambah: animasi lengkung ke sel jamnya (no. 17). Di bawah: `Sisa kafein saat tidur {mg} mg` dan `Batas kopi hari ini {jam}`.
- Micro-journal (FR-08, P1) di dasar panel: textarea 280 karakter dengan penghitung, label "Catatan singkat hari ini (opsional)" dan teks `Hanya dikirim ke AI jika kamu mengizinkan di Pengaturan.`

#### Panel "Jadwal hari ini" (FR-07, FR-25)
- Baris tugas: checkbox, judul, beban (Ringan/Sedang/Berat sebagai teks `ink-2`, bukan pil berwarna), jam (opsional, rata kanan). Klik baris = edit sebaris; menu `…` untuk hapus.
- "+ Tambah tugas" = form sebaris (judul + beban + jam opsional), Enter menyimpan.
- Tugas berat yang jatuh di zona Kehabisan diberi teks kecil `accent-text`: `Jam ini energimu sedang habis.`
- Tombol utama panel: "Atur jadwal otomatis" (aturan UI no. 1). Hasil:
  - Baris tersusun ulang dengan stagger; tugas yang digeser ke besok pindah ke sub-judul "Digeser ke besok" dengan alasan singkat.
  - Label sumber di kanan judul panel: "Dari AI" / "Saran lokal".
  - Tombol teks "Batalkan susunan" mengembalikan urutan sebelumnya.
- Kosong: lihat 9.2.

#### Panel "Saran untukmu" (FR-26)
Judul panel + label sumber. Isi: headline (Gabarito 22px), 2–3 kalimat (Lexend 17px), satu tombol sekunder aksi yang benar-benar berfungsi (mis. "Mulai napas 30 detik" → `/recovery?protokol=…`, "Coba kopi lebih awal" → menyalakan mode Gimana kalau dengan slider kopi di jam yang disarankan). Tombol teks "Perbarui saran" (cache 10 menit, bagian 11).

#### Panel "Cek kondisimu" (FR-11, FR-14, FR-13)
Tiga baris: ikon, nama, durasi (`ink-2`), hasil terakhir jika ada (`Tingkat lelah 62 · 14.10` / `Ruangan sedang · 14.12`), tombol teks "Mulai". Scan & cek bising membuka dialog (8.3, 8.4); "Isi ulang energi" ke `/recovery`.

#### Mode demo (FR-32)
Tombol teks di top bar. Klik → dialog konfirmasi: `Isi 7 hari data contoh? Data yang ada akan diganti.` [Batal] [Isi data contoh]. Setelah aktif, pita tipis di bawah top bar: `Sedang memakai data contoh.` + tombol teks "Hapus data contoh" (reset, FR-32). Bagian 13.

### 8.2 `/recovery` — Isi ulang energi (FR-13, FR-15, FR-16, FR-17)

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
2. **Berjalan:** kiri/atas video 4:3 (radius 16, overlay titik landmark FR-12 dengan tombol "Sembunyikan video"); kanan/bawah instruksi langkah besar (Gabarito 28px), `Langkah 2 dari 3`, garis progres langkah, dan indikator verifikasi teks (`Tahan… 2 detik lagi`). Langkah tidak lanjut sebelum terverifikasi (5.3).
3. **Mode tanpa sensor** (FR-15): sama, tanpa video; tiap langkah = hitung mundur besar + tombol "Lanjut" aktif saat hitungan selesai. Izin ditolak → langsung ke mode ini tanpa pesan error.
4. **Napas** (FR-16): lingkaran 240px di tengah, membesar 4 detik / mengecil 6 detik (`ease-in-out`); hembusan ke mikrofon membuat lingkaran bergetar halus. Teks `Tarik napas` / `Hembuskan`.
5. **Akhir (momen puncak):** tokoh baterai 112px dengan ekspresi naik satu tingkat, isi tokoh naik, "+8%" melengkung ke tokoh (animasi no. 17–18), kalimat `Energimu naik 8% jam 14.00.` Tombol [Kembali ke hari ini] (utama) dan [Sesi lain] (sekunder). Kamera sudah mati (`track.stop()`) sebelum layar ini muncul.

### 8.3 Scan lelah (dialog, FR-10/11/12/15)
Dialog 560px (desktop) / sheet layar penuh (mobile).
1. Modal privasi (sama dengan 8.2) → izin browser.
2. Video 4:3 + overlay landmark, hitung mundur 10 detik besar di bawah video, teks `Lihat ke kamera dan berkedip seperti biasa.` Tombol "Sembunyikan video" dan "Batal".
3. Hasil: `Tingkat lelah 62` (angka bergulir) + kalimat zona (`Kamu cukup lelah. Baterai sudah disesuaikan.`), lalu tombol [Selesai]. Baterai di belakang sudah terbarui.
4. Wajah < 70% frame: `Wajahmu kurang terlihat. Coba di tempat lebih terang.` + [Coba lagi] [Isi manual].
5. Manual (FR-15): slider "Seberapa lelah kamu?" 0–100 dengan label ujung "Segar" dan "Sangat lelah" + [Simpan].

### 8.4 Cek bising (dialog, FR-14/15)
1. Modal privasi versi mikrofon.
2. Lima batang level sederhana (persegi panjang `ink`, bukan gelombang warna-warni) + hitung mundur 5 detik.
3. Hasil kategori besar: `Ruangan sedang` + kalimat dampak (`Bising sedang sedikit menambah lelah.`). Tidak menampilkan angka dBFS kecuali di `?debug=1`.
4. Manual: tiga pilihan Tenang / Sedang / Bising.

### 8.5 `/history` — Riwayat (FR-30, FR-31, FR-27, FR-33)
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
Satu kolom, lebar maks 640px, panel per kelompok:
1. **Profil tubuh** — Tipe ritme (Pagi / Tengah / Malam, dengan satu kalimat penjelas), Sensitivitas kafein (Rendah / Normal / Tinggi), Target tidur (jam). Tombol "Simpan profil".
2. **AI & privasi** — sakelar "Sertakan catatan harian saat meminta saran AI" (bawaan mati) + penjelasan apa yang dikirim. Tautan ke `/privacy`.
3. **Tampilan** — Tema: Siang / Malam / Otomatis setelah HP off (segmented).
4. **Pengingat** (P2) — sakelar batas kopi & HP off; tersembunyi jika Notification API tidak didukung.
5. **Akun** — status (`Tanpa akun, data tersimpan di perangkat ini` / email), tombol Masuk/Keluar.
6. **Hapus data** (paling bawah, terpisah 64px) — penjelasan apa yang terhapus, tombol sekunder bergaris `accent-text` "Hapus semua data". Dialog konfirmasi: untuk akun login wajib mengetik `HAPUS` (sesuai `deleteUserDataSchema`); tamu cukup konfirmasi. Tombol aksi "Hapus permanen" di kanan, "Batal" di kiri.

### 8.7 `/privacy` — Privasi (FR-43)
Halaman bacaan, kolom 680px, judul + paragraf rata kiri, tanpa panel. Isi: disclaimer bukan alat medis; tabel aliran data (README 3.2): apa yang tetap di perangkat (video, audio, data tamu), apa yang dikirim (ringkasan angka ke AI, jurnal jika diizinkan, data akun jika login), apa yang dicatat server (log tanpa teks bebas); cara menghapus data. Tanggal pembaruan di akhir.

### 8.8 `/auth` — Masuk & daftar (FR-02, FR-04, FR-45)
Satu kolom 400px di tengah layar, tokoh 96px di atas.
- Tab "Masuk" / "Daftar". Email + kata sandi (label di atas, tombol tampilkan sandi), tombol utama "Masuk" / "Buat akun".
- Garis pemisah dengan teks `atau`, lalu tombol sekunder "Masuk sebagai juri" + teks kecil `Akun khusus penilai. Bisa melihat panel admin, tidak bisa mengubah.`
- Teks bawah: `Tidak wajib. Semua fitur bisa dipakai tanpa akun.` + tautan "Kembali ke hari ini".
- Setelah login pertama dengan data tamu: toast `Data di perangkat ini sudah disimpan ke akunmu.` (FR-45). Konflik diselesaikan otomatis (`updated_at` terbaru), tanpa dialog.
- Error login: `Email atau kata sandi salah.` di atas tombol, fokus pindah ke pesan.

### 8.9 `/admin` — Panel admin (FR-37, FR-38, FR-39, FR-40)
Lebih padat, token sama. Layout: judul "Panel admin" + tabs (Konten, Konstanta, Log AI, Pengguna). Untuk `demo_admin`, pita di atas: `Mode juri: kamu bisa melihat semua, perubahan tidak disimpan.`
- **Konten (CMS)** — sub-tab: Protokol pemulihan, Katalog kafein, Skenario, Kartu saran. Tabel (baris 48px, garis antar baris, angka rata kanan), sakelar Aktif per baris, tombol "Tambah" membuka sheet form. Simpan oleh juri → API menolak → toast `Akun juri hanya bisa melihat. Perubahan tidak disimpan.`
- **Konstanta** (P1) — form bertabel: nama konstanta, deskripsi, nilai (input angka) dengan rentang di `ink-2`, validasi rentang saat blur. Pratinjau mini baterai skenario contoh berubah saat nilai diubah. Tombol "Simpan konstanta".
- **Log AI** — filter status (Semua / SUCCESS / FALLBACK_LOCAL), fitur, rentang waktu; tabel waktu, fitur, latensi (ms, rata kanan), status (teks + ikon `check` / `rotate-ccw`, bukan warna saja), alasan.
- **Pengguna** (P2) — statistik anonim + tabel peran dengan dropdown ubah peran.
- Mobile: tabel dibungkus scroll horizontal sendiri; kolom pertama sticky.

### 8.10 404 & error global
- `not-found.tsx`: tokoh 96px ekspresi "Mulai lelah", `Halaman ini tidak ada.` + tombol "Ke hari ini".
- `error.tsx`: `Ada yang tidak beres saat memuat halaman ini.` + [Coba lagi] + tautan ke hari ini. Data lokal tidak terhapus.

---

## 9. Komponen kunci & keadaannya

### 9.1 Battery24

**Data masuk:** `result` dari `simulate()` (dan opsional `compare` dari `applyWhatIf()`), `bedTime`, `caffeineCutoff`, `screenOffTime`, entri kafein.

**Struktur visual**
- Wadah: `surface`, garis 2,5px `ink`, radius 16px, padding 8px (mobile 6px), tinggi 96/72px. Tutup baterai di kanan 8×32px `ink` radius 0 4 4 0.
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
| `full` | `/` | Semua di atas |
| `mini` | Arsip riwayat, pratinjau admin | Tinggi 24px, garis 1,5px, radius 6px, sel radius 2px jarak 1px, tanpa interaksi, `aria-hidden` + teks ringkas di baris |
| `static` | Detail riwayat | Tooltip aktif, tanpa mode banding |

**Kinerja:** sel adalah komponen memo; hanya warna/kelas yang berubah. Tidak ada re-mount saat slider digeser.

### 9.2 Keadaan halaman & panel
| Keadaan | Tampilan |
|---|---|
| **Pertama kali buka** | Nilai bawaan check-in langsung menghasilkan baterai (bukan layar kosong). Pita hero menambahkan baris `Ini contoh dari nilai bawaan. Ubah sesuai harimu.` + tombol "Isi hari ini" yang membuka sheet check-in. Hilang setelah check-in pertama disimpan. |
| **Kosong — tugas** | Tokoh 96px tidak dipakai di sini (terlalu sering). Teks `Belum ada tugas. Tambahkan supaya jadwalmu bisa disusun.` + form tambah tugas langsung terbuka. |
| **Kosong — kopi** | `Belum ada kopi hari ini.` + "+ Tambah kopi". |
| **Kosong — riwayat** | Tokoh 96px + `Belum ada riwayat. Isi hari ini dulu, nanti trennya muncul di sini.` + [Isi hari ini] + tombol teks "Pakai data contoh". |
| **Memuat — saran AI** | Kerangka 3 baris diam (`border`, radius 6px; tanpa shimmer dan tanpa denyut, sesuai aturan "tidak ada animasi berulang") + teks `Menyiapkan saran…`, maks 5 detik, lalu konten (AI atau saran lokal). |
| **Memuat — riwayat/admin** | Kerangka baris tabel. Grafik: kotak `border` setinggi grafik. |
| **Saran lokal** | Tampilan sama persis dengan AI; hanya label berubah ke "Saran lokal". Tidak ada pesan "AI gagal". |
| **Offline** | Simulator tetap jalan. Footer `Data: tersimpan lokal`. Aksi yang butuh jaringan (login, sync) menampilkan `Sedang offline. Coba lagi saat tersambung.` + [Coba lagi]. |
| **Error sync/simpan** | Toast `Gagal menyimpan ke akun. Data aman di perangkat ini.` + [Coba lagi]. |
| **Rate limit (429)** | `Terlalu banyak permintaan. Coba lagi sebentar lagi.` Tombol dinonaktifkan 60 detik dengan hitung mundur di labelnya. |
| **Fitur tidak didukung** | Disembunyikan (README NFR), bukan dinonaktifkan dengan pesan. Mis. Notification API, Web Speech. |

### 9.3 Komponen lain
- **Character** — props `zone`, `fill` (0–100), `size`. SVG inline, isi naik/turun `ease-in-out` 240ms. `role="img"` + `aria-label="Tokoh baterai, {zona}"`. Tampilan di DESIGN.md bagian 7.
- **Panel** — `<section aria-labelledby>` dengan judul `h2` di dalamnya; tampilan DESIGN.md 4.1.
- **Sheet** — mobile dari bawah (radius atas 16px, pegangan 4×36px), desktop sebagai dialog tengah 560px. Fokus terkunci, `Esc` menutup, kembali fokus ke pemicu.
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
- Semua tempat yang menampilkan data demo diberi teks `Data contoh` (pita di bawah top bar sudah cukup untuk `/`; riwayat menampilkan label di judul panel).
- Unit test: dua kali `seed()` menghasilkan JSON identik.

---

## 14. Tema malam (FR-35, P2)

- Token malam di DESIGN.md bagian 10 sebagai `[data-theme="dark"]` di `globals.css`.
- Skrip blocking kecil di `<head>` (`layout.tsx`, sebelum CSS dirender) membaca `circaday:v1:theme` (`light` / `dark` / `auto`) dan, untuk `auto`, jam HP off hari ini dari cache `circaday:v1:screenOff`; lalu menyetel `document.documentElement.dataset.theme`. CSP saat ini mengizinkan skrip inline.
- `<meta name="theme-color">` ikut berganti. Transisi tema tanpa animasi.

---

## 15. Aksesibilitas

- WCAG 2.2 AA: kontras sudah dicek di DESIGN.md; cincin fokus 2px `ink` offset 2px pada semua elemen interaktif (`:focus-visible`).
- Semua slider bisa keyboard (Radix), dengan `aria-valuetext` berbahasa manusia (`13.00`, `20 menit`).
- Zona tidak pernah hanya warna (label, tooltip, ringkasan teks).
- Perubahan headline diumumkan lewat `aria-live="polite"` (sekali setelah slider berhenti, debounce 500 ms).
- Dialog: fokus terkunci, judul terhubung `aria-labelledby`, `Esc` menutup.
- Bahasa dokumen `lang="id"`. Target sentuh 44px. Hormati `prefers-reduced-motion`.
- Uji: Lighthouse Accessibility ≥ 95, navigasi penuh dengan keyboard di `/`, satu kali uji pembaca layar (NVDA/VoiceOver) untuk baterai.

---

## 16. Performa

| Target | Cara |
|---|---|
| FCP < 2 detik di 4G | `/` sebagian besar Server Component; JS klien `/` < 150 KB gz; font dengan `next/font` |
| Update Gimana kalau < 16 ms | Engine murni + `useMemo`; sel memo; tanpa transisi saat drag; ukur di panel debug |
| MediaPipe tidak memperberat awal | `import()` lazy di dialog scan/sesi saja |
| Recharts tidak di `/` | `next/dynamic` hanya di `/history` |
| Tanpa layout bergeser | `aspect-ratio` gambar/video, kerangka setinggi isi akhir |

Lighthouse mobile untuk `/`: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95.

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
| 1 | Token `globals.css`, font, AppShell (top bar, bottom nav, footer), komponen `ui/` dasar | — |
| 2 | Store + adapter + Battery24 + headline + legenda + ringkasan | FR-01, 20, 21 |
| 3 | Check-in sheet, kopi, tugas | FR-05, 06, 07 |
| 4 | Mode Gimana kalau + preset + Mode Demo | FR-22, 23, 32 |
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
- [ ] Lolos 20 indikator slop (bagian 3), 10 aturan UI (bagian 4), aturan animasi (bagian 2), 17 poles sebelum rilis (bagian 5.1), 10 aturan tipografi (bagian 5.2), kolom "Di CircaDay" Lampiran B.
- [ ] Tidak memakai prinsip yang dilarang (bagian 6.2).
- [ ] Semua keadaan ada: kosong, memuat, error, saran lokal, offline (bagian 9.2).
- [ ] Rapi di 360 / 768 / 1024 / 1440px; bisa dipakai penuh dengan keyboard.
- [ ] Kriteria FR terkait di README bagian 7 lulus.
- [ ] Audit skill: `web-design-guidelines` + `unslop` tanpa temuan penting.
- [ ] Tidak ada secret di bundle; tidak ada media dikirim ke server (cek tab Network).
- [ ] `docs/PROGRESS.md` diperbarui.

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
| 2 | Optical centre | Titik tengah yang *terlihat* tengah, bukan tengah matematis | Ikon segitiga/panah di tombol bulat digeser 1px; tokoh baterai di pita hero sejajar dengan tinggi huruf kapital judul, bukan kotak teksnya. |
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
| 13 | Safe area | Area layar yang tidak tertutup notch/bar sistem | Bottom nav & sheet: `padding-bottom: env(safe-area-inset-bottom)`; `viewport-fit=cover` di meta viewport. |
| 14 | Stagger | Elemen grup muncul bergantian sedikit-sedikit | `stagger(0.07)`, maks 6 item (aturan animasi no. 15). |
| 15 | Line length | Jumlah karakter per baris | Paragraf maks `65ch` (halaman privasi 680px, saran AI, penjelasan di Pengaturan). Teks tidak pernah membentang selebar 1120px. |
| 16 | Affordance | Tampilan yang memberi tahu "ini bisa ditekan/digeser" | Tombol berbentuk pil, tautan bergaris bawah, sel baterai `cursor: pointer` + outline saat hover, thumb slider bergaris. Teks biasa tidak pernah terlihat seperti tombol. |
| 17 | Combobox | Input ketik + daftar pilihan yang tersaring | "Tambah kopi": ketik untuk mencari katalog CMS (mis. "susu"), pilih dengan panah + Enter, atau pilih "Isi sendiri". Pakai pola ARIA combobox (shadcn Command / Radix), bukan `<select>` panjang. |
| 18 | Interruptible animation | Animasi bisa dibelokkan di tengah jalan tanpa menunggu selesai | Animasi interaktif (sheet, panel Gimana kalau, isi tokoh, digit) memakai Motion/transition CSS, **bukan keyframes**, sehingga bisa dibalik saat pengguna menekan lagi di tengah animasi. |
| 19 | Progressive disclosure | Detail ditampilkan bertahap saat dibutuhkan | "Lihat detail", tooltip sel, sheet check-in (prinsip 6.1). |
| 20 | Shared element transition | Elemen yang sama "berpindah" antar tampilan | Mini baterai arsip → baterai detail (`layoutId`, efek "zoom ke layar" di 2.1). Satu-satunya pemakaian. |
