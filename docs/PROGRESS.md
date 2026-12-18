# PROGRESS â€” memori proyek CircaDay

Diperbarui di akhir setiap sesi kerja (manusia atau AI). Urutan: status ringkas â†’ checklist FR â†’ log harian (terbaru di atas).

## Status ringkas

- **Hari ini**: H4 (17 Des 2026)

- **Fase**: Backend (F0–F11 + penguatan guard non-medis AI), aset & kalibrasi MediaPipe (`origin/mediapipe` digabung ke `fe/auto-malam`), rencana kafein harian (`caffeinePlan.ts`), serta Frontend `DESIGN.md` v2 + revisi bentuk tegas 4px (LANGKAH A `e61089f`, LANGKAH B `27551ce`, LANGKAH C `4aa64d1`) selesai dan terverifikasi.

- **Next step**: (1) Lanjut LANGKAH D (`/settings`, `/auth`, `/privacy`, `404`) lalu LANGKAH E (`/admin`) setelah konfirmasi pemilik; (2) uji kamera & mikrofon live (aset MediaPipe di `public/mediapipe/` sudah tersedia) beserta kalibrasi `?debug=1`; (3) jalankan uji manual BACKEND.md 15 & demo juri README 12.2 untuk mencentang checklist FR.

- **Tugas BE kecil yang tertunda**: Selesai (`POST /api/auth/demo` mereset sandi & `full_name` juri via `auth.admin.updateUserById`; `proxy.ts` mengalihkan `/` → `/hari-ini` 307 jika cookie `cd_seen=1` tanpa `?tentang=1`; guard non-medis `MEDICAL_CLAIM_DETECTED` aktif di semua endpoint AI).

- **UI**: Branch `fe/auto-malam`: **LANGKAH A** (`e61089f`), **LANGKAH B (`/recovery`)** (`27551ce`), **LANGKAH C (`/history`)** (`4aa64d1`), **LANGKAH D (`/settings`, `/auth`, `/privacy`, `404`)**, dan **LANGKAH E (`/admin`)** selesai G0–G4 dalam 2 putaran; `origin/mediapipe` (`6adfd88`) sudah digabung bersih. Seluruh epic frontend LANGKAH A–E dan Modul 9 Paket A–D (FR-46, FR-47, FR-48 + FR-36, FR-49 Mode kerja) selesai; tersisa uji webcam fisik FR-49 & poles lintas halaman (E8).

- **UI kode (dari review 14 Des)**: selesai — grid titik (`--dot`, `--color-dot`, `.hero-band-dots`) dihapus bersih di seluruh `src/**` (`0` referensi tersisa); pita hero memakai `band` polos.

- **Blocker**: –

## Checklist FR (centang = lulus kriteria penerimaan README bagian 7)

### Modul 9

- [x] FR-46 Onboarding 30 Detik — `OnboardingQuestions` + `OnboardingPreviewBattery` di dalam panggung, penyamaran tanpa angka energi (CDP lolos), "belum diisi" + nilai netral di Lihat detail, pita Data contoh di lewati/preset/demo — lulus kriteria README 7 (15 Des)

- [ ] FR-49 Mode Kerja — `WorkModeTrigger` + `WorkModeBar` (pita bawah layar, modal privasi FR-12, cek 10 detik MediaPipe, jadwal cek penutup, tab tersembunyi) terverifikasi 165/165 test & CDP kamera uji (`getUserMedia` + `track.stop()` `liveTracks: 0`); tunggu uji manual webcam fisik menunduk > 20° (15 Des)

### P0

- [ ] FR-01 Mode Tamu (H1) â€” Zustand persist + landing `/` + simulator `/hari-ini` + HTTP 200 siap, belum diuji manual di browser

- [ ] FR-02 Registrasi & Login (H3) â€” client Supabase + `/auth` + edit akun 8.6.1 siap, belum diuji manual dengan Supabase live

- [ ] FR-03 RBAC (H3) â€” middleware (307 `/admin`â†’`/auth` terverifikasi live) + `requireRole` + RLS + `/admin` siap, belum diuji manual dengan Supabase live

- [ ] FR-04 Akun Demo Juri (H3) â€” `POST /api/auth/demo` (termasuk reset sandi & `full_name` via `updateUserById`, lulus unit test) + `/auth` + `/admin` + tampilan read-only akun juri di `/settings` (lulus jsdom test 0 input) siap, belum diuji manual dengan Supabase live

- [ ] FR-05 Check-in Rutinitas (H1) â€” `CheckinSheet` + Zod siap, tunggu uji browser

- [ ] FR-06 Pencatat Kafein (H1) â€” `CaffeineSection` combobox + isi sendiri siap, tunggu uji browser

- [ ] FR-07 Manajemen Tugas (H1) â€” `TaskListPanel` CRUD + centang + peringatan zona Kehabisan siap, tunggu uji browser

- [ ] FR-10 Modal Izin Transparan (H2) â€” `PrivacyConsentView` sebelum `getUserMedia` siap, tunggu uji browser

- [ ] FR-11 Scan Kelelahan 10 Detik (H2) â€” `FatigueScanDialog` (MediaPipe lazy + `track.stop()`) siap, butuh aset `/public/mediapipe` & uji perangkat

- [ ] FR-13 Pemulihan Terpandu 30 Detik (H2) â€” `/recovery` verifikasi kamera/pose/mic/timer + bonus realistis & batas 20% siap, tunggu uji perangkat

- [ ] FR-14 Cek Kebisingan 5 Detik (H2) â€” `NoiseCheckDialog` Web Audio dBFS siap, tunggu uji perangkat

- [ ] FR-15 Mode Tanpa Sensor (H2) â€” slider manual, pilih bising manual, pemulihan timer siap, tunggu uji browser

- [ ] FR-20 Grafik Baterai 24 Jam (H1) â€” engine + `Battery24` + `Character` + test siap, tunggu uji visual browser

- [ ] FR-21 Zona, Batas Kopi, Skor Tidur (H1) â€” penanda baterai + `DetailSheet` siap, tunggu uji visual

- [ ] FR-22 Simulator What-If (H1) â€” `WhatIfPanel` 3 slider + headline banding + sel putus-putus siap, tunggu uji browser

- [ ] FR-23 Preset Skenario 1-Klik (H1) â€” dropdown skenario + `GET /api/cms/public` + fallback lokal siap, tunggu uji browser

- [ ] FR-25 AI Auto-Scheduler (H3) â€” `POST /api/ai/schedule` + `TaskListPanel` + batalkan susunan siap, tunggu uji live

- [ ] FR-26 AI Sintesis Multimodal (H3) â€” `POST /api/ai/insight` + `InsightPanel` + tombol aksi siap, tunggu uji live

- [ ] FR-28 Fallback Lokal Otomatis (H3) â€” fallback server & klien + label â€œSaran lokalâ€ siap, tunggu uji live

- [ ] FR-29 Gateway AI Aman (H3) â€” rate limit 429 + countdown 60d + 0 secret di bundle siap, tunggu uji live

- [ ] FR-31 Dashboard Analitik 7 Hari (H3) â€” `/history` `TrendChart` lazy + heat map 7Ã—24 + faktor dominan siap, tunggu uji browser

- [ ] FR-32 Mode Demo 1-Klik & Reset (H1) â€” `generateDemoSeed` deterministik + dialog konfirmasi + pita reset siap, tunggu uji browser

- [ ] FR-37 Wellbeing CMS (H3) â€” API + `/admin` tab Konten (4 sub-tab + toggle non-optimistis) siap, tunggu uji live

- [ ] FR-39 Log Telemetri AI (H3) â€” API + `/admin` tab Log AI berfilter & paginasi siap, tunggu uji live

- [ ] FR-41 Badge Status Sistem (H4) â€” footer status diam di `AppShell` siap, tunggu uji browser

- [ ] FR-42 Kontrol Hapus Data (H3) â€” `DELETE /api/user/data` + `/settings` dialog konfirmasi `HAPUS` siap, tunggu uji live

- [ ] FR-43 Disclaimer & Halaman Privasi (H4) â€” footer disclaimer + modal izin + `/privacy` siap, tunggu uji browser

### P1

- [ ] FR-08 Micro-Journal (UI + opt-in siap) Â· [ ] FR-09 Profil Biologis (UI `/settings` siap) Â· [ ] FR-12 Overlay Landmark (canvas + sembunyikan video siap) Â· [ ] FR-16 Latihan Napas (lingkaran napas `/recovery` siap)

- [ ] FR-17 Ambient Sound (`AmbientPlayer` Web Audio siap) Â· [ ] FR-19 Panel Debug (`DebugPanel` `?debug=1` siap) Â· [ ] FR-24 Rincian Faktor (tooltip + `DetailSheet` siap) Â· [ ] FR-27 Pola Mingguan (API + `/history` siap)

- [ ] FR-30 Riwayat & Arsip (API + `/history` + sheet detail siap) Â· [ ] FR-33 Ekspor CSV (unduh CSV di `/history` siap) Â· [ ] FR-38 Konstanta Mesin (API + `/admin` + pratinjau `MiniBattery` siap) Â· [ ] FR-45 Cloud Sync (API + sync saat login & `/settings` siap)

### P2

- [ ] FR-18 Dikte Suara Â· [ ] FR-34 Ekspor PDF Â· [ ] FR-35 Tema Adaptif (token gelap + `theme-init.js` + `/settings` siap) Â· [ ] FR-36 Notifikasi (sakelar `/settings` bila didukung) Â· [ ] FR-40 Audit Log & Users (API + `/admin` siap) Â· [ ] FR-44 PWA

### 2026-12-15 (H3) � PAKET A: FR-46 Onboarding 30 detik (tanpa data karangan, 3 pertanyaan di panggung)

- **Dikerjakan**:

  - `TodayClient.tsx`: keadaan kosong kunjungan pertama diganti **onboarding di dalam panggung** (bukan modal) � baterai kosong bergaris putus-putus + panel 3 pertanyaan; `createDefaultDailyLog` tidak lagi mengisi tampilan pertama (kini hanya basis log setelah jawaban; pemakaian di preset contoh tetap, berpita "Data contoh").

  - Komponen baru `OnboardingQuestions.tsx`: 3 pertanyaan satu per satu meluncur horizontal (`AnimatePresence` �36px arah maju/mundur), indikator **3 bar terisi** (bukan "1/3"), tombol "Lewati, pakai contoh hari".

  - Komponen baru `OnboardingPreviewBattery.tsx`: 24 sel kosong dashed yang menyala dari jawaban sementara (`simulate()` asli), tanpa angka.

  - `TodaySentencePanel.tsx` + `ValueToken.tsx`: field yang belum diisi tampil "belum diisi" (dotted ink-2) + catatan nilai netral; mengisi field menghapus tanda.

  - `DetailSheet.tsx`: prop `neutralNotes` menyebut nilai netral mesin ("durasi layar 6 jam (sedang); HP off 22.00; kondisi pikiran biasa").

  - Lewati ? contoh hari 1-klik dengan pita "Data contoh � Kosongkan" (jalur preset/demo tidak berubah).

- **Verifikasi**: `tsc` 0, `vitest` **141/141**, `lint` 0, `build` 23/23; CDP penyamaran 1440 & 375 (`angkaEnergi: 0` sebelum jawab, `selTerisi: 23` + toast setelah, `dataContoh: true` di lewati, overflow 0). Bukti: `docs/epics/EPIC/fr46*`.

- **Next step**: PAKET B (FR-47 `/cara-kerja` + landing "Kenapa bisa dipercaya" + tombol "Kenapa?") menunggu "lanjut".

## Log harian

### 2026-12-18 (H5) — Tur Betra otomatis untuk tamu/guest baru, reset pasca-hapus data, & tombol cepat di `/hari-ini` (Antigravity / Gemini)
- **Dikerjakan**:
  - `src/lib/stores/tourStore.ts` & `src/lib/tourStore.test.ts`: Menambah `hydrated` (`onRehydrateStorage`) dan `reset()` (+ 1 unit test) agar tamu baru maupun pasca-"Hapus semua data" selalu mendapat Tur Betra 1× secara pasti.
  - `src/components/today/TodayClient.tsx`: Memastikan Tur Betra aktif otomatis (`700ms`) untuk tamu/guest baru setelah selesai/lewati onboarding maupun "Lihat contoh hari", serta menambah tombol teks **"Tur Betra"** di subheader `/hari-ini` (desktop & mobile ≥ 44px).
  - `src/components/settings/SettingsClient.tsx`: Memanggil `useTourStore.getState().reset()` pada aksi **"Hapus semua data"**.

### 2026-12-18 (H5) — Perbaiki panggilan AI Gemini (`AQ.` ke AI Studio tanpa `vertexai: true`, `gemini-3.5-flash-lite`) & pulihkan akun admin developer (Antigravity / Gemini)
- **Dikerjakan**:
  - `src/lib/ai/gemini.ts`: Menghapus routing paksa `vertexai: true` untuk key `AQ.` (penyebab `403 SERVICE_DISABLED` karena key Google AI Studio format baru juga berawalan `AQ.`), menjaga `thinkingBudget: 0` untuk `gemini-2.5-flash*`, dan mencatat kode status error non-sensitif di log server. Terverifikasi langsung terhadap Google API dengan model `gemini-3.5-flash-lite` + skema JSON `insight` (`SUCCESS`).
  - `src/lib/server/config.ts`, `tools/build_schema.py`, `supabase/schema.sql`: Menaikkan bawaan `ai_timeout_ms` dari `5000` → `12000` ms.
  - Memulihkan akun developer `admin@circaday.com` (`role: "admin"`) di Supabase yang sempat hilang dan memverifikasi login berhasil.
  - `src/components/auth/AuthClient.tsx`, `src/components/components.test.tsx`, `README.md`: Menghapus tombol publik `"Masuk sebagai juri"` dari halaman `/auth` sesuai arahan pemilik (login juri/admin lewat email & sandi standar).
- **Next step**: Push ke `fe/auto-malam`; di Vercel pastikan `GEMINI_MODEL=gemini-3.5-flash-lite` dan `GEMINI_API_KEY` memakai key baru lalu Redeploy.

### 2026-12-18 (H5) — Dokumen pengumpulan Techcomfest 2027 (`docs/PRD.md`, `README.md` juri, `docs/media/`, `docs/VIDEO-SCRIPT.md`) (Antigravity / Gemini)
- **Dikerjakan**:
  - **A) Pindahkan PRD**: Memindahkan seluruh isi PRD v2.1 dari `README.md` ke `docs/PRD.md` tanpa mengubah isi (9 tautan relatif diperbarui) dan memperbarui rujukan di `AGENTS.md`, `FRONTEND.md`, `BACKEND.md`, dan `DESIGN.md` (+ catatan `Rujukan lama 'README §x' = docs/PRD.md §x` di `AGENTS.md`).
  - **B) `README.md` baru untuk juri**: Ditulis berdasarkan eksplorasi aplikasi aktual (`npm run dev` & `next start`), berisi 16 bagian lengkap (badge, pratinjau 5 screenshot desktop & HP di `docs/media/`, panduan mulai 1 menit, skenario uji 3–4 menit tanpa fitur yang dicabut, masalah bersumber, tabel fitur aktual, 2 diagram Mermaid, ringkasan rumus & konstanta + dasar ilmiah, Hybrid AI, privasi & keamanan, stack, cara menjalankan lokal, struktur folder, hasil tes/Lighthouse nyata, keterbatasan, tim & kredit, lisensi).
  - **C) `docs/VIDEO-SCRIPT.md`**: Naskah video demo 3 menit 45 detik per adegan + daftar persiapan rekam, shot list B-roll, musik/subtitle/gaya teks layar, dan checklist akhir.
- **Verifikasi**: Seluruh tautan internal `README.md` / `docs/PRD.md` / `docs/VIDEO-SCRIPT.md` lulus (`ALL_LINKS_OK`), pemindaian secret & kredensial asli 0 temuan, 5 gambar `docs/media/` terverifikasi bersih, `npx vitest run` (**245/245 lulus**, 25 file setelah merge `fix/admin-tab-dan-mobile-360`), `npm run build` (**27/27 rute**).

### 2026-12-18 (H5) — GSAP + ScrollTrigger + Lenis (60/120Hz/HP), fix hydration & sticky `/hari-ini`, & redesign `/auth` beranimasi (Antigravity / Gemini)
- **Dikerjakan**:
  - Memasang `gsap` + `ScrollTrigger` (`ScrollWordReveal` judul muncul per kata di seluruh landing & zona `/hari-ini`), `lenis` (`SmoothScrollProvider` tersinkron ke `gsap.ticker` dengan `lagSmoothing(0)`, `syncTouch: false` untuk mobile, jeda otomatis saat modal/tur mengunci scroll), serta animasi masuk `whileInView` + hover pointer-halus (`useCanHover` + CSS media query agar bebas hydration mismatch) di `Panel`, `Stage`, dan `LandingFaq`.
  - Melepas `md:sticky md:top-[140px]` pada kolom kiri `TodayClient.tsx` agar kartu kiri tidak meloncat saat dropdown `Ingatkan aku` dibuka, serta menghapus garis atas ganda di dalam `ReminderRow.tsx`.
  - Merancang ulang `src/components/auth/AuthClient.tsx` agar ringkas minim teks dengan tepat 1 tokoh Betra besar (`168px`, tanpa remount SVG) yang berganti ekspresi tiap pindah kolom (`Berpikir`, `Kaget` mulut menganga, `Malu`, `Lega`, `Habis`), meter kesiapan 12 sel, bilah fokus input GPU, dan indikator kekuatan sandi live 4-bar (+ unit test `AuthClient` di `components.test.tsx`).
- **File utama**: `package.json`, `src/app/{layout,page,globals}.css`, `src/components/shell/SmoothScrollProvider.tsx`, `src/components/motion/ScrollWordReveal.tsx`, `src/components/ui/{Panel,Stage,Sheet}.tsx`, `src/components/landing/{LandingHero,LandingFeatures,LandingTrust,OneDayScroll,LandingFaq}.tsx`, `src/components/today/{TodayClient,ReminderRow}.tsx`, `src/components/auth/AuthClient.tsx`, `src/components/components.test.tsx`, `docs/DECISIONS.md`.
- **Hasil uji**: `npx tsc --noEmit` (0 error), `npm run lint` (0 error/warning), `npx vitest run` (**245/245 lulus** di 25 file tes), 0 hex mentah / 0 `dangerouslySetInnerHTML` pada file baru.
- **Masalah**: –
- **Next step**: Merge PR `fix/admin-tab-dan-mobile-360` ke `fe/auto-malam` & perbarui env Gemini di Vercel lalu redeploy.

### 2026-12-18 (H5) — Fix sub-tab Admin, alignment `ActNowCard`, audit & perbaikan responsif HP 360px, & diagnosis AI (Antigravity / Gemini)
- **Dikerjakan**:
  - Memperbaiki bug `.tab-stable` (`inline-grid`) pada sub-tab CMS (`Kartu saran` dkk.) dan tab horizontal mobile di `AdminClient.tsx` agar indikator aktif `layoutId` tidak geser/tumpang tindih.
  - Memperbaiki lebar baris sorotan teratas `ActNowCard.tsx` (`w-[calc(100%+16px)] -mx-2`) agar rata penuh sampai garis kanan.
  - Memperbaiki layout responsif 360px: baris `Jam lain` + `−`/`+` dan pil jam cepat di `OnboardingQuestions.tsx`, tombol mobile `Simulasi` di `CompactInstrumentBar.tsx`, `flex-wrap` tambah cepat kafein di `CaffeineSection.tsx`, `max-w-full` & padding ringkas di `SegmentedControl.tsx`, serta `max-w-[calc(100vw-24px)]` + `collisionPadding={12}` pada popover `TodaySentencePanel.tsx`, `SettingsClient.tsx`, `WhyButton.tsx`, dan `CaffeineSection.tsx`.
  - Mendiagnosis `FALLBACK_LOCAL` pada AI live: `GEMINI_MODEL` di Vercel terisi `gemini-3.5-flash-lite` (tidak ada) dan key Vertex AI `AQ.` kena `403 SERVICE_DISABLED` karena `aiplatform.googleapis.com` belum diaktifkan di project GCP `499953539851`.
- **File utama**: `src/components/admin/AdminClient.tsx`, `src/components/today/{ActNowCard,CaffeineSection,CompactInstrumentBar,OnboardingQuestions,TodaySentencePanel}.tsx`, `src/components/settings/SettingsClient.tsx`, `src/components/ui/{SegmentedControl,WhyButton}.tsx`.
- **Hasil uji**: `npx tsc --noEmit` (0 error), `npm run lint` (0 error/warning), `npx vitest run` (**244/244 lulus** di 25 file tes).
- **Masalah**: Chrome remote debugging belum aktif sehingga audit visual otomatis browser belum berjalan; perbaikan Gemini AI menunggu aktivasi `aiplatform.googleapis.com` atau ganti key AI Studio (`AIza...`) + `GEMINI_MODEL=gemini-2.5-flash-lite` di Vercel.
- **Next step**: Merge PR `fix/admin-tab-dan-mobile-360` ke `fe/auto-malam`, perbarui env Gemini di Vercel & redeploy sebelum pengumpulan.

### 2026-12-18 (H5) — Fix UX pemilih jam bangun cepat & kotak durasi tidur tidak bergeser (`OnboardingQuestions`, `TodaySentencePanel`) (Antigravity / Gemini)
- **Dikerjakan**:
  - **Pemilih jam bangun (`OnboardingQuestions.tsx`)**: menambah 8 pil cepat 1-ketuk (`05.00`–`09.00`) dalam `grid-cols-4` tetap + dropdown pilih jam langsung (`00.00–23.30`) dan tombol `−`/`+` untuk geser 30 menit agar tidak perlu klik berkali-kali.
  - **Kotak durasi tidur & kopi tidak lagi pindah-pindah (`OnboardingQuestions.tsx`)**: menghapus ikon `<Check>` dinamis & `flex-wrap`/`layoutId` yang sebelumnya memperlebar tombol aktif +21px sehingga kotak bergeser/pindah baris; mengunci seluruh pilihan dalam `grid grid-cols-3 sm:grid-cols-6`.
  - **Popover Kalimat hari ini (`TodaySentencePanel.tsx`)**: menambah 4 pintasan jam bangun cepat (`05.30`, `06.00`, `07.00`, `08.00`) di popover bangun dan mengunci `min-w-[6.8ch]` pada token durasi tidur agar kalimat/popover tidak bergeser saat nilainya berubah.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**244/244 lulus**), `npm run build` (**27/27 rute**).

### 2026-12-18 (H5) — Detail mikro ekspresif Betra & umpan balik hangat (`betraVoice.ts`, `/recovery`, `/hari-ini`, `/history`) (Antigravity / Gemini)
- **Dikerjakan**:
  - Menambah utilitas murni `src/lib/betraVoice.ts` (+ 4 unit test `betraVoice.test.ts`): sapaan peka waktu WIB (`greetingByWibClock`), kutipan reaksi ketuk per zona (`betraTapQuote`), semangat live saat pemulihan (`betraRecoveryCheer`), ucapan selesai personal per protokol (`betraRecoveryDoneLine`), dan perhitungan streak hari berturut-turut (`computeConsecutiveStreak`).
  - **Pemulihan (`RecoveryClient.tsx`)**: balon semangat live dari Betra selama sesi berlangsung, kilas ekspresi `Lega` + loncatan halus tiap langkah selesai, serta lompatan lega + 6 micro-sparks LED (`--stage-segar`) + balon ucapan semangat personal per protokol pada layar selesai.
  - **Hari ini (`TodayClient.tsx`)**: sapaan waktu WIB di panggung, tokoh Betra yang bisa diketuk untuk menyahut sesuai zona energi (serta menyahut saat perubahan kopi membuat malam jauh lebih lega), dan pil angka melayang `+X%` di atas Betra saat tidur siang / jalan kaki ditambahkan.
  - **Jadwal tugas (`TaskListPanel.tsx`) & Riwayat (`HistoryClient.tsx`)**: kilas halus `--positive-text/10` saat mencentang tugas + pesan apresiasi hangat saat semua tugas hari ini beres; catatan streak hari berturut-turut di kepala `/history` (bila ≥ 2 hari).
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**244/244 lulus**, 25 file), `npm run build` (**27/27 rute**).

### 2026-12-18 (H5) — Penyempurnaan Lapisan Bit bebas bintik & 3 variasi pembatas (`BitField`, `BitDivider`, `BitConstellation`) (Antigravity / Gemini)
- **Dikerjakan**:
  - Menghapus grid bintik-bintik & kotak piksel acak di dalam kartu (`BitField.tsx`, `globals.css`) yang membuat mata lelah, menggantinya dengan 4 bahasa instrumen halus sesuai fungsi kartu: **kilau tepi rambut + sapuan matte sudut** (`idle`), **bilah progres 3px tepi bawah** (`progress`), **kurva peluruhan mulus `decayCurvePaths`** (`decay` kafein), dan **penggaris skala jam tipis** (`ticks` jadwal & pengingat) + sorotan kursor permukaan matte 140px tanpa bintik.
  - Membuat 3 variasi pembatas `BitDivider` (`pulse` 8 kapsul ramping memudar, `ruler` skala waktu dengan simpul tengah, `horizon` lengkungan kurva sirkadian tunggal) yang dipasang bergantian di `/`, `/history`, dan `/settings`.
  - Melembutkan `BitConstellation` (garis kurva tipis + simpul bundar lembut) dan `ScanSweep` (puncak `0,08`).
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**240/240 lulus**, termasuk tes baru `decayCurvePaths`), `npm run build` (**27/27 rute**), dan inspeksi visual 16 screenshot Malam & Siang (0 console error, 0 overflow 375px, 12/12 elemen diam saat reduced motion).

### 2026-12-18 (H5) — Lapisan Bit (`BitField`, `BitDivider`, `ScanSweep`, `BitConstellation`) (Antigravity / Gemini)
- **Dikerjakan**:
  - **Utilitas murni & satu sumber zona (`src/lib/ambient.ts`, `src/lib/ambient.test.ts`, `src/lib/hooks/useLiveAmbientZone.ts`)**: Menambah pemetaan zona token tanpa hex (`--cell-*`, `--ink-3`), PRNG deterministik `idleBitSlots` (5–8 bit tepi bersih, 3–6s), `dataToColumns` (`decay` 12 kolom memakai `caffeineAt` engine, `ticks` 24 kolom untuk jadwal tugas & pengingat aktif, `progress` 24 bit tepi bawah bangun→sekarang), `circadianConstellationBits` (20–30 bit kurva sirkadian), `scanSweepCycleSec` (9±2s), serta hook satu sumber zona energi SEKARANG (`useLiveAmbientZone`).
  - **Komponen & CSS GPU-only (`src/components/ambient/*`, `src/app/globals.css`)**:
    - `BitField` (opt-in via prop `ambient` di `Panel.tsx`, bawaan mati): grid titik 2px CSS `radial-gradient` (12px desktop / 14px mobile) ber-`mask-image` memudarkan area teks, sentuhan kursor desktop (`pointer: fine` saja, rAF-throttled `--mx/--my`, 0 re-render), serta `IntersectionObserver` yang menjeda animasi langsung lewat atribut DOM `data-paused` (`contain: layout style paint`, 0 React re-render saat scroll).
    - `BitDivider`: 24 sel mini `6×10px` (radius 1px, celah 3px) yang menyala kiri→kanan sekali saat masuk viewport (stagger 25ms) lalu diam di 40% (maks 3/halaman).
    - `ScanSweep`: kilau pindai 1px + pendar tipis di `Stage.tsx` (puncak opacity `0,12`, di-mask dari angka utama, siklus 9±2s).
    - `BitConstellation`: 24–26 bit kurva sirkadian mengambang di atas `EnergySplash` pada Hero landing, `/history` kosong, dan `404`.
  - **Penempatan & batasan**: Terpasang pada kartu `/hari-ini` (`progress` Kalimat hari ini, `decay` Kopi hari ini, `ticks` Jadwal tugas & Pengingat, `idle` kartu lain), `/recovery`, `/history` (+ 1 `BitDivider`), `/settings` (+ 2 `BitDivider`), `/` (+ 3 `BitDivider` & `BitConstellation` hero), dan `404`. Bebas ambient di `/admin`, sheet/modal, toast, popover, dan input form.
  - **Dokumen**: Menambah `DESIGN.md` §4.10 Lapisan Bit + revisi §4.7/§4.8/§4.9 dan mencatat keputusan di `docs/DECISIONS.md`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**239/239 lulus**, 24 file termasuk 7 tes `ambient.test.ts`), `npm run build` (**27/27 rute**), 16 screenshot sebelum & sesudah (`docs/epics/LapisanBit/before/` & `after/`, 1280 & 375, Malam & Siang, 0 console/hydration error, 0 horizontal scroll, CLS identik `0,0914` → +0,0000 CLS dari ambient, `prefers-reduced-motion` menjeda 12/12 elemen ambient di `/hari-ini`). Belum di-commit/push.

### 2026-12-18 (H5) — Fix indikator garis bawah navbar melompat (`AppShell.tsx`, `globals.css`) (Antigravity / Gemini)
- **Dikerjakan**:
  - Mengganti indikator tab aktif berbasis `motion.span layoutId` di header desktop (`sticky top-0`) dan bar bawah mobile (`fixed bottom-0`) pada `src/components/shell/AppShell.tsx` dengan satu elemen indikator persisten bergeser GPU (`translate3d`) memakai koordinat lokal `<nav>` (`offsetLeft`/`offsetWidth` + `ResizeObserver` untuk desktop, `translate3d(idx * 100%, 0, 0)` pada `w-1/4` untuk mobile).
  - Menghapus `view-transition-name: nav-aktif` (`.vt-nav-desktop` dan aturan `::view-transition-*(nav-aktif)`) di `src/app/globals.css` yang sebelumnya bentrok dan menganimasikan ganda indikator desktop saat `ViewTransition` aktif.
  - Menghilangkan lompatan vertikal/diagonal saat pindah halaman setelah scroll, tanpa fly-in saat muat pertama, serta tetap menghormati `prefers-reduced-motion`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**232/232 lulus**), `npm run build` hijau. Belum di-commit/push.

### 2026-12-18 (H5) — Paket umpan balik pengguna pra-code freeze (P0-1 s.d. P2) (Antigravity / Gemini)
- **Dikerjakan**:
  - **P0-1 Bug pergantian hari & interpolasi lewat tengah malam**: Memperbaiki `energyAtClock()` (`src/lib/liveEnergy.ts`) memakai jam relatif terhadap jam bangun (`rel`) sehingga jam `23.50 → 00.10 → 00.30 → 01.00` turun monoton (`12,6% → 11,1% → 9,5% → 8,5%`, bukan melompat ke ~77% fase tidur pagi). Menambah `activeDayIsoWib()` (`src/lib/format.ts`) & `useActiveDayIsoWib()` (`src/lib/hooks/useClientClock.ts`) dan menerapkannya di `useTodaySimulation.ts`, `HistoryClient.tsx`, `AppShell.tsx`, dan `WorkModeBar.tsx` agar hari aktif berganti saat jam bangun log kemarin terlewati (minimal `04.00 WIB`), bukan tepat tengah malam.
  - **P0-2 Bar navigasi bawah HP**: Memindahkan 4 tab utama (`Hari ini`, `Pemulihan`, `Riwayat`, `Pengaturan`) di `< 768px` ke bar bawah tetap `h-16` + `safe-area-inset-bottom` (`AppShell.tsx`, target `93,75×64px`, indikator meluncur `layoutId`, 0 overflow di 375px); header atas HP kini hanya logo + tema + akun; `ToastHost` & `DebugPanel` naik otomatis lewat `--bottom-nav-offset`.
  - **P0-3 Matikan ViewTransition di HP**: Menambah `useDisablePageViewTransition()` & `SafeViewTransition` (`PageTransition.tsx`, `AppShell.tsx`, `LandingTopBar.tsx`, `LandingHero.tsx`, `TodayClient.tsx`) + media query CSS di `globals.css` untuk mematikan `<ViewTransition>` halaman di `< 768px`, `pointer: coarse`, atau `prefers-reduced-motion` (desktop tetap aktif).
  - **P1-1 Angka utama vs sekunder & Siap tidur nyenyak**: Panggung `/hari-ini` menampilkan satu angka utama besar (energi **Sekarang** saat terjaga, atau **Saat tidur nanti** saat simulasi/perencanaan) + satu angka sekunder `20–22px` (≤ 40% ukuran utama) dipisah garis tegas; mengganti `"Kesiapan tidur"` → `"Siap tidur nyenyak: XX/100"` + popover penjelasan di `/hari-ini`, `/settings`, `LandingHero`, `CompactInstrumentBar`, `DetailSheet`, dan `/history`.
  - **P1-2 Aturan tidur lebih jujur**: Menambah `caffeine_min_lead_h = 8` (Drake dkk. 2013 terverifikasi) di `tools/engine_reference.py` → generate ulang `engine.fixture.json` → `src/lib/engine/engine.ts` + `src/lib/schemas/cms.ts` → `python tools/build_schema.py` (tidur `01.00` → batas kopi paling lambat `17.00`). Menambah peringatan jeda layar `< 1 jam` di `TodaySentencePanel.tsx`, chip utang tidur `≥ 1 jam` + aksi di `TodayClient.tsx`, serta akumulasi utang tidur 7 hari di `HistoryClient.tsx`.
  - **P1-3 Bonus sesi 30 detik realistis**: Menurunkan `energy_boost` ke `2/2/3/3%` (`fallback.ts`, `schema.template.sql` → `schema.sql`, `cmsStore.ts`, `TodayClient.tsx`) + unit test di `recoveryBonus.test.ts`.
  - **P1-4 Keterbacaan & sentuhan**: Memperbarui `ValueToken.tsx` (bingkai + latar `band` + ikon chevron + `.hit` ≥ 44px) dan tombol `"Isi"`/`"Ubah"` (`AccountPanel.tsx`, `variant="secondary"`, `h-11`), menyeragamkan hierarki tombol (satu primer filled per zona), menaikkan kontras `--ink-2` (`#3A5048` siang / `#A6B6B0` malam) & `--on-stage-2` (`#B2C2BC`), serta mempertegas lompatan luminans zona di `globals.css`.
  - **P2 Sisa teks & riwayat `< 3` hari**: Menghapus teks `"panel gelap"` di `SettingsClient.tsx`; menampilkan tampilan ringkas `< 3` hari di `HistoryClient.tsx` (hari yang ada + baris bayangan `Besok`/`Lusa` + kartu *"Riwayatmu terisi setiap hari. Kembali besok untuk melihat polanya."*).
  - **DITOLAK**: Grafik kortisol/hormon tidur ML & migrasi penuh Material Design dicatat di `docs/DECISIONS.md`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**232/232 lulus**, 23 file termasuk fixture Python), `npm run build` (**27/27 rute**), serta screenshot 375px & 1280px (Malam & Siang). Belum di-commit/push.

### 2026-12-18 (H5) — Perbaikan tampilan baterai di mobile (`Battery24`, `BatteryTimeline`, `TodayClient`, `globals.css`) (Antigravity / Gemini)
- **Dikerjakan**:
  - **Penunjuk atas `Sekarang` & `Tidur` (`Battery24.tsx`)**: Mengganti penjepitan berbasis persen tetap dengan tata letak berbasis lebar piksel nyata (`ResizeObserver` + `layoutTopMarkers`) yang menjepit label di dalam lebar baterai, otomatis meringkas atau menaikkan tingkat vertikal saat berdekatan, serta menjaga teks tetap sejajar di atas garis penunjuknya (tidak lagi bertumpuk seperti `SeTidurrang` di 360px/375px).
  - **Tooltip sel mobile (`Battery24.tsx`)**: Memindahkan `<AnimatePresence>` tooltip sel keluar dari wadah penunjuk atas sehingga mengetuk sel di mobile tidak lagi mendorong baterai turun dan memisahkan garis penunjuk `Sekarang`/`Tidur` dari bodi baterai.
  - **Sel baterai & kisi LED mobile (`Battery24.tsx`, `globals.css`)**: Merapikan radius sel mobile `rounded-[3px] sm:rounded-[6px]`, padding bodi `p-[4px] sm:p-[6px]`, tinggi `h-[74px] sm:h-[84px] md:h-[112px]`, simbol buta warna (`w-[4px]` belah ketupat & `w-[5px]` strip agar tidak meluber dari sel 9px), batas *what-if* putus-putus tipis `border` di mobile, serta kisi LED 4px (`@media (max-width: 639px)`) agar simetris di layar sempit.
  - **Jalur penanda pil (`BatteryTimeline.tsx`)**: Memperbaiki algoritma *row packing* dan estimasi `halfW` agar pil (`☕`, `📵`, `🌙`, `+ Tidur siang`) tidak pernah saling menimpa di 360px/375px (`/hari-ini` maupun `/cara-kerja`), serta mengatur `z-index` per baris agar garis putus-putus baris bawah lewat di belakang pil baris atas.
  - **Kepala panggung `/hari-ini` mobile (`TodayClient.tsx`)**: Menyandingkan `Saat tidur` & `Sekarang` dalam grid 2 kolom di mobile dan memadatkan baris `Kesiapan tidur` + Betra sehingga baterai 24 sel langsung terlihat pada layar pertama 375×812.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**230/230 lulus**, 23 file), `npm run build` (**27/27 rute**), dan verifikasi visual screenshot 375px & 360px (`/`, `/hari-ini` normal/what-if/tooltip, `/cara-kerja`). Belum di-commit/push.

### 2026-12-18 (H5) — Fix kirim catatan harian ke AI & kalibrasi lirik ke atas `rec-2` (Antigravity / Gemini)
- **Dikerjakan**:
  - **Catatan AI (`/hari-ini`)**: Menambah status izin aktif + tombol **`Kirim ke saran AI`** (serta pintasan `Ctrl/Cmd+Enter`) di `TodaySentencePanel.tsx`, dan tautan langsung ke `/settings#ai-privasi` saat izin nonaktif. Memperbarui `fetchInsight` di `TodayClient.tsx` agar selalu membaca `includeJournalInAi` & `journal_text` (di-trim) terbaru dari store, mengirim `journalText` dengan `bypassCache = true`, membuka detail `InsightPanel.tsx` otomatis, serta menampilkan toast umpan balik jujur (AI vs fallback lokal).
  - **Kalibrasi senam mata `rec-2`**: Menambah kalibrasi khusus `eyeLookUp` (`EYE_LOOK_UP_CALIBRATED_MAX_MIN = 0.22`, cek dominasi atas vs bawah `> 0.06`, tolak kedip `blinkAvg >= 0.6`, toleransi kacamata/sedikit mendongak), `eyeLookOut`/`eyeLookIn` (`0.38`), dan `eyeBlink` dua mata (`0.55`) di `src/lib/sensors/recoveryVerify.ts` sehingga tetap bekerja meski CMS Supabase masih menyimpan `min: 0.5`. Memperbarui seed di `src/lib/cms/fallback.ts` & `supabase/schema.template.sql` lalu membangun ulang `supabase/schema.sql` via `python tools/build_schema.py`. Menambah pembacaan `eyeLookUp` di `DebugPanel.tsx` (`?debug=1`) & petunjuk langkah spesifik di `RecoveryClient.tsx`.
  - **Tes unit**: Menambah 2 tes kalibrasi `eyeLookUp` & `eyeBlink` di `src/lib/sensors/recoveryVerify.test.ts` serta 1 tes komponen tombol kirim catatan AI di `src/components/components.test.tsx`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**229/229 lulus**, 23 file), `npm run build` (**27/27 rute**). Belum di-commit/push.

### 2026-12-17 (H4) — Poles UI/UX Final Pra-Code Freeze, Gladi Juri & Lighthouse Mobile (Antigravity / Gemini)
- **Dikerjakan**:
  - Menjalankan audit 2 putaran berbasis skill `impeccable`, `ui-ux-pro-max`, `web-design-guidelines`, dan `unslop` di seluruh 9 rute (`/`, `/hari-ini`, `/recovery`, `/history`, `/settings`, `/privacy`, `/cara-kerja`, `/auth`, `404`) pada desktop `1280×720` & HP `375×667` / `414×896` (Malam & Siang).
  - **Perbaikan utama**:
    - Mobile nav `AppShell.tsx`: 4 tab (`Hari ini`, `Pemulihan`, `Riwayat`, `Pengaturan`) kini muat utuh di `360px` & `375px` tanpa terpotong `Pengatu`; logo mobile `min-w-11 min-h-11`.
    - Above-the-fold & CLS: hero `/` (`LandingHero.tsx`) menampilkan seluruh 3 langkah alur di atas lipatan `1280×720`; `/auth` (`AuthClient.tsx`) membalik urutan di mobile (`order-1 lg:order-2`) sehingga form + **Masuk sebagai juri** langsung tampil di atas lipatan `375×667`; `StageLoadingSkeleton.tsx` & `TodayClient.tsx` menambah `min-h` cadangan sehingga CLS `/hari-ini` turun dari `0.1859` → `0.0047`.
    - Aksesibilitas WCAG AA **100/100**: menambah `aria-label` + `.hit` pada `#sw-journal-ai` (`SettingsClient.tsx`), menaikkan kontras `LandingTrust.tsx` (`text-stage-segar`), `OnboardingPreviewBattery.tsx` (`text-on-stage-2`), dan `CharacterPlayground.tsx` (`text-on-stage-2`).
    - HP dulu & iOS anti-zoom: menaikkan seluruh `<input>`/`<select>`/`<textarea>` publik ke `text-[16px] sm:text-[15px]`, menaikkan target sentuh ≥ 44px (`Lihat detail`, `AmbientPlayer`, `Kembali ke hari ini`, `ValueToken`).
    - Konsistensi & unslop: `min-h-[100svh]` di `page.tsx`, hapus tanda seru & `transition-all` di `BetraTour.tsx`, menyelaraskan skala font non-standar (`21/26/30/34/36/52px` → `20/28/32/48px`).
  - Menulis laporan lengkap + tabel sebelum/sesudah + hasil gladi juri + Lighthouse di `docs/epics/UIUX-final/README.md` (screenshot di `docs/epics/UIUX-final/before/` & `after/`).
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**226/226**, 23 file), `npm run build` (**27/27 rute**). Lighthouse mobile: `/` **Accessibility 100, Best Practices 96, CLS 0.000, FCP 1,24 dtk, Perf 62**; `/hari-ini` **Accessibility 100, Best Practices 96, CLS 0.0047, FCP 1,08 dtk, Perf 51**. Gladi juri README §12.2 lulus semua 7 langkah (`0` console error). Belum di-commit/push sesuai instruksi.

### 2026-12-17 (H4) — Aksen Organik "Percikan Energi" (`EnergySplash`) & Revisi DESIGN 4.7/4.9 (Antigravity / Gemini)
- **Dikerjakan**:
  - Membuat generator murni deterministik `splashPath(seed, points=7, wobble)` & `splashDrops(seed)` di `src/lib/splash.ts` (kurva Catmull-Rom → kubik Bézier tertutup + 1–3 tetes kecil terlepas) beserta 4 unit test di `src/lib/splash.test.ts`.
  - Membuat komponen `src/components/ui/EnergySplash.tsx` dengan 4 varian zona (`segar`, `cukup`, `lelah`, `habis`) yang memakai token `--cell-*`, `--splash-opacity` (`0.12` Siang / `0.15` Malam di `src/app/globals.css`), `filter: none` (tanpa blur/hex/gradasi pelangi), gerak GPU 14–15 detik (`.cd-splash-body`, `.cd-splash-drop`), serta jeda otomatis di luar viewport (`IntersectionObserver`), tab tersembunyi, dan `prefers-reduced-motion`.
  - Memasang `EnergySplash` di luar wadah (total aksen ≤ 2/halaman desktop, ≤ 1 & ≤ 60% lebar layar di `< 768px`, menggantikan vektor garis sebelumnya agar tidak ganda):
    - Landing hero (`LandingHero.tsx`, `segar`, kanan atas luar panggung) & band fitur (`LandingFeatures.tsx` `#dapat`, `cukup`, margin kiri bawah `≥ 768px`), melepas vektor `sirkadian`/`gelombang-suara` di landing (`page.tsx`).
    - `/history` kosong (`HistoryClient.tsx`, `lelah`, belakang ilustrasi kosong di luar panggung).
    - `404` (`src/app/not-found.tsx`, `habis`, menggantikan `sel-terurai` di belakang tokoh Malu).
    - `/recovery` layar selesai (`RecoveryClient.tsx`, zona sesuai `zoneOf(doneShownEnergy)`, `entrance` `scale 0.9 → 1` 400ms lalu bergerak pelan).
  - Memperbarui `DESIGN.md` (§4.7 & §4.9), `FRONTEND.md` (§3), `docs/DECISIONS.md`, dan menambah test `EnergySplash` di `src/components/components.test.tsx`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**226/226**, 23 file), `npm run build` (**27/27 rute**), screenshot 1280px & 375px (Malam & Siang) + uji `prefers-reduced-motion` (`data-paused="true"`, 0 animasi, 0 overflow horizontal). Belum di-commit/push sesuai instruksi.

### 2026-12-17 (H4) — Penataan Ulang Vektor Berjangkar (DESIGN 4.9) & Keseimbangan Halaman Sepi (Antigravity / Gemini)
- **Dikerjakan**:
  - Menyelaraskan seluruh `AccentVector` ke peta **DESIGN.md §4.9 revisi 15 Des** (wajib berjangkar, tanpa vektor melayang di pojok, tanpa menyilang huruf):
    - **Landing Hero (`LandingHero.tsx`, `AccentVector.tsx`)**: Menghapus `sirkadian` melayang di pojok kanan bawah yang menabrak teks langkah 3; menggantinya dengan jalur kurva `sirkadian` lebar penuh (`layout="flow-track"`) yang menghubungkan 3 titik langkah (`Ceritakan harimu` → `Lihat baterai 24 jam` → `Lakukan sarannya`) dengan label bersih di bawah kurva. Juga menaikkan `initial` opacity sel `Battery24.tsx` (`0.45`) agar tidak tampak kosong pada cat pertama SSR.
    - **Landing `#sensor` (`src/app/page.tsx`)**: Menghapus `rasi-wajah` melayang di pojok kanan bawah; menggantinya dengan `gelombang-suara` (`layout="bleed-right"`) yang mengalir dari tepi kiri layar dan berhenti tepat di tepi kiri panggung sensor.
    - **`/auth` (`AuthClient.tsx`)**: Memindahkan `sel-terurai` dari belakang judul `"Masuk ke CircaDay"` turun ke area puncak bukit `LandscapeBackdrop` di bagian bawah panel kiri.
    - **`404` (`src/app/not-found.tsx`)**: Memindahkan `sel-terurai` dari pojok kanan atas yang terpisah agar melingkupi dasar tokoh `Malu` di tengah (seolah tumpah dari baterai).
    - **`/recovery`, `/history`, `/privacy`**: Menghapus vektor melayang di pojok (`orbit`, `skala-jam`, `jejak-bit`) sesuai peta DESIGN 4.9.
  - Mengisi ruang kosong/hambar tanpa menambah slop:
    - **`/recovery` (`RecoveryClient.tsx`, `AmbientPlayer.tsx`)**: Menyejajarkan panggung kiri & daftar sesi kanan (`items-stretch` impas atas-bawah) dan memindahkan `Suara latar` menjadi strip lebar penuh 12 kolom di bawahnya (menghilangkan lubang kosong kiri bawah).
    - **`/history` kosong (`HistoryClient.tsx`)**: Mengganti panel polos menjadi panggung gelap 12 kolom dengan tokoh `Malu` (`onStage`) + kisi pratinjau peta 7 hari belum terisi (`0/7 hari`).
    - **`/privacy` (`src/app/privacy/page.tsx`)**: Menyeimbangkan kepala halaman 12 kolom dengan ringkasan 3 fakta tipografis (`0 byte`, `100%`, `1 klik`).
    - **`/cara-kerja` (`src/app/cara-kerja/page.tsx`)**: Menata bagian bacaan ke grid 12 kolom dengan daftar isi sticky kiri 3/12 + bacaan 9/12 (menghilangkan ruang kosong lebar di sisi kanan).
    - **`/settings` (`SettingsClient.tsx`)**: Melengkapi panggung pratinjau sticky kanan dengan `Rata-rata energi`, `Paruh waktu kafein`, dan ringkasan profil aktif.
  - Menyesuaikan 2 assertion test lama (`orbit`/`skala-jam`) di `src/components/components.test.tsx`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**221/221**, 22 file), `npm run build` (**27/27 rute**), 0 overflow horizontal di 375px pada 7 rute, verifikasi screenshot sebelum/sesudah (Malam & Siang).
- **Next step**: Commit & push ke `origin/fe/auto-malam` agar Vercel langsung memperbarui preview produksi.

### 2026-12-17 (H4) — Perbaikan Visual Tema Siang (Light Mode) (Antigravity / Gemini)
- **Dikerjakan**:
  - Memperbaiki Betra (`Character.tsx` saat `onStage`) agar selalu memakai permukaan `stage-well` dan garis/wajah `on-stage` di tema Siang (tidak lagi tampil seperti stiker putih menyilaukan di atas panggung gelap).
  - Memperbaiki semua pil penanda garis waktu (`BatteryTimeline.tsx` saat `onStage`: kopi, tidur siang, HP off, tidur, serta tooltip penanda) agar memakai token panggung (`bg-stage-well`, `text-on-stage`, `border-stage-line`) di kedua tema.
  - Mempertegas hirarki permukaan tema Siang di `globals.css` (`--bg: #EBF1EE`, `--band: #DFEAE4`, `--border: #C3D3CB`, `--ink: #16231F`, `--ink-2: #445952`, `--stage: #15201C`, `--shadow-panel`) + `Panel.tsx` + `ValueToken.tsx` (chip latar `band` lembut agar token interaktif jelas), serta merapatkan jarak angka `4%` dan label `Kehabisan` di `LandingHero.tsx`.
- **Verifikasi**: `tsc` 0, `lint` 0, `vitest` 25/25 `components.test.tsx`, `next build` 27/27 rute; perbandingan screenshot tema Siang sebelum/sesudah (`docs/epics/EPIC/light-audit/`).
- **Next step**: Push ke `origin/fe/auto-malam` agar Vercel langsung memperbarui preview produksi.

### 2026-12-17 (H4) — Log Login & Aktivitas Khusus Developer (`admin` only) + Dukungan Key Gemini `AQ.` (Antigravity / Gemini)
- **Dikerjakan**:
  - Menambah `src/lib/schemas/activity.ts`, `src/lib/activityLog.ts`, `POST /api/logs/activity`, dan `GET /api/admin/activity` (`requireRole(["admin"])` saja — `demo_admin`/juri ditolak `403`).
  - Memperketat `GET /api/admin/logs` agar `demo_admin` hanya bisa mengakses `category=ai` (FR-39) dan ditolak `403` jika meminta `audit`/`error`; menambah tab **Aktivitas** di `AdminClient.tsx` khusus `role === "admin"` (tersembunyi penuh dari juri) lengkap dengan ringkasan login juri/gagal/24 jam, filter, dan aktor email/peran/IP hash.
  - Memasang `trackActivity()` (tanpa teks bebas/PII) pada `AuthClient`, `AppShell`, `TodayClient`, `RecoveryClient`, `FatigueScanDialog`, `NoiseCheckDialog`, `HistoryClient`, serta `logAudit` `data.sync` di `POST /api/logs/daily`.
  - Memperbarui dukungan otomatis Vertex AI Express Mode (`AQ.`) di `src/lib/ai/gemini.ts` dan menyetel kata sandi khusus developer untuk `admin@circaday.com` di Supabase (terpisah dari `demo@circaday.com` `demo_admin`).
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**221/221 lulus**, 22 file), `npm run build` (**27/27 rute**, 0 warning).
- **Next step**: Push ke `origin/fe/auto-malam` dan lanjut deploy/uji di Vercel.

### 2026-12-17 (H4) — Audit Menyeluruh Pra-Code Freeze & Perbaikan P0/P1 (Antigravity / Gemini)
- **Dikerjakan**:
  - Menyusun laporan audit lengkap di `docs/AUDIT-2026-12-17.md` mencakup pemeriksaan otomatis, buru hardcode/secret/UTC, konsistensi angka, sensor & kamera, E2E 1280px & 375px (9 rute), dan fuzzing Zod API.
  - **Perbaikan P0**:
    - Menyatukan simulasi `/hari-ini` & `/recovery` lewat `selectTodaySimulation` / `useTodaySimulation()` (`src/lib/hooks/useTodaySimulation.ts`), memperbarui `useTodayIsoWib()` agar berganti otomatis melewati `00.00 WIB`, dan mengganti angka `33%` palsu di `/recovery` saat `!hasStoredLog` dengan tautan `"Isi kondisi hari ini"` (+ 4 tes di `src/lib/todaySimulation.test.ts`).
    - Memperbaiki verifikasi senam mata `rec-2` (`src/lib/sensors/recoveryVerify.ts`) agar `eyeLookOut` (lirik kiri) dan `eyeLookIn` (lirik kanan) memverifikasi pasangan konjugat berarah dan menolak arah berlawanan (+ tes di `recoveryVerify.test.ts`).
  - **Perbaikan P1**:
    - Menyamakan proyeksi `object-cover` + `videoWidth×videoHeight` pada `<canvas>` `FatigueScanDialog.tsx` agar titik wajah akurat di portrait HP & 16:9.
    - Menarik `GET /api/logs/daily` 30 hari terakhir saat login di `AuthClient.tsx` meski data lokal tamu kosong.
    - Menghapus hardcode zona `70/40/25` di `liveEnergy.ts`/`useLiveEnergy.ts` dan `65/40/20` di `Battery24.tsx`; menghapus impor mati `useWorkModeStore` di `ReminderRow.tsx`; memakai `currentClockWib()` di `OnboardingQuestions.tsx`; melengkapi pesan Zod Indonesia di `src/lib/ai/schemas.ts` & `400` JSON rusak di `/api/logs/sensor`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**217/217 lulus**, 21 file), `npm run build` (**25/25 rute**, 0 warning). Uji Chrome produksi 1280px & 375px + fuzzing API Zod hijau (`0` overflow di 9 rute 375px, `0` hydration/console error, `0` secret di `.next/static`).
- **Next step**: Tim menjalankan daftar **"Wajib diuji manusia"** di `docs/AUDIT-2026-12-17.md` (webcam fisik `?debug=1`, mikrofon, notifikasi OS, login Supabase live) sebelum commit & code freeze 18 Des 12.00 WIB.

### 2026-12-17 (H4) — Fix error kamera terklasifikasi (Scan wajah, Pemulihan, Mode kerja) & bug cooldown 0% `/recovery` (Antigravity / Gemini)
- **Dikerjakan**:
  - **Klasifikasi error & retry kamera (`src/lib/sensors/mediaStream.ts`, `mediaStream.test.ts`)**: Menambah `classifyMediaError(err): CameraErrorKind`, `cameraErrorMessage(kind)`, `cameraErrorShortStatus(kind)`, `reportCameraError(feature, kind)`, cek `window.isSecureContext`, serta retry otomatis satu kali `{ video: true, audio: false }` bila `OverconstrainedError` / `ConstraintNotSatisfiedError` (+ 3 unit test).
  - **UI error kamera di 3 fitur (`FatigueScanDialog.tsx`, `RecoveryClient.tsx`, `WorkModeBar.tsx`)**: Memisahkan `try/catch` kamera vs pemuatan model (`FaceLandmarker` / `PoseLandmarker`), menampilkan alasan spesifik di dalam panel kamera gelap dengan tombol `"Coba lagi"` dan `"Lanjut tanpa kamera"` (tidak lagi diam-diam pindah manual), serta menambah `attemptIdRef`, `autoPlay`, dan retry transien `AbortError` pada `videoEl.play()`. Di `WorkModeBar`, error menampilkan status singkat di pita bawah tanpa spam notifikasi/toast.
  - **Log sensor ringan (`src/app/api/logs/sensor/route.ts`, `src/lib/server/log.ts`)**: Endpoint `POST /api/logs/sensor` tervalidasi Zod ketat mencatat `system_logs` level `WARN` dengan metadata `{ feature, kind }` saja (tanpa teks bebas/PII).
  - **Fix bug cooldown `/recovery` (`src/lib/recoveryBonus.ts`, `recoveryBonus.test.ts`, `RecoveryClient.tsx`)**: Sesi relaksasi yang menghasilkan bonus `0%` (`boost <= 0`) tidak lagi memperpanjang jeda 20/60 menit; jam internal disegarkan langsung saat sesi selesai dengan toleransi selisih 2 menit.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**212/212 lulus**, 20 file), `npm run build` (**25/25 rute**). Uji Chrome produksi (`http://localhost:3006`):
  - `POST /api/logs/sensor`: payload valid `200`, payload teks bebas `400`;
  - `FatigueScanDialog` `NotAllowedError` → pesan `denied` tampil di panel + `"Coba lagi"` & `"Lanjut tanpa kamera"` (tidak loncat ke manual) + kirim log `{"feature":"fatigue_scan","kind":"denied"}` → klik `"Coba lagi"` setelah izin pulih → `<video>` menyala (`640px`);
  - `RecoveryClient` (`Regangkan badan`) `NotReadableError` → pesan `busy` tampil di panel + kirim log `{"feature":"recovery","kind":"busy"}` → klik `"Coba lagi"` setelah kamera bebas → `<video>` (`640px`) + `<canvas>` kerangka pose menyala;
  - Bug cooldown `0%`: entri `boost: 0` 2 menit lalu tidak menggeser jeda 20 menit dari sesi `boost: 5` 30 menit lalu (semua kartu tampil `+2%/+3% · sesi terakhir 30 menit lalu`);
  - `consoleErrors: []`. Screenshot: `docs/epics/EPIC/camera-errors/`.
- **Next step**: Menunggu instruksi commit/push dari pemilik (belum commit/push).

### 2026-12-17 (H4) — Gabung Scan Wajah & Postur, Kartu Terpisah `/hari-ini`, & Auto-Start Tur Betra (Antigravity / Gemini)
- **Dikerjakan**:
  - Menggabungkan deteksi postur kepala (`pitchDeg`) dan jarak layar (`faceWidthRatio`) via `classifyWorkPosture` ke dalam `FatigueScanDialog.tsx`, dan memperbarui label UI menjadi `Scan wajah & postur`.
  - Menghapus baris pemicu `Mode kerja` dari panel `Cek kondisimu` serta memecah setiap sub-bagian di `Kondisimu` dan `Lakukan ini` menjadi kartu `Panel` terpisah di `TodayClient.tsx`.
  - Mengaktifkan Tur Betra otomatis 1× untuk pengunjung pertama kali (selama `!seen`) di `TodayClient.tsx`.
- **File utama**: `src/components/sensors/FatigueScanDialog.tsx`, `src/components/today/TodayClient.tsx`.
- **Hasil uji**: `npx tsc --noEmit` (0 error), `npm run lint` (0 error/warning), `npx vitest run` (**179/179 lulus** di 14 file tes).
- **Masalah**: –
- **Next step**: Uji visual di browser & siapkan code freeze H5 (18 Des 12.00 WIB).

### 2026-12-17 (H4) — Tambah pengingat 3 waktu makan (Sarapan, Makan siang, Makan malam) & 2 pengingat ramalan di baris "Ingatkan aku" (Antigravity / Gemini)
- **Dikerjakan**:
  - **Store & jenis baru**: Memperluas `ReminderKindId` (`src/lib/stores/reminderStore.ts`) ke **8 jenis** (`coffee`, `critical`, `screenOff`, `breakfast`, `lunch`, `dinner`, `taskStart`, `nap`) + 3 jam makan sendiri (`breakfastHour` bawaan `07.00`, `lunchHour` `12.00`, `dinnerHour` `19.00`) di `localStorage` persist dengan `merge` aman.
  - **Pembuat pesan & jadwal murni**: Membuat `src/lib/reminderMessages.ts` + 5 unit test di `src/lib/reminderMessages.test.ts` — `breakfast` menyebut rentang jam puncak energi dari `simulate()`; `lunch` membaca energi di jam tersebut + jendela penurunan siang dari baris `simulate()` (`factors.dasar`) + cek tugas berat di jam turun; `dinner` mengecek jarak `< 3 jam` vs `≥ 3 jam` ke `bedTime`; `taskStart` 10 menit sebelum tiap tugas berat terjadwal; `nap` 30 menit sebelum zona Rendah/Kritis sebelum 16.00 (kosong jika tidak ada); tidak menjadwalkan jam yang sudah lewat. Tanpa mengubah rumus engine (makan bukan faktor energi).
  - **Perilaku & koordinasi Mode kerja**: Memperbarui `Toast.tsx` & `statusStore.ts` untuk aksi ganda (`"Tunda 15 menit"` + `"Lihat jadwal"` scroll ke `#lakukan-ini` pada pengingat makan); menambah `lastBreakNotifyAt` + tag `"circaday-break"` di `WorkModeBar.tsx` & `ReminderRow.tsx` agar tidak dobel dengan notifikasi Mode kerja; pemilik penjadwal tunggal (`activeSchedulerOwner`).
  - **UI**: Memperbarui `ReminderRow.tsx`, `TodayClient.tsx`, dan `SettingsClient.tsx` menjadi daftar 8 pengingat (`"N dari 8 aktif"`), token jam interaktif (`Popover` + `TimeInput`) untuk Sarapan, Makan siang, dan Makan malam, serta catatan jujur *"Bekerja selama tab CircaDay terbuka."*
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**208/208 lulus**, 19 file), `npm run build` (**24/24 rute**). Chrome produksi (`http://localhost:3005/hari-ini`, 1440px & 375px): 8 sakelar (`1 dari 8 aktif` → `3 dari 8 aktif`), ketiga slot makan tampil dengan token jamnya, pemicu makan siang 1–2 menit ke depan memunculkan 1 toast + 1 Notification dengan angka energi nyata (`62%`) dan aksi `"Tunda 15 menit"` & `"Lihat jadwal"`, klik `"Tunda 15 menit"` menjadwalkan timer 15 menit + toast konfirmasi, reload menyimpan `breakfastHour`/`lunchHour`/`dinnerHour` & status sakelar, `375px overflow: 0`, `consoleErrors: []`. Bukti: `docs/epics/EPIC/reminders-v2/`.
- **Next step**: Menunggu instruksi commit/push dari pemilik.

### 2026-12-17 (H4) — Tambah aktivitas opsional Tidur siang & Jalan kaki di Kalimat hari ini (Antigravity / Gemini)
- **Dikerjakan**:
  - **Data & fungsi murni**: Memperluas `recoveryEntrySchema` (`src/lib/schemas/dailyLog.ts`) dengan `kind: "session" | "nap" | "walk"` (default `"session"`) dan `minutes` (opsional 1–180). Membuat `src/lib/activityBoost.ts` (`napBoost` identik `applyWhatIf`, `walkBoost` memakai `WALK_BOOST_TIERS` 10→3 / 15–20→4 / ≥30→5, maks 1 nap & 1 walk per hari, validasi jam bangun, berbagi kuota `K.R_harian_max`) + 5 unit test di `src/lib/activityBoost.test.ts`.
  - **Konsistensi anti-curang & riwayat**: Memperbarui `src/lib/recoveryBonus.ts` (+ unit test) agar `nap` & `walk` ikut batas `R_harian_max` namun tidak memicu cooldown 20 menit sesi 30 detik; `dayStore.ts`, `HistoryClient.tsx` (`DayArchiveDetail`), dan `RecoveryClient.tsx` menampilkan jenis & durasi `nap`/`walk` dengan rapi.
  - **UI Kalimat hari ini (`TodaySentencePanel.tsx`, `TodayClient.tsx`)**: Menambah chip 4px `"+ Tidur siang"` dan `"+ Jalan kaki"` (hilang setelah dipakai, target sentuh ≥ 44px) yang menyatu mulus ke kalimat (`AnimatePresence + layout`) dengan token interaktif, popover `SegmentedControl` ber-`layoutId` (`10/20/30/45/60m` & `10/15/20/30m`) + `TimeInput` + tombol `"Hapus"`, catatan *sleep inertia* untuk tidur siang > 30 menit, `WhyButton` menuju `/cara-kerja#tidur-siang`, dan pemakaian ulang penanda `napTime`/`napMinutes` yang sudah ada di `Battery24`.
  - **Dasar ilmiah (`/cara-kerja`)**: Menambah faktor `tidur-siang` (*"Tidur siang & aktivitas ringan"*, Brooks & Lack 2006 *Sleep* terverifikasi + Albulescu dkk. 2022 *PLOS ONE*) di `src/lib/howItWorks.ts`, `WhyButton.tsx`, dan `CaraKerjaStage.tsx`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**203/203 lulus**, 18 file), `npm run build` (**24/24 rute**). Chrome produksi (`http://localhost:3005/hari-ini`, 1440px & 375px): baseline `24%` → `+ Tidur siang` (20m jam 13.00) naik `+8%` (`32%`) & chip hilang → ubah ke `60m` naik maks `+12%` (`36%`) + catatan pusing + tombol `"Kenapa?"` tampil → `"Hapus"` kembali ke `24%` → `+ Jalan kaki` 15m (`+4%`, `28%`) & 30m (`+5%`, `29%`) → reload tetap tersimpan, `375px overflow: 0`, `/cara-kerja#tidur-siang` memuat Brooks & Lack (2006), `consoleErrors: []`. Screenshot: `docs/epics/EPIC/nap-walk/`.
- **Next step**: Menunggu instruksi commit/push dari pemilik.

### 2026-12-17 (H4) — Bonus pemulihan realistis & anti-curang, sensor lebih ketat, & perata-rataan skor lelah (Antigravity / Gemini)
- **Dikerjakan**:
  - **Nilai realistis & konstanta engine**: Mengubah `R_harian_max` dari `40` → `20` di `tools/engine_reference.py`, meregenerasi `src/lib/engine/engine.fixture.json`, menyelaraskan `DEFAULT_CONSTANTS` (`src/lib/engine/engine.ts`), memperbarui `energy_boost` protokol CMS menjadi `5 / 4 / 5 / 6` (< tidur siang 20 menit `+8%`) di `src/lib/cms/fallback.ts` & `supabase/schema.template.sql`, lalu membangun ulang `supabase/schema.sql` via `tools/build_schema.py`. Menghapus hardcode `"40%"`/`"+12%"`/`"+6–10%"`/`"1 sel = 4%"` di `RecoveryClient.tsx`, `TodayClient.tsx`, `LandingFeatures.tsx`, `AdminClient.tsx`, dan menambah normalisasi nilai seed lama di `cmsStore.ts` agar DB pra-migrasi tetap tampil realistis.
  - **Bonus efektif murni (`src/lib/recoveryBonus.ts` + `src/lib/recoveryBonus.test.ts`)**: `computeRecoveryBonus()` menerapkan cek jam bangun (`di_luar_jam_bangun`), jeda antar sesi (`< 20 mnt` → 0 `terlalu_dekat`, `20–59 mnt` → 50%, `≥ 60 mnt` → 100%, protokol sama berturut-turut tambahan ×0,5), mode manual (`×0,5`, reason menyebut `"tanpa verifikasi"`), dan penjepitan sisa kuota harian `R_harian_max − terpakai`.
  - **UI jujur (`RecoveryClient.tsx`, `PrivacyModal.tsx`)**: Kartu protokol menampilkan bonus aktual sekarang (`+5% sekarang` / `0% · sesi terakhir X menit lalu · coba lagi HH.MM` / `0% · di luar jam bangun`), tombol manual modal izin menulis `"Tanpa sensor · bonus setengah"`, dan layar selesai/toast tidak pernah mengklaim `"+X%"` bila bonus 0.
  - **Verifikasi sensor lebih ketat (`src/lib/sensors/recoveryVerify.ts` + `recoveryVerify.test.ts`)**: `mic_exhale` mewajibkan hembusan berkelanjutan ≥ 1,5 detik tanpa putus > 300 ms (tepukan/kata pendek ditolak); langkah kamera mereset progres *hold* ke 0 bila wajah/badan hilang > 2 detik.
  - **Skor lelah & server sync**: `dayStore.setFatigue` merata-ratakan skor bila scan ulang ≤ 30 menit lalu; `recoveryEntrySchema` menambah `verified` (opsional default `true`); `dailyLogSchema` dan `POST /api/logs/daily` menolak total boost harian > `R_harian_max` dengan pesan Indonesia.
  - **Dokumentasi**: Memperbarui `README.md` §4.0/§4.5/§4.11/§5.3 dengan sitasi terverifikasi Albulescu dkk. (2022, *PLOS ONE*), serta mencatat keputusan & P2 peluruhan efek jeda sementara di `docs/DECISIONS.md`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**197/197 lulus**, 17 file — termasuk fixture engine baru, `recoveryBonus.test.ts`, `recoveryVerify.test.ts`, `schemas.test.ts`, `routes.test.ts`), `npm run build` (**24/24 rute**). Chrome CDP produksi (`http://localhost:3005/recovery`): dialog `"Tanpa sensor · bonus setengah"`, mode manual → setengah (`+3%`, `verified: false`), 2 sesi beruntun → sesi kedua `0%` dengan pesan `"Jeda berikutnya setelah HH.MM"`, sesi di luar jam bangun → `0%` dengan pesan `"Bonus hanya berlaku di jam bangun"` tanpa klaim palsu, dan total harian terjepit di `20%` (`consoleErrors: []`). Bukti: `docs/epics/EPIC/recovery-anti-cheat/`.
- **Catatan DB live**: `/api/cms/public` dari Supabase live masih memuat seed lama (`R_harian_max: 40`, boost `12/10/12/10`); normalisasi sementara aktif di `cmsStore.ts`, disarankan menjalankan SQL `UPDATE` pada tabel `cms_recovery_protocols` & `app_config` sebelum submit.
- **Next step**: Menunggu instruksi commit/push dari pemilik.

### 2026-12-17 (H4) — Protokol `rec-4` "Regangkan badan" diverifikasi kamera dengan `PoseLandmarker` & overlay kerangka (Antigravity / Gemini)
- **Dikerjakan**:
  - **Model & wrapper**: Mengunduh `public/mediapipe/pose_landmarker_lite.task` (5,51 MB) dari sumber resmi Google, membuat `src/lib/sensors/poseLandmarker.ts` (lazy load, GPU→CPU fallback, `close()`), dan mengecualikan `.task` di `src/proxy.ts`.
  - **Verifikasi murni & overlay**: Membuat `src/lib/sensors/poseVerify.ts` (`isUpperBodyVisible`, `checkArmsUp`, `checkSideBend`, `createShrugRepState`/`updateShrugRepState` dengan median 1 detik + histeresis + anti-jitter, `getPoseCoachingCue`, dan `drawPoseOverlay` DPR-aware berproyeksi `object-cover` + panduan target putus-putus memakai token CSS tanpa hex) serta menghubungkannya ke `src/lib/sensors/recoveryVerify.ts` dan `src/lib/schemas/cms.ts`.
  - **Protokol & schema**: Memperbarui `rec-4` menjadi `"Regangkan badan"` (`sensor_type: "camera_pose"`, 5 langkah, ID tetap `"rec-4"`) di `src/lib/cms/fallback.ts` dan `supabase/schema.template.sql`, menyusun ulang `supabase/schema.sql` via `tools/build_schema.py`, serta menambah `normalizeRecoveryProtocols()` di `src/lib/stores/cmsStore.ts` agar baris lama di cache/DB tetap ter-upgrade mulus.
  - **UI sesi (`RecoveryClient.tsx`)**: Menambah jalur `camera_pose` lengkap dengan modal privasi khusus bahu & tangan, overlay kerangka tubuh atas (tetap tampil saat "Sembunyikan video"), penghitung repetisi besar `RollingNumber` `"X dari 5"` + 5 sel menyala satu per satu, petunjuk langsung berganti mulus (`AnimatePresence`), mode manual penuh, dan pembersihan semua track kamera saat selesai/batal/tab tersembunyi.
  - **Unit test**: Menambah 6 unit test di `src/lib/sensors/poseVerify.test.ts` (lolos, gagal, tidak terlihat, jitter tidak menambah rep, skema Zod, petunjuk langsung).
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**186/186 lulus**, 15 file), `npm run build` (**24/24 rute**). Chrome CDP produksi (`--use-fake-device-for-media-stream`) di `1440px` & `375px`: `/mediapipe/pose_landmarker_lite.task` HTTP `200`, consent sesuai, video+canvas aktif, langkah 1 tidak maju tanpa gerakan, "Sembunyikan video" mempertahankan canvas, "Hentikan" mematikan semua track (`liveTracksAfterStop: 0`), mode manual jalan, `overflow: 0`, `errs: []`. Screenshot: `docs/epics/EPIC/pose-recovery/`.
- **Catatan uji fisik**: Pengujian nyata dengan webcam fisik duduk (memverifikasi ketepatan tempelan kerangka & 5× angkat bahu langsung) siap diuji pengguna di `http://localhost:3005/recovery`.
- **Next step**: Menunggu uji webcam fisik & arahan commit/push dari pemilik.

### 2026-12-17 (H4) — Mode rilis pra-submit: hapus Mode demo dari UI, `/` selalu landing, & disclaimer minimal FR-43 (Antigravity / Gemini)
- **Dikerjakan**:
  - **Bagian 1 (`AppShell.tsx`)**: Menghapus tombol `"Mode demo"` di header desktop dan item `"Mode demo (data contoh 7 hari)"` di menu akun mobile. State `demoConfirmOpen` & `generateDemoSeed` dipertahankan karena masih dipakai oleh keadaan kosong `/history` ("Pakai data contoh 7 hari") dan tautan `?demo=1` dari landing; jalur onboarding "Lewati" / pita "Data contoh" / "Kosongkan" serta `DEMO_JUDGE` / `demo_admin` di server tidak disentuh.
  - **Bagian 2 (`proxy.ts`, `proxy.test.ts`, `AppShell.tsx`, `LandingTopBar.tsx`, `LandingCtaButton.tsx`, `LandingHero.tsx`)**: Menghapus redirect `cd_seen=1 → /hari-ini`, menghapus penulisan cookie `cd_seen` (`markLandingSeen` / `markLandingSeenCookie`), mengubah tautan `/?tentang=1` menjadi `/`, dan mencatat pencabutan FE9/FRONTEND 7 di `docs/DECISIONS.md`.
  - **Bagian 3 (`LandingHero.tsx`, `src/app/page.tsx`, `WorkModeBar.tsx`, `src/app/cara-kerja/page.tsx`, `src/app/privacy/page.tsx`, `LandingFaq.tsx`, `PrivacyModal.tsx`, `OnboardingQuestions.tsx`)**: Mempertahankan disclaimer FR-43 hanya di footer `AppShell`, footer landing, `PrivacyModal`, `/privacy`, 1 FAQ, dan metadata `layout.tsx`; menghapus pengulangan dari hero landing, metadata `page.tsx`, `WorkModeBar`, dan `/cara-kerja`; mengganti nada ragu (`kasar`, `proksi kasar`, `indikatif`) menjadi kalimat yakin & jujur tanpa menyentuh `src/lib/ai/prompts.ts` maupun `src/lib/ai/validate.ts`.
- **Verifikasi**: `npx vitest run` (**180/180 lulus**, 14 file), `npm run lint` (0), `npm run build` (**24/24 rute**). Chrome produksi (`http://localhost:3005`): buka `/` dua kali (setelah `/hari-ini` + cookie `cd_seen=1`) tetap di landing `/`; header desktop & menu akun mobile 375px bebas `"Mode demo"`; footer AppShell, footer landing, dan modal izin sensor tetap memuat `"Bukan alat medis"`; `consoleErrors: []`.
- **Next step**: Menunggu instruksi commit/push dari pemilik.

### 2026-12-17 (H4) — Scrollytelling "Satu hari, satu scroll" menggantikan `WhatIfComparison` di landing (Antigravity / Gemini)
- **Dikerjakan**:
  - `src/components/landing/OneDayScroll.tsx` + `src/app/page.tsx`: Mengganti `section#perubahan` (`WhatIfComparison.tsx` dihapus) dengan scrollytelling **"Satu hari, satu scroll"** setinggi `400svh` (`useScroll` + `useMotionValueEvent` dari `motion/react`, `simulate(DEFAULT_SCENARIOS[1].payload)` sekali via `useMemo`), 5 langkah cerita (`06.00 Bangun` → `09.00 Kopi pagi` → `14.00 Habis makan siang` → `22.00 HP sampai larut` crimson + Betra `Kaget` → `23.00 Tidur` + energi final `20%` + CTA `LandingCtaButton` "Coba harimu sendiri"), indikator 5 langkah meluncur (`layoutId`), serta mode statis tanpa sticky/scrub untuk `prefers-reduced-motion`.
  - `src/components/battery/Battery24.tsx` + `src/components/battery/BatteryTimeline.tsx`: Menambahkan dukungan opsional `revealUntilIndex`, `readOnly`, dan `hideMarkers` agar sel setelah jam aktif meredup mulus dan kurung "zona merah" menyala saat mencapai `22.00`; memperlebar pemisahan label `Sekarang` / `Tidur` saat bersebelahan dan memindahkan `ref={trackRef}` ke wadah skala jam agar label 375px otomatis padat rapi.
  - `src/components/components.test.tsx`: Menambah 2 unit test untuk pemetaan progres scroll & mode statis `prefers-reduced-motion`.
  - `docs/DECISIONS.md`: Menambah entri "Scrollytelling menggantikan perbandingan Gimana kalau di landing" (termasuk catatan ukuran Betra 72px terhadap DESIGN 8.4).
- **Verifikasi**: `npx vitest run` (**181/181 lulus**, 14 file), `npm run lint` (0 error/warning), `npm run build` (**24/24 rute**). Chrome CDP produksi (`http://localhost:3005/?tentang=1`):
  - Desktop `1440px`: lintasan `3600px`, scroll maju-mundur 5 langkah (`bangun → kopi → siang → layar → tidur → siang → bangun`), `zona merah` menyala di `22.00`, CTA tampil di `23.00`, `overflow: 0`, `errs: 0`.
  - Mobile `375px`: tinggi Stage `331–361px` (`40,8%–44,5%` viewport, ≤ 60vh), teks di atas panel, `overflow: 0`, `errs: 0`.
  - `prefers-reduced-motion: reduce`: tanpa sticky track (`hasStickyTrack: false`), daftar statis 5 langkah (`listItems: 5`, tinggi `805px`), CTA aktif, `errs: 0`.
  - Screenshot bukti: `docs/epics/EPIC/one-day-scroll/`.
- **Next step**: Menunggu review pemilik sebelum commit/push.

### 2026-12-17 (H4) — Tema malam jadi bawaan & poles kontras/detail tema Siang (Antigravity / Gemini)
- **Dikerjakan**:
  - **Bagian 2 (`feat(fe): tema malam jadi bawaan`, `17ba817`)**:
    - `src/app/layout.tsx`: Server langsung merender `data-theme="dark"` di `<html>` (dengan `suppressHydrationWarning`) dan `viewport.themeColor = "#141A1C"` sehingga muat pertama/penyamaran langsung gelap tanpa kedipan terang→gelap dan tanpa `dangerouslySetInnerHTML`/skrip inline.
    - `public/theme-init.js`: Bawaan berubah ke `"dark"`; pilihan tersimpan (`light`/`dark`/`auto`) tetap dihormati sebelum paint pertama dan memperbarui `<meta name="theme-color">`.
    - `src/lib/stores/profileStore.ts`, `src/components/ui/ThemeToggleButton.tsx`, `src/components/settings/SettingsClient.tsx`: `INITIAL_PROFILE.theme` & `resetProfile()` menjadi `"dark"`; tombol tema header (`useSyncExternalStore` default `"dark"`) dan kontrol tema di `/settings` tampil sinkron sejak muat pertama tanpa hydration mismatch.
    - `src/app/icon.svg` (`prefers-color-scheme: dark`) & `src/app/opengraph-image.tsx` (palet panggung gelap + sel crimson) disesuaikan agar tetap terbaca di tema gelap.
    - Catatan keputusan & spesifikasi diperbarui di `docs/DECISIONS.md` dan `FRONTEND.md` §14.
  - **Bagian 3 (`fix(fe): poles kontras & detail tema siang`)**:
    - `src/app/globals.css`: Menambah token semantik `--positive-text` di kedua tema (`#226B4D` Siang = **6.41:1** di `surface` / **5.51:1** di `band`, `#5CCB98` Malam = **7.95:1**), mempertegas `--border` Siang (`#DDE5E1` → `#C9D7D1`) dan `--ink-2` Siang (`#546962` → `#4A5F58`, **5.84:1** di `band`), menyetel `placeholder` ke keluarga `--ink-2`, menambah `--shadow-control` bertinta ink, menaikkan `--scrim` Siang ke `rgba(31,46,41,0.48)`, serta menambah `.stage-frame-wrap` berbayangan tinta halus hanya di tema Siang agar peralihan panggung gelap ke latar terang tidak kasar.
    - `src/components/ui/Stage.tsx`, `src/components/today/ActNowCard.tsx`, `src/components/today/CaffeineSection.tsx`, `src/components/ui/SegmentedControl.tsx`, `src/components/settings/SettingsClient.tsx`, `src/components/today/ReminderRow.tsx`, `src/components/admin/AdminClient.tsx`: Memakai `text-positive-text` di `ActNowCard`, memberi chip token lembut pada `"Melebihi"`, memperjelas jalur & thumb `Switch.Root` (`bg-band border-ink-2/35` & `bg-on-ink`), dan menambah `shadow-control` pada pil aktif `SegmentedControl`.
  - **Ditunda**: Tidak ada perubahan besar yang dipaksakan sebelum freeze; warna sel baterai terang (`--cell-*`) tetap sesuai palet `DESIGN.md` v2 karena teks tidak lagi diletakkan langsung dengan `text-cell-segar` di permukaan terang.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**179/179 lulus**, 14 file), `npm run build` (**24/24 rute**, 0 warning). Chrome CDP produksi: SSR `data-theme="dark"` & `theme-color="#141A1C"` (0 skrip inline); penyamaran `/` & `/settings` langsung gelap (`#141A1C`, tombol Sun & "Malam" aktif, 0 error); pilih Siang → reload tetap Siang (`#F3F7F5`, 0 error hidrasi); 32/32 tampilan (8 halaman × Siang/Malam × 1440/375px) `totalErrs: 0`, `totalOvf: 0`, `themeMismatch: 0`. Screenshot: `docs/epics/EPIC/theme-polish/`.
- **Next step**: Siap code freeze 18 Des 12.00 WIB.

### 2026-12-17 (H4) — Rapatkan label zona ke angka di panggung `/hari-ini` (Antigravity / Gemini)
- **Dikerjakan**:
  - `src/components/today/TodayClient.tsx`: Memastikan baris angka "Saat tidur nanti" memakai `gap-1.5 sm:gap-2` dan "Energimu sekarang" memakai `gap-1` pada kedua varian panggung (biasa & "Coba ubah kebiasaan"), serta menambahkan margin kanan negatif khusus panggung pada unit `%` (`[&>span:last-child]:-mr-[0.68em]` untuk angka panggung utama dan `[&>span:last-child]:-mr-[0.18em]` untuk angka sekarang) tanpa mengubah `RollingNumber.tsx` di halaman lain.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**179/179 lulus**), `npm run build` (**24/24 rute**). Screenshot sebelum/sesudah di `docs/epics/EPIC/stage-gap/` untuk `1440px` & `375px` (normal, mode "Coba ubah kebiasaan", dan tema malam): label zona tetap sejajar baseline (`sameLine: true`, `wrapped: false`), rapat tanpa tabrakan dengan `%`.
- **Next step**: Siap code freeze 18 Des 12.00 WIB.

### 2026-12-17 (H4) — Audit poles (§5.1), slop (§3), dan mikrointeraksi (§2.2) lintas 8 halaman sebelum code freeze (Antigravity / Gemini)
- **Dikerjakan**:
  - **Audit menyeluruh 8 halaman** (`/`, `/hari-ini`, `/recovery`, `/history`, `/settings`, `/cara-kerja`, `/auth`, `404`) lewat analisis kode statis & Chrome CDP produksi (`1440px`, `360px`, dan `prefers-reduced-motion: reduce`).
  - **Perbaikan kecil & aman**:
    1. `src/app/globals.css`: Mengganti `--shadow-float` tema malam dari hitam murni `rgba(0, 0, 0, ...)` ke bayangan tinta hijau gelap `rgba(10, 17, 14, ...)` (§5.1 #16).
    2. `src/components/today/TodayClient.tsx`: Menambahkan cabang skeleton 24 sel redup (`!hydratedDays`) di dalam panggung `#panggung-energi` agar `/hari-ini` tidak pernah kosong atau berkedip nilai default selama hidrasi (§2.2 #3).
    3. `src/components/today/TaskListPanel.tsx`: Membungkus pergantian keadaan kosong daftar tugas ↔ daftar tugas dalam `<AnimatePresence mode="wait" initial={false}>` agar penambahan tugas pertama berganti mulus (§2.2 #11).
    4. `src/components/how/CaraKerjaStage.tsx` + `src/components/sensors/NoiseCheckDialog.tsx` + `src/components/sensors/FatigueScanDialog.tsx`: Menggunakan `<RollingNumber>` pada angka energi saat tidur di `/cara-kerja` dan hitung mundur sensor 5d/10d; merapikan radius wadah dialog/debug (`rounded-[16px]`/`rounded-[12px]` → `rounded-[4px]`, DESIGN 4.2).
    5. `src/app/cara-kerja/page.tsx`: Memperbaiki judul ganda `"Cara kerja — CircaDay — CircaDay"` menjadi `title: "Cara kerja"`.
    6. `src/components/landing/LandingTrust.tsx` + `src/components/landing/WhatIfComparison.tsx` + `src/components/landing/SensorFlowStage.tsx`: Menghapus panah dekoratif (`→` / `<ArrowRight>`) dari tautan `"Lihat cara kerjanya"` & tombol `"Coba sendiri di simulator"` (§3 #15), serta menambahkan `.hanging-quote` pada kutipan blok di peraga sensor (§5.1 #17).
  - **Daftar ditunda (tidak dikerjakan sebelum freeze)**:
    - §2.2 #5 (scroll linked timeline / parallax) — berstatus P2.
    - §2.2 #6 bagian geser tugas (usap tugas untuk selesai/hapus di mobile) — berstatus P2 (segmen mobile `Kondisimu | Lakukan ini` sudah aktif).
    - §2.2 #7 (confetti / partikel ringan) — berstatus P2.
    - §2.2 #10 (pull-to-refresh) — tidak dipakai.
    - Judul `<title>` khusus halaman `404` (`not-found.tsx` App Router mewarisi judul segmen induk; butuh refactor routing).
    - Halaman uji internal `src/app/dev/baterai` (`BatteryDevShowcase.tsx`) yang masih memakai nomor `01–05` — sudah diblokir `404` di produksi dan tanpa tautan publik; dihapus pasca-freeze.
- **File utama**: `src/app/globals.css`, `src/app/cara-kerja/page.tsx`, `src/components/today/TodayClient.tsx`, `src/components/today/TaskListPanel.tsx`, `src/components/how/CaraKerjaStage.tsx`, `src/components/landing/LandingTrust.tsx`, `src/components/landing/WhatIfComparison.tsx`, `src/components/landing/SensorFlowStage.tsx`, `src/components/sensors/NoiseCheckDialog.tsx`, `src/components/sensors/FatigueScanDialog.tsx`, `src/components/sensors/DebugPanel.tsx`, `docs/epics/EPIC/audit-freeze/*`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**179/179 lulus**, 14 file), `npm run build` (**24/24 rute**, 0 warning). Chrome CDP produksi: `scrollWidth === innerWidth` (**360/360** di seluruh 8 halaman), `prefers-reduced-motion: reduce` (**0 animasi aktif** di seluruh 8 halaman), animasi Radix Popover (`cd-pop-in`) terverifikasi aktif, `darkShadow` bebas hitam murni (`#0a110e`), `consoleErrors: []` di semua halaman.
- **Next step**: Siap code freeze 18 Des 12.00 WIB & uji demo juri final.

### 2026-12-17 (H4) — Zona Lakukan ini ringkas: lipat jadwal & saran, 1 baris Lakukan sekarang, hapus duplikat (Antigravity / Gemini)
- **Dikerjakan**:
  - **Hapus duplikat (`TodayClient.tsx`)**: Menghapus blok "Isi ulang energi 30 detik" terpisah di zona Lakukan ini; langkah "Sesi pemulihan 30 detik" tetap di `Lakukan sekarang` dengan angka bonus harian ringkas (`0/40%`) di kanan (`sm+`).
  - **Lakukan sekarang (`ActNowCard.tsx`, `TodayClient.tsx`)**: Dirampingkan jadi 1 baris per langkah (`min-h 48px`), judul 16px `truncate` di kiri, efek pendek di kanan (`+4 poin`, `+6–10%`, 14px tabular, warna `text-cell-segar` bila positif), menghapus subjudul abu-abu & garis ganda bawah; baris pertama tetap berlatar `band` tipis.
  - **Jadwal hari ini (`TaskListPanel.tsx`)**: Bawaan menampilkan 3 tugas berikutnya yang belum selesai diurutkan dari jam terdekat (`currentClock`), 1 baris `truncate`; sisa tugas & tugas selesai dilipat di balik tombol teks `Lihat semua (N)` / `Tutup` (`AnimatePresence` + `height: auto` + `EASE_OUT`, mati saat reduced motion). Input `Tambah tugas` & tombol `Atur jadwal otomatis` tetap terlihat sebaris.
  - **Saran untukmu (`InsightPanel.tsx`)**: Bawaan menampilkan judul saran 16px + tombol teks `Selengkapnya` (label sumber tetap); saat dibuka meluncur halus menampilkan paragraf, tombol aksi, dan `Perbarui saran`.
  - **Unit test & docs**: Menambah 3 unit test komponen di `src/components/components.test.tsx`; memperbarui `FRONTEND.md` 8.1; screenshot sebelum/sesudah & laporan tinggi disimpan di `docs/epics/EPIC/lakukan-ringkas/`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**179/179 lulus**, 14 file), `npm run build` (**24/24 rute**). Pengukuran tinggi `#kondisimu` vs `#lakukan-ini`:
  - `1440px`: `747px` vs `1314px → 764px` (selisih **+2,3%**, target ≤ 800px & ≤ 15% lolos).
  - `792px`: `747px` vs `1594px → 782px` (selisih **+4,7%**, target ≤ 800px & ≤ 15% lolos).
  - `375px`: `925px` vs `1586px → 826px` (`overflow: 0`).
  - Lipatan "Selengkapnya" (`764 → 884 → 764px`) & "Lihat semua (6)" (`764 → 897 → 764px`) mulus, Tur Betra langkah "Langkah paling berdampak" (`#lakukan-ini`) tersorot presisi (`aligned: true`), `consoleErrors: []`.
- **Next step**: Siap menuju code freeze 18 Des 12.00 WIB.

### 2026-12-17 (H4) — Pra-code-freeze: sembunyikan `/dev/baterai`, jepit label `Sekarang`/`Tidur`, & migrasi `middleware.ts` → `proxy.ts` (Antigravity / Gemini)
- **Dikerjakan**:
  - **Perbaikan 1 (`/dev/baterai`)**: Menambahkan `if (process.env.NODE_ENV === "production") notFound();` di `src/app/dev/baterai/page.tsx` (tetap aktif di `npm run dev`); grep `src/**` memastikan 0 tautan publik ke `/dev/baterai`.
  - **Perbaikan 2 (`Battery24.tsx`)**: Memisahkan elemen teks penunjuk `Sekarang` / `Tidur` dari garis penunjuknya dan menjepit posisinya secara kontinu (`markerLabelShiftPct`) agar teks tetap di dalam lebar baterai `[0%, 100%]` pada 375px & 1440px (jam pagi `07.00`/`07.42` maupun tidur akhir `00.00`–`02.00`) dengan transisi mulus tanpa lompatan, plus 1 unit test baru di `src/components/components.test.tsx`.
  - **Perbaikan 3 (`middleware.ts` → `proxy.ts`)**: Mengganti `src/middleware.ts` → `src/proxy.ts` (`export async function proxy`, `config.matcher` & perilaku RBAC `/admin` + `cd_seen` identik) dan `src/middleware.test.ts` → `src/proxy.test.ts`, serta memperbarui rujukan di `AGENTS.md`, `BACKEND.md`, `FRONTEND.md`, dan `src/lib/supabase/server.ts`.
- **File utama**: `src/app/dev/baterai/page.tsx`, `src/components/battery/Battery24.tsx`, `src/components/components.test.tsx`, `src/proxy.ts`, `src/proxy.test.ts`, `src/lib/supabase/server.ts`, `AGENTS.md`, `BACKEND.md`, `FRONTEND.md`, `docs/DECISIONS.md`, `docs/PROGRESS.md`, `docs/epics/EPIC/pre-freeze/*`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npm run lint` (0), `npx vitest run` (**176/176 lulus**, 14 file), `npm run build` (**24/24 rute**, **0 peringatan `middleware-to-proxy`**). Uji produksi `npm run start`: `/dev/baterai` = **404**, `/admin` tanpa login = **307 → `/auth`**, `/?tentang=1` = **200**; Chrome CDP 375px (`07.42` & `07.00`) & 1440px (`07.00`): `nowInsideBattery: true`, `bedInsideBattery: true`, `overflow: 0`, `consoleErrors: []`. Screenshot: `docs/epics/EPIC/pre-freeze/375-sekarang-pagi.png`.
- **Next step**: Siap menuju code freeze 18 Des 12.00 WIB & uji demo juri final.

### 2026-12-15 (H3) — Tur Betra (Claude Code / Sonnet 5.5)
- **Dikerjakan:** `components/tour/BetraTour.tsx` (sorotan meluncur, Betra berekspresi per langkah, Esc/panah/Tab terjebak), `stores/tourStore.ts`, `tourStore.test.ts`; dipasang di `TodayClient.tsx` (auto sekali) + "Ulangi tur" di `/settings`.
- **Verifikasi:** tsc 0, lint 0, vitest 174/174; browser 1440 & 375. Build belum dijalankan ulang.
- **Next step:** cek langkah 3–6 di mobile; pertimbangkan Betra di halaman register.

### 2026-12-15 (H3) — Zona Kondisimu & Lakukan ini lebih lega (Claude Code / Sonnet 5.5)
- **Masalah (uji pengguna Salman):** zona terasa ramai, "full tulisan", ukuran huruf kolom kiri lebih besar dari kanan.
- **Dikerjakan (tampilan saja, rumus tidak disentuh):**
  - Skala huruf: judul zona 20px, judul bagian/baris 16px, meta 14–15px; kalimat hari ini turun ke 16px. Kalimat penjelas di bawah judul zona dihapus.
  - Kalimat hari ini: tiga ikon "?" di tengah kalimat diganti satu "?" di judul, tombol "Ubah semua"/"+ Catatan" digabung jadi "Ubah" + satu baris "+ Tambah catatan" (cuplikan bila terisi).
  - Dilipat dengan transisi tinggi: **Kopi hari ini** (ringkasan "2 minuman · 300 mg · batas 19.00" + penanda "Melebihi"), **Pengingat** ("1 dari 3 aktif").
  - Lakukan ini: label "Batas kopi hari ini" dihapus dari kepala, langkah pertama berlatar tipis, judul Saran jadi 16px dan isinya maks 3 baris. Subjudul Mode kerja dipendekkan.
- **Verifikasi:** `tsc` 0, lint 0, vitest 172/172, mobile 375 tanpa overflow. Ukuran huruf berbeda di kedua zona turun dari 6 ke 4 (14/15/16/20). Build belum dijalankan ulang.
- **Next step:** cek visual 1440 oleh pemilik; bila masih ramai, lipat "Jadwal hari ini".

### 2026-12-15 — Perbaikan label energi sekarang vs saat tidur (`/hari-ini`, `Battery24`, `CompactInstrumentBar`, `/cara-kerja`)
- **Masalah (uji pengguna)**: Pengguna mengira baterai error saat melihat `4% Kehabisan` di panggung sementara separuh sel baterai masih hijau, karena `4%` adalah energi saat tidur (`energyAtBed`), bukan energi sekarang (`nowPct`).
- **Dikerjakan (rumus energi tidak disentuh)**:
  - `src/lib/format.ts` + `src/lib/frontend.test.ts`: tambah fungsi murni `describeRedZoneOnset()` untuk menentukan jam pertama masuk zona `Kehabisan` (`Kritis`), rentang sel kontigu `bracketSpan`, dan satu kalimat penyebab dari `topRowDrains()` + peluruhan kafein (atau `"Energimu aman sampai tidur."` bila aman); ditambah 3 unit test.
  - `src/components/today/TodayClient.tsx`: dua angka sejajar berlabel di panggung (`Saat tidur nanti · HH.MM` dengan `text-on-stage` + `Energimu sekarang` `28–32px` berwarna zona sekarang), kalimat `describeRedZoneOnset().sentence`, `document.title` = `{nowPct}% sekarang · Hari ini — CircaDay`, keterangan `saat tidur` pada dropdown Contoh hari, dan ringkas subjudul `Scan wajah` (`10 detik · lelah X`) / `Cek bising` (`5 detik · ...`) untuk mobile sempit.
  - `src/components/battery/Battery24.tsx`: penanda atas `Sekarang` & `Tidur` pada varian penuh (`stage-full` / `full`) serta kurung bawah tipis `zona merah` yang meluncur mulus (`LayoutGroup` + `layout` FLIP + `SPRING_SNAP`, `DESIGN.md` 9.5).
  - `src/components/today/CompactInstrumentBar.tsx`: tampil dua nilai berlabel `Sekarang XX% · Saat tidur X% · Zona` (mobile `<390px` ringkas ke `Tidur X%`, selalu tampil) + `aria-label` berwaktu.
  - Audit & disambiguasi `% saat tidur`: `CaraKerjaStage.tsx`, `RecoveryClient.tsx`, `WhatIfComparison.tsx`, `LandingHero.tsx`, `EnergyBalance.tsx`; tambah 3 komponen test di `src/components/components.test.tsx`.
  - Perbarui spesifikasi `FRONTEND.md` bagian 8.1 (*Headline* & *Instrumen ringkas*).
- **Verifikasi**: `tsc --noEmit` 0, `eslint` 0, `vitest run` **13 file / 170 test lulus**, `next build` 24/24 rute; verifikasi headless Edge konteks penyamaran (`1440×900` & `375×812`, `0` overflow, `0` console error, screenshot panggung, kurung zona merah, `CompactInstrumentBar`, dan zona `Kondisimu`).
- **Next step**: Lanjutkan poles lintas halaman (E8) / demo juri sesuai jadwal code freeze.

### 2026-12-15 (H3) — PAKET D: FR-49 Mode kerja selesai (verifikasi penuh, kamera uji CDP, polish mobile 375px, & docs)
- **Dikerjakan**:
  - Melanjutkan WIP `23e0a99` tanpa menulis ulang `WorkModeBar.tsx`, mempertahankan pita menempel di bawah layar (`fixed bottom-0`) + `--workmode-offset` pada `ToastHost`.
  - Memperbaiki keterbacaan status pita bawah di mobile `< sm` (`Cek 13.22 · 25 menit` tanpa terpotong `13....`) serta menaikkan tombol ikon Jeda/Hentikan ke `44×44px` (`w-11 h-11`).
  - Menambah unit test komponen `WorkModeTrigger & WorkModeBar` di `src/components/components.test.tsx` (modal privasi → atur sesi → pita bawah → jeda/lanjut → hentikan).
  - Menguji siklus cek kamera 10 detik + MediaPipe + pratinjau `160×120` + `track.stop()` di Chrome CDP (`--use-fake-device-for-media-stream`): `getUserMediaCalls: 1`, `<video>` aktif `640×480`, setelah 10 detik pratinjau tutup otomatis dan `liveTracks: 0 / endedTracks: 1`.
  - Menyimpan 7 screenshot bukti `1440` & `375` (siang/malam, sheet atur, pratinjau kamera) di `docs/epics/EPIC/fr49/` + `docs/epics/EPIC/fr49-review.md`; mencatat pita di bawah layar di `FRONTEND.md` 8.1 dan `docs/DECISIONS.md`.
- **Verifikasi**: `npx tsc --noEmit` (0), `npx vitest run` (**165/165 lulus**, 13 file), `npm run lint` penuh (0), `npm run build` (**24/24 rute**), `HEX=0`, `DHTML=0`, `SECRET_LEAKS=0`, CDP `overflow: 0`, `toastAboveBar: true`, `consoleErrors: []`.
- **Masalah / Sisa**: Uji manual dengan webcam fisik (wajah menunduk > 20° memicu notifikasi jeda) belum dilakukan dari lingkungan headless; perlu 1 kali tes cepat langsung di laptop.
- **Next step**: Uji webcam fisik FR-49 & lanjut E8 (poles lintas halaman + demo juri).

### 2026-12-15 (H3) � PAKET C: FR-48 energi sekarang (live) + FR-36 pengingat
- **Dikerjakan**:
  - `src/lib/liveEnergy.ts`: `energyAtClock()` (interpolasi linear kurva 25 titik, melingkar 24 jam), `zoneAtEnergy()`, `reminderDelayMs()` (delay melingkar ke pemicu berikutnya). **Rumus engine tidak diubah.**
  - `src/lib/hooks/useLiveEnergy.ts` (FR-48): persen "sekarang" dihitung per menit; timer berhenti saat `visibilitychange` hidden dan disinkron ulang saat tab kembali.
  - `TodayClient.tsx`: baris panggung **"Energimu sekarang 46% � Cukup / Sekarang 11.55"** (`RollingNumber`), `document.title` = `46% � Hari ini � CircaDay`, dan `ReminderRow` di zona Lakukan ini.
  - `ReminderRow.tsx` + `reminderStore.ts` (FR-36): 3 sakelar (`Batas kopi (jam mesin)`, `30 menit sebelum Kehabisan`, `Waktunya lepas layar`), **sheet penjelasan dulu** ? `Notification.requestPermission()`, jadwal `setTimeout` lokal dihitung ulang tiap hasil mesin berubah; izin ditolak/API tidak ada ? tanpa error (baris disembunyikan bila API absen).
  - `SettingsClient.tsx`: panel Pengingat kini 3 sakelar dengan **store yang sama**; catatan "atur cepat juga di zona Lakukan ini".
  - `src/lib/liveEnergy.test.ts`: **10 unit test** (interpolasi tepat di titik, di tengah, melintasi tengah malam, zona; jadwal kopi/screen-off/critical, melingkar besok, null tanpa kopi, null tanpa Kehabisan).
- **Verifikasi**: `tsc` 0, `vitest` **151/151**, `lint` 0, `build` 23/23; CDP (`title: "46% � Hari ini � CircaDay"`, 3 sakelar + sheet izin muncul, `consoleErrors: []`, overflow 0 di 1440/375). Bukti: `docs/epics/EPIC/fr48*`.
- **Next step**: PAKET D (FR-49 Mode kerja).

### 2026-12-15 (H3) � PAKET B: FR-47 Dasar ilmiah terlihat (`/cara-kerja` + landing + tombol "Kenapa?")

- **Dikerjakan**:

  - Rute publik baru `src/app/cara-kerja/page.tsx` (FRONTEND 8.11): panggung `CaraKerjaStage` dengan 6 sakelar faktor yang **menolkan masukan** (`sleepHours=target`, `caffeine:[]`, `screenHours:0`, `noise/fatigue:null`, konstanta `P_sirk/P_larut=0`) � rumus `simulate()` **tidak diubah**; rumus bahasa biasa satu baris per faktor dengan anchor `#kurang-tidur` dst.; bagian "Yang belum kami klaim"; daftar pustaka 11 entri teks biasa (README 4.0). Tanpa tokoh & vektor.

  - Data sumber baru `src/lib/howItWorks.ts` (faktor, popover, pustaka; sitasi dicek ulang tim).

  - Bagian landing "Kenapa bisa dipercaya" (`LandingTrust.tsx`, 7/5 tanpa kartu): 6 baris faktor+sumber bergaris rambut, kalimat jujur "bobot masih perkiraan", **kurva dua proses SVG terus bergerak pelan** (titik sekarang berjalan; berhenti offscreen/tab tersembunyi/reduced), tautan "Lihat cara kerjanya".

  - Tombol "Kenapa?" (`WhyButton.tsx`, HelpCircle 16px, popover 2 kalimat+sumber+"Selengkapnya" radius 4px): di kalimat hari ini (bangun?kurang-tidur, layar?layar, ritme?ritme) & "Lihat detail" (kolom Kafein + penguras terbesar per jam).

  - Tautan "Cara kerja" di footer AppShell (semua halaman aplikasi).

- **Verifikasi**: `tsc` 0, `vitest` **141/141**, `lint` 0, `build` 23/23 (rute baru `/cara-kerja`); CDP 1440 & 375 (6 sakelar, `sumber: true` saat Kafein dimatikan, `pustaka: 11`, `tokoh: 0`, `vectors: 0`, `minFont: 14`, overflow 0, `footer: true`). Bukti: `docs/epics/EPIC/fr47*`.

- **Next step**: PAKET C (FR-48 energi live + FR-36 pengingat).

### 2026-12-15 (H3) — Spesifikasi Modul 9 ditulis (Claude Code / Opus 5.5)

- **Dikerjakan (dokumen saja, tanpa kode):** README 4.0 Dasar ilmiah (tabel faktor → sumber), 5.5 Cek berkala Mode kerja,

  Modul 9 (FR-46 Onboarding 30 detik, FR-47 Dasar ilmiah, FR-48 Energi sekarang, FR-49 Mode kerja), FR-36 naik ke P1,

  kriteria lulus baru di bagian 7. FRONTEND 8.0 (bagian "Kenapa bisa dipercaya"), 8.1 (onboarding, live, pengingat, Mode

  kerja), 8.6 (pengingat P1), 8.11 `/cara-kerja` baru. DECISIONS dicatat.

- **Masalah:** sitasi ditulis dari ingatan; tim wajib mengecek judul/tahun/jurnal sebelum pengumpulan.

- **Next step:** agen kode mengerjakan A (FR-46) → B (FR-47) → C (FR-48 + FR-36) → D (FR-49, opsional, batas 17 Des 12.00).

### 2026-12-15 (H3) — LANGKAH E: Epic `/admin` (rail tegas 4px, angka bergulir, sub-tab layoutId, tanpa nomor indeks) — G0–G4 (2 putaran)

- **Dikerjakan** (semua di `AdminClient.tsx`, logika PRD tidak tersentuh):

  - Menghapus seluruh nomor indeks `01`–`04a` di rail desktop, judul tab, dan ringkasan; label kepala "demo_admin · hanya lihat" diganti "Akun juri · hanya lihat".

  - Menyelaraskan radius ke **4px** menyeluruh: pita Mode Juri (`12px`), rail & tombol aktif (`16px`/`10px`), kotak ringkasan & pratinjau konstanta (`12px`/`14px`), semua input/select/sub-tab (`10px`), skeleton (`6px`).

  - Ringkasan Log AI (SUCCESS / FALLBACK_LOCAL / rata-rata latensi 22px) dibungkus **`RollingNumber`** dengan satuan `ms` 45%.

  - Sub-tab CMS mendapat indikator meluncur **`layoutId="admin-cms-sub-active"`** + `SPRING_SNAP` (outline 2px, tidak mengubah perilaku tab/filter).

  - Seluruh fungsi PRD dipertahankan: CMS 4 resource + toggle **non-optimistis** (FR-37), Konstanta + pratinjau `MiniBattery` live (FR-38), Log AI berfilter & paginasi (FR-39), Pengguna (FR-40), pita Mode Juri, `<select>` `appearance-none` + `ChevronDown` `right-3.5`, tabel scroll sendiri + kolom pertama sticky.

- **Verifikasi**: `npx tsc --noEmit` (0 error), `npx vitest run` (**141/141 lulus**), `npm run lint` (0 error/warning), `npm run build` (23/23 rute), Chrome CDP dengan login juri live (`h1: "Panel admin"`, `SUCCESS 6 · FALLBACK_LOCAL 19 · 1.637 ms`, `selects: ["none","none"]`, `indexes: []`, `vectors: 0`, `minFont: 14`, `HEX=0`, overflow `0` di 1440/375, `consoleErrors: []`). Brief, review, & media (5 screenshot) di `docs/epics/EPIC/langkah-e*`.

- **Next step**: Epic poles lintas halaman (E8) / demo juri — menunggu arahan pemilik.

### 2026-12-15 (H3) — LANGKAH D: Epic `/settings`, `/auth`, `/privacy`, `404` (bentuk tegas 4px, vektor ruang sepi, live preview) — G0–G4 (2 putaran)

- **Dikerjakan**:

  - **`/settings`** (`SettingsClient.tsx`): komposisi baru **8+4** — seluruh form di kiri, pratinjau panggung `Stage` **sticky kanan** dengan sel `transition-colors` 200ms + angka `RollingNumber` (energi saat tidur & kesiapan tidur) yang menghitung ulang `simulate()` asli saat kronotipe/sensitivitas/target tidur berubah (terverifikasi CDP: 20% → 22% saat token diubah); popover & tombol tema ke `4px`; nomor indeks `01–04` dihapus; toast mikro penggantian token dihapus; catatan profil berubah memakai `AnimatePresence`.

  - **`/auth`** (`AuthClient.tsx`): nomor indeks `01–03` dihapus; `<AccentVector variant="sel-terurai" />` di ruang sepi kanan atas lanskap; semua input & ikon mata `4px`; error validasi dibungkus `AnimatePresence` (height auto) tepat di bawah kolom input; tab `Masuk | Daftar` tetap meluncur (`layoutId` + `SPRING_SNAP`); tombol "Masuk sebagai juri" (FR-04) utuh.

  - **`/privacy`** (`page.tsx`): `max-w-[1200px]` dengan `SensorFlowStage` dipakai ulang dari landing (satu versi, terus bergerak, jeda offscreen/reduced); vektor `jejak-bit` di ruang sepi samping judul; tabel data dibungkus wadah `4px`; eyebrow "Transparansi data" dihapus.

  - **`404`** (`not-found.tsx`): tokoh `Malu` dinaikkan ke **112px** (DESIGN 8.3) + `AccentVector sel-terurai` + tombol sekunder "Ke halaman awal".

  - **`AccountPanel.tsx`**: radius sisa `10px`/`8px` → `4px`, checkbox `3px`; seluruh fungsi 8.6.1 (edit nama optimistis, ubah sandi, `demo_admin` 0 input, sinkron, keluar) tak tersentuh logikanya.

- **Verifikasi**: `npx tsc --noEmit` (0 error), `npx vitest run` (**141/141 lulus**), `npm run lint` (0 error/warning), `npm run build` (23/23 rute), audit statis (`HEX=0`, `DHTML=0`), Chrome CDP Putaran 2 (8 kombinasi halaman×viewport×tema: `consoleErrors: []`, `minFont: 14`, overflow `0` di 1440/375, vektor `sel-terurai`/`jejak-bit` sesuai peta 4.9, tokoh `0` kecuali 404 `1`, interaksi live pratinjau 20%→22%). Brief, review, & media (~0,7 MB, 9 screenshot) di `docs/epics/EPIC/langkah-d*`.

- **Next step**: BERHENTI untuk review pemilik atas LANGKAH D sebelum lanjut ke LANGKAH E (`/admin`).

### 2026-12-14 (H2) — Merge `origin/mediapipe` (`6adfd88`) ke `fe/auto-malam`: aset MediaPipe lokal, kalibrasi kamera, guard non-medis AI, & rencana kafein harian

- **Dikerjakan**: Menggabungkan commit rekan tim `origin/mediapipe` (`6adfd88`) ke `fe/auto-malam` tanpa kehilangan hasil LANGKAH A/B/C:

  - Aset MediaPipe lokal (`public/mediapipe/face_landmarker.task` + 4 WASM) & `tools/setup-mediapipe.mjs`, loader GPU→CPU `faceLandmarker.ts`, kalibrasi `fatigue.ts` & lirik horizontal `recoveryVerify.ts`, serta CSP WASM di `next.config.ts`.

  - Integrasi `createFaceLandmarker`, `waitForVideoElement`, fase `"loading"`, overlay `<canvas>` landmark FR-12, dan `setDebug` ke `FatigueScanDialog.tsx` & `RecoveryClient.tsx` (tetap mempertahankan UI LANGKAH B: `orbit`, tokoh terisi pelan, Napas kotak sinkron, `Lega` + `RollingNumber`, `AmbientPlayer`).

  - Integrasi `recommendCaffeinePlan` (`src/lib/caffeinePlan.ts`) ke `TodayClient.tsx` → `CaffeineSection.tsx` (tampil saat hari sudah terisi agar kunjungan pertama tetap kosong sesuai A3) dengan gaya bentuk tegas 4px/pil tanpa `Zap`.

  - Guard non-medis AI (`MEDICAL_CLAIM_DETECTED`) di `prompts.ts`, `validate.ts`, `pipeline.ts` + polyfill `vitest.setup.ts`.

- **Log asal dari `origin/mediapipe` (Salman)**:

  - Rekomendasi takaran & jam minum kafein harian (`caffeinePlan.ts`, 4 unit test).

  - Perbaikan kamera `/recovery` (`phaseRef`, fase `"loading"`, overlay `<canvas>`), filter log TFLite dev overlay, & kalibrasi sensor wajah (`fatigue.ts`, sampling 45 ms).

  - Pengaturan aset lokal MediaPipe (`setup:mediapipe`), fallback GPU→CPU, perbaikan lirik horizontal (`recoveryVerify.ts`), CSP `blob:`/`data:`/`worker-src`, `eslint.config.mjs` ignore `public/mediapipe/**`.

  - Penguatan guard non-medis pada prompt & pipeline AI (`MEDICAL_CLAIM_DETECTED`).

### 2026-12-14 (H2) — LANGKAH C: Epic `/history` (peta 7×24 stagger + tooltip, `skala-jam`, arsip `MiniBattery`, kosong `Malu`) — G0–G4 (2 putaran)

- **Dikerjakan**:

  - Memperbarui `src/components/history/HistoryClient.tsx` & `TrendChart.tsx`: memasang `<AccentVector variant="skala-jam" />` di samping judul; menghapus seluruh nomor indeks `01`–`05` & menyelaraskan radius ke `4px`/`2px`; menata ulang bagian bawah dari kotak sempit `780px` menjadi `5+7` (`Pola minggu ini` sticky kiri + `Arsip harian` dengan `MiniBattery` lebar tetap di kanan); memakai `RollingNumber` pada 4 angka ringkas; memicu stagger 168 sel lewat 1 `IntersectionObserver` tunggal + sel matte (CPU 4× naik `22,8 → 61,2 fps`); menempatkan tooltip `4px` di slot kanan atas panggung (nol tumpang tindih judul); 0 tokoh saat terisi & 1 tokoh `Malu` (`112px`) saat kosong.

  - Menambah 2 unit test `HistoryClient` (kosong & terisi) di `src/components/components.test.tsx`.

- **Verifikasi**: `npx tsc --noEmit` (0 error), `npx vitest run` (**133/133 lulus**), `npm run lint` (0 error/warning), `npm run build` (23/23 rute), audit statis (`HEX=0`, `DHTML=0`), Chrome CDP Putaran 2 (`skalaJamPresent: true`, `tooltipVisible: true`, `mainCharacters: 0` terisi / `1` kosong, `minFont: 14`, `overflow: 0` di 1440/375/360px, 4× CPU **`61,2 fps`**, `consoleErrors: []`). Brief, review, & media (`1,19 MB`, 6 screenshot + 2 GIF) di `docs/epics/EPIC/history*`.

- **Next step**: BERHENTI untuk review pemilik atas LANGKAH C sebelum lanjut ke LANGKAH D (`/settings`, `/auth`, `/privacy`, `404`).

### 2026-12-14 (H2) — LANGKAH B: Epic `/recovery` (hitung mundur besar, tokoh terisi pelan, Napas kotak sinkron, vektor `orbit`, selesai `Lega` + `RollingNumber`) — G0–G4 (2 putaran)

- **Dikerjakan**:

  - Memperbarui `src/components/recovery/RecoveryClient.tsx`: menghapus nomor indeks `01` dan menyatukan 2 paragraf subjudul jadi satu kalimat padat; menyelaraskan seluruh radius wadah/ikon/video ke `4px` (meter 10 sel `6px`/`3px`); memasang `<AccentVector variant="orbit" />` murni di ruang kosong luar panggung (DESIGN 4.9); menampilkan `Character` yang isinya naik pelan mengikuti progres sesi + hitung mundur besar `RollingNumber` + `"Langkah X dari Y"` di panggung sesi berjalan; menyinkronkan skala & bentuk `Napas kotak` pada semua 4 fase (`Tarik → Tahan → Buang → Tahan`); serta menggulirkan `RollingNumber` energi naik ke `Character` `Lega` + `batteryTerminal` + konfirmasi sensor mati (FR-12) di layar selesai.

  - Menambah unit test `RecoveryClient` di `src/components/components.test.tsx`.

- **Verifikasi**: `npx tsc --noEmit` (0 error), `npx vitest run` (**131/131 lulus**), `npm run lint` (0 error/warning), `npm run build` (23/23 rute), audit statis (`HEX=0`, `DHTML=0`), Chrome CDP Putaran 2 (`orbitPresent: true`, `breathPhasesSeen: ["Tarik","Tahan","Buang"]`, `doneReached: true`, `minFont: 14`, `overflow: 0` di 375/360px, 4× CPU **`54,6 fps`**, `consoleErrors: []`). Brief, review, & media (`0,76 MB`, 7 screenshot + 2 GIF) di `docs/epics/EPIC/recovery*`.

- **Next step**: BERHENTI untuk review pemilik atas LANGKAH B sebelum lanjut ke LANGKAH C (`/history`).

### 2026-12-14 (H2) — LANGKAH A: Feedback uji pengguna (label, penanda, kosong awal, nav atas, `/hari-ini` 3 zona, suara latar manusiawi) — G0–G4 (2 putaran)

- **Dikerjakan**:

  - **A1 (Label & bentuk tegas)**: Mengaudit & memperbarui 14 label (`Gimana kalau` → `Coba ubah kebiasaan` + keterangan `lihat bedanya di baterai`, `Buka simulator` → `Coba simulatornya`, `Lihat contoh hari`, `Scan wajah` / `Mulai scan`, `Cek bising` / `Mulai cek`, `Isi ulang energi 30 detik` / `Mulai sesi`, `Contoh hari`, `Kembalikan seperti semula`, serta `title` di semua tombol ikon); menghapus sisa nomor indeks `01`–`05` & radius wadah > 4px di seluruh komponen `/hari-ini`, `BatteryTimeline`, `AmbientPlayer`, dan `AppShell`.

  - **A2 (Penanda jam & task ticks)**: Memperbaiki bug `.hit` vs `absolute` pada `BatteryTimeline.tsx` (`.hit-abs` + clamp X identik terpusat untuk pil & garis vertikal), menggabungkan `HP off & tidur 00.00` saat di jam sama (tetap bisa ditarik memisah di mode simulasi), meniadakan `"Tanpa kopi"` sebagai penanda, serta memisahkan titik persegi tugas 6px dari tick jam (memperbaiki bug `⊥`).

  - **A3 & A5 (`/hari-ini` kosong awal & tiga zona)**: Keadaan awal kosong (kerangka 24 sel redup + tokoh `Cukup` + `"Isi hariku"` & `"Pakai contoh hari"` + `"Data contoh"` / `"Kosongkan"`, tanpa data/saran otomatis); `CompactInstrumentBar` sticky `64px` (tanpa tokoh, M3 flash saat input diubah); 2 zona `5+7` (`6+6` di 768px) `KONDISIMU` sticky kiri & `LAKUKAN INI` kanan dengan baris bergaris rambut + pratinjau efek & tanda `"diperbarui"` 1,2 dtk; segmen sticky mobile `Kondisimu | Lakukan ini` dengan geser horizontal & usap; menghapus `TodayGuide.tsx`.

  - **A4 (Navigasi selalu di atas)**: Menghapus bottom nav mobile; header mobile 2 baris (`56px` menyusut halus saat scroll turun + `48px` sticky 4 tab); `<ViewTransition name="header">` Landing ↔ Aplikasi; memindahkan `ToastHost` ke `bottom-4`.

  - **A6 & A7 (Landing hero & Suara latar)**: Hero 1 kalimat judul + 1 kalimat subjudul (menyebut scan wajah 10 dtk) + CTA baru; `AmbientPlayer` dengan `Dengung hangat` (`brown noise`) & `Hujan lembut` (`suara hujan`), tombol `Play`/`Pause` (`Mulai`/`Jeda`/`Lanjut`), bar suara hidup GPU CSS, dan ikon volume dinamis + `%`.

- **Verifikasi**: `npx tsc --noEmit` (0 error), `npx vitest run` (**130/130 lulus**), `npm run lint` (0 error/warning), `npm run build` (23/23 rute), audit statis (`HEX=0`, `DHTML=0`, `SECRET_LEAKS=0`), Chrome CDP Putaran 2 (`mergedMarkerText: "HP off & tidur 00.00"`, `compactBarVisible: true`, `bottomNavCount: 0`, `minFont: 14`, `overflow: 0` di 375/360px, 4× CPU **`60,8 fps`**, `consoleErrors: []`). Brief, review, & media (`5,46 MB`, 10 screenshot + 9 GIF) di `docs/epics/EPIC/feedback*`.

- **Next step**: BERHENTI dan menunggu review pemilik atas LANGKAH A sebelum lanjut ke LANGKAH B (`/recovery`).

### 2026-12-14 (H2) — Vektor kreatif di ruang sepi (DESIGN 4.9): `AccentVector` 7 varian + pasang di Landing

- **Dikerjakan**:

  - Commit dokumen revisi (`de1e915`), lalu membangun komponen tunggal `src/components/ui/AccentVector.tsx` dengan seluruh 7 varian SVG buatan sendiri (`sirkadian`, `skala-jam`, `orbit`, `sel-terurai`, `jejak-bit`, `gelombang-suara`, `rasi-wajah`) memakai garis 1–1,5px token saja (`border`/`stage-line` + maks 2 titik aksen), `aria-hidden`, `pointer-events-none`, animasi tergambar sekali (`pathLength` 1050ms) lalu mengambang sangat pelan (siklus 10 dtk, ≤ 5px) yang otomatis berhenti di luar viewport, tab tersembunyi, dan `prefers-reduced-motion`.

  - Memasang tepat 2 vektor di ruang sepi Landing: `sirkadian` di ruang kosong kanan bawah Hero (`LandingHero.tsx`) dan `rasi-wajah` di ruang kosong kanan bawah bagian Sensor (`src/app/page.tsx`) — keduanya di luar `Stage`/kartu dan tidak di belakang teks.

- **Verifikasi**: `npx vitest run` (**128/128**, termasuk tes 7 varian `AccentVector`), `npx tsc --noEmit` (0 error), `npm run lint` (0 error/warning), `npm run build` (23/23 rute), Chrome CDP (`accentVectors: ["sirkadian", "rasi-wajah"]`, `consoleErrors: []`, `minFont: 14`, 4× CPU **`133,4 fps`**, uji picingkan mata lolos, `0px` overflow mobile). Media & `gif-vektor.gif` tersimpan di `docs/epics/EPIC/landing/`.

- **Next step**: BERHENTI untuk review pemilik sebelum lanjut ke Langkah 2 (`/hari-ini`).

### 2026-12-14 (H2) — Langkah 1 (Global + Landing): bentuk tegas 4px/4.7, tanpa motif/SectionDivider/nomor, gerak tidak kaku (G0–G4, 2 putaran)

- **Dikerjakan**:

  - Commit dokumen revisi (`1d1d061`), lalu menerapkan seluruh revisi 14 Des pada fondasi global & Landing (`/`):

  - **Bentuk tegas (DESIGN 4.2, 4.7, 4.8)**: radius wadah `4px` (`Stage`, `Panel`, `Toast`, `ValueToken`, `TimeInput`, popover, tooltip, FAQ, Neraca, Sensor, PrivacyDiagram) dan `6px` (`Sheet`); sudut kanan atas terpotong `16px`/`12px` pada semua `Stage` (termasuk garis 1px miring utuh di malam); tepat 3 tanda khas 4.7 di Landing (sudut terpotong, blok offset `band` 12px di Hero `Stage`, kutub baterai 8×48px di CTA penutup `Stage` tanpa tokoh); hapus total `SectionDivider.tsx`, semua prop `motif`, dan semua nomor indeks `01`–`04`; pemisah bagian murni lewat pergantian latar lebar penuh `bg ↔ band`.

  - **Gerak tidak kaku (DESIGN 9.4–9.6)**: `layoutId` + `SPRING_SNAP` di pemilih 8 ekspresi (`CharacterPlayground`) & faktor Neraca (`EnergyBalance`), interpolasi warna bit RGB mulus di `Character.tsx`, `RollingNumber` dengan `max(14px, 0.45em)`, dan `SensorFlowStage` berulang terus (jeda otomatis saat offscreen / tab tersembunyi / reduced motion).

- **Verifikasi**: `npx vitest run` (127/127), `npx tsc --noEmit` (0 error), `npm run lint` (0 error/warning), `npm run build` (23/23 rute), Chrome CDP Putaran 2 (`consoleErrors: []`, `minFont: 14`, `sub14: []`, tinggi `6167px`, 4× CPU **`141,5 fps`**, overflow `375px` = `0px`). Review di `docs/epics/EPIC-review.md` & media di `docs/epics/EPIC/landing/`.

- **Next step**: BERHENTI untuk review pemilik atas Langkah 1 sebelum lanjut ke Langkah 2 (`/hari-ini`).

### 2026-12-14 — Revisi aturan bentuk & gerak di dokumen (Claude Code / Opus)

- Dikerjakan: radius wadah 4px; hapus motif vektor, `SectionDivider`, dan nomor indeks bagian; permainan bentuk

  (DESIGN 4.7) dan pemisah bagian (4.8); lokasi tokoh (8.4); "tidak ada yang kaku" (9.5); transisi halaman (9.6);

  animasi peraga landing terus berulang.

- File: AGENTS.md, DESIGN.md, FRONTEND.md, docs/DECISIONS.md.

- Masalah: commit `7a53e23` (epic global) dan `4f3d0d4` (epic landing) dibuat sebelum revisi ini, jadi masih memakai

  radius besar, motif, SectionDivider, dan nomor indeks.

- Next step: Gemini menyesuaikan global + landing ke aturan baru, lalu lanjut halaman 2 dst.

### 2026-12-14 (H2) — Epic Landing (`/`) selesai G0–G4 dalam 2 putaran (siap review pemilik)

- **Dikerjakan**:

  - Menulis brief G0 `docs/epics/EPIC/landing-brief.md` dan membangun ulang `/` dari dasar `7342cfa` menjadi 7 bagian `max-w-[1200px]` tanpa grid kartu slop:

    1. `LandingHero.tsx`: judul langsung, subjudul 2 kalimat (sebut scan wajah 10 dtk), 3 keterangan singkat, contoh Raka + `Stage` shared (`panggung`/`tokoh`), 1 baris alur anchor `01 Ceritakan harimu → 02 Lihat baterai 24 jam → 03 Lakukan sarannya`.

    2. `CharacterPlayground.tsx` (Bagian 2 `5+7`): tokoh besar 148px + slider live + 8 ekspresi.

    3. `AnnotatedBattery.tsx` (Bagian 3 `01`): ditambah penjelasan sumber input.

    4. `EnergyBalance.tsx` (Bagian 4 `02`, `4+8`): neraca interaktif di atas `Stage` dengan baterai mini live (`simulate()`/`applyWhatIf()`), semua teks rata kiri `≥14px`, mobile sticky battery.

    5. `WhatIfComparison.tsx` (Bagian 5 `03`): ditambah baris & tautan jadwal tugas AI + sesi pemulihan 30 detik.

    6. `SensorFlowStage.tsx` (Bagian 6 `04`, `7+5` penuh `1200px`): animasi wajah titik bit LED disapu garis pindai + 12 bar bising + batas merah putus-putus `"Video & suara berhenti di sini"` + `"angka saja ↓"` → `Saran AI` (putar sekali saat masuk viewport + `"Putar ulang"`), plus tombol `"Coba scan wajah"` & `"Coba cek bising"`.

    7. `LandingFaq.tsx` (Bagian 7 `4+8`, 5 FAQ) + CTA akhir `Stage` lebar penuh tanpa tokoh.

  - **Putaran 2 (G3 → G1)**: memperbaiki 6 temuan nyata dari screenshot Putaran 1 & console audit (overflow kolom kanan Neraca, tanda `+1` pada Ruangan bising, teks terhimpit di `SensorFlowStage`, React hydration error `#418` di `LandingHero`, panggung Bagian 2 mengintip di lipatan pertama, dan titik akhir judul).

- **Verifikasi**: `npx vitest run` (127/127), `npx tsc --noEmit` (0 error), `npm run lint` (0 error/warning), `npm run build` (23/23 rute), Chrome CDP 1440 & 375 siang/malam + reduced motion (`consoleErrors: []`, `minFont: 14`, tinggi `5997px`, 4× CPU **`88.9 fps`**, `0px` overflow mobile). Review lengkap di `docs/epics/EPIC/landing-review.md` dan media di `docs/epics/EPIC/landing/`.

- **Next step**: BERHENTI dan menunggu review pemilik atas screenshot Global + Landing sebelum lanjut ke Halaman 2 (`/hari-ini`).

### 2026-12-14 (H2) — Epic Global: Transisi `<ViewTransition>`, Tema Radial & Tokoh Hemat (G1–G7) selesai

- **Dikerjakan**:

  - Memasang skill `vercel-react-view-transitions` ke `.agents/skills/` dan menyimpan WIP landing sebelumnya ke `git stash` (`sonnet-landing-wip`).

  - **G1**: Memperbaiki `ThemeToggleButton` (koordinat klik radial, aman SSR lewat `useSyncExternalStore`, sentuh 44×44px) dan mengisolasi `data-vt-theme="1"` di `profileStore.ts` + `globals.css`.

  - **G2**: Menegakkan disiplin tokoh baterai di seluruh rute — menghapus tokoh dari `/auth` & CTA penutup landing, memastikan 1 node DOM tokoh di `LandingHero` & `TodayClient` (terhubung `characterMood` / `isSharpDrop` / `isSharpRise`), `Malu` di `not-found.tsx` & `error.tsx`, logo header 24px statis, dan memperbaiki bug slider + font 14px di `CharacterPlayground.tsx`.

  - **G6**: Menambahkan jeda `IntersectionObserver` offscreen pada `Character.tsx` dan `Battery24.tsx` (`data-offscreen="true"`).

  - **G7**: Menerapkan `<ViewTransition>` bawaan React 19.3 (`PageTransition.tsx`, `hari-ini/loading.tsx`, `StageLoadingSkeleton.tsx`), navigasi berarah `maju`/`mundur` di `AppShell.tsx`, shared elements `tokoh`, `panggung`, `nav-aktif`, serta reduced-motion crossfade 120ms.

- **Verifikasi**: `npx tsc --noEmit` (0 error), `npx vitest run` (127/127 lulus), `npm run lint` (0 error/warning), `npm run build` (23/23 rute hijau).

- **Next step**: Epic Landing (`/`) — G0 brief, 7 bagian berbasis 7342cfa tanpa slop, G2 screenshot/GIF + 4× CPU FPS, G3 audit 2 putaran, lalu berhenti untuk review pemilik.

### 2026-12-14 (H2) â€” Epic E3b (Landing & alur lebih informatif: kondisi â†’ energi â†’ tindakan) selesai ([CL])

- **Dikerjakan**:

  - **Landing `/`**: alur cerita baru KONDISIMU â†’ ENERGIMU â†’ LAKUKAN INI â€” hero baru (judul "Atur jadwal harianmu sesuai energi, bukan sebaliknya", sub-judul 2 kalimat, keterangan "Untuk mahasiswa & pekerja digital Â· Tanpa akun Â· Bukan alat medis", label "Contoh: Raka, mahasiswa"), bagian **Masalahnya** (3 situasi persona README 1.3), **Cara kerja** (3 langkah bernomor + contoh baterai hidup dari mesin), **Sensor di perangkatmu** (scan wajah & cek bising sebagai fitur utama dengan visual bergaya panggung E4 + penjelasan MediaPipe/mikrofon bahasa biasa), **Bisa dipakai untuk** (4 pertanyaan nyata + tautan fitur), bagian 01â€“05 lama dipertahankan dengan jargon diganti bahasa biasa, FAQ 4 pertanyaan di bagian privasi, CTA akhir. Nav top bar diarahkan ke `#cara-pakai` & `#sensor`.

  - **`/hari-ini`**: panduan 3 langkah `TodayGuide` di atas form kunjungan pertama (bisa ditutup, `localStorage` `circaday:v1:guideDismissed`) + tombol "Pakai contoh hari" (preset "Begadang & Ngopi Sore" via `handleApplyScenario` yang ada); keterangan tombol sensor diganti "10 detik Â· di perangkat" / "5 detik Â· di perangkat"; kartu **"Lakukan sekarang"** (`ActNowCard`) tepat di bawah baterai berisi 1â€“3 tindakan teratas dari insight/fallback yang ada, tiap tindakan punya tombol ke fiturnya â€” tanpa logika baru.

  - **4 halaman**: satu kalimat "Halaman ini untuk â€¦" di bawah judul `/hari-ini`, `/recovery`, `/history`, `/settings`. Kamera tetap mati otomatis setelah scan (FR-12, tidak diubah).

  - **Audit**: `web-design-guidelines` (7 temuan, semua ditangani) & `unslop` (8 temuan, 6 ditangani, 2 false-positive/disengaja) tercatat lengkap di `docs/epics/E3b-review.md`.

- **File utama**: `src/app/page.tsx`, `src/components/landing/{LandingHero,LandingTopBar,LandingStory,LandingSensors,LandingUseCases,LandingFaq}.tsx`, `src/components/today/{TodayClient,TodayGuide,ActNowCard}.tsx`, `src/components/{recovery/RecoveryClient,history/HistoryClient,settings/SettingsClient}.tsx`, `src/components/components.test.tsx`, `docs/epics/{E3b-review.md,E3b/}`.

- **Hasil uji**: `npx vitest run` **127/127** (1 test diperbarui: judul hero); `npx tsc --noEmit` 0 error; `npm run lint` 0 error/warning; `npm run build` 23/23 rute. Screenshot 1440 & 375 landing + /hari-ini di `docs/epics/E3b/`. Tes 5 detik lulus (detail di E3b-review.md).

- **Next step**: Lanjut E7 (`/admin`) â€” WIP sudah di-commit sebelum E3b.

### 2026-12-14 (H2) â€” Epic E6 (`/auth`, `/settings`, `/privacy`) selesai G0â€“G4 dalam 2 putaran (Antigravity / Gemini)

- **Dikerjakan**:

  - **Putaran 1**: Membangun ulang `/auth` 6/6 split (lanskap bukit + `Character` 160px `Malu` saat fokus kata sandi & mengintip saat `Tampilkan sandi`), `/settings` 3/12 daftar lompat sticky + Kalimat profil interaktif `ValueToken` + pratinjau `Stage` live + GPU Radial Clip-Path theme transition (`applyThemeToDocument` + `flushSync`), hapus `tracking-widest` di `AccountPanel`, serta `/privacy` 3/12 TOC sticky + `PrivacyDiagram` + tabel data.

  - **Putaran 2 (perbaikan 6/10 kelemahan inspeksi G2)**: Memperbaiki posisi tombol ikon mata kata sandi (`hit` konflik `position: relative` vs `absolute`) di `AuthClient` & `AccountPanel`, menambahkan `relative overflow-hidden` pada sel LED pratinjau `Stage` di `/settings`, membungkus `/auth` dengan `<main id="isi">`, merapikan `SegmentedControl` `Masuk`/`Daftar`, menyelaraskan lebar panel `/settings`, dan melapangkan lebar `PrivacyDiagram` di `/privacy`.

- **File utama**: `src/components/auth/AuthClient.tsx`, `src/components/settings/{SettingsClient,AccountPanel}.tsx`, `src/app/privacy/page.tsx`, `docs/epics/{E6-brief,E6-review}.md`, `docs/epics/E6/`.

- **Hasil uji**: `npx vitest run` **127/127**; `npx tsc --noEmit` 0 error; `npm run lint` 0 error/warning; `npm run build` 23/23 rute; Chrome CDP 10 screenshot + 1 GIF (`0,83 MB`), `overflow <= 0`, `minFont: 14`, `consoleErrors: []`.

- **Next step**: Epic E7 (`/admin` CMS, konstanta, log AI, & pengguna).

### 2026-12-14 (H2) â€” Epic E5 (`/history` Riwayat & Peta Energi 7Ã—24) selesai G0â€“G4 dalam 2 putaran (Antigravity / Gemini)

- **Dikerjakan**:

  - **Putaran 1**: Membangun ulang `/history` sesuai `FRONTEND.md` 8.5 + `DESIGN.md` 12: Panggung `Stage` Peta Energi 7Ã—24 di lipatan pertama (`M20` sapuan kolom, ringkasan `"Hari terbaikmu"`, tooltip sel & sorotan tertaut ke baris arsip), `SectionDivider` (`ticks`/`wave`/`notch`), split 8/4 `items-stretch` (`TrendChart` Recharts lazy font 14px + 4 angka ringkas 34px), kolom sempit `04 Pola minggu ini` (`SourceLabel`), `05 Arsip harian` dengan `MiniBattery` + `layoutId` `M19` ke detail sheet, serta keadaan kosong dengan `Character` 112px.

  - **Putaran 2 (perbaikan 6/10 kelemahan inspeksi G2)**: Memperbaiki penempatan sumbu jam peta 7Ã—24 (`left: %` persis di atas 24 kolom), menambah tekstur LED `.cell-sheen` & pembeda buta warna `â€”`/`â—†`, mengganti `Unduh csv` ke `Unduh CSV`, menyatukan filter + Unduh CSV 1 baris di `360px` sehingga 7 baris peta muat di lipatan pertama, melokalkan angka desimal pola mingguan ke koma Indonesia, dan memverifikasi sheet detail hari secara nyata.

- **File utama**: `src/components/history/{HistoryClient,TrendChart}.tsx`, `docs/epics/{E5-brief,E5-review}.md`, `docs/epics/E5/`.

- **Hasil uji**: `npx vitest run` **127/127**; `npx tsc --noEmit` 0 error; `npm run lint` 0 error/warning; `npm run build` 23/23 rute; Chrome CDP 10 screenshot + 1 GIF (`1,88 MB`), `flushDiff: 0`, `overflow <= 0`, `minFont: 14`, `consoleErrors: []`.

- **Next step**: Epic E6 (`/auth`, `/settings`, `/privacy`).

### 2026-12-14 (H2) â€” Epic E4 (`/recovery` & Dialog Sensor) selesai G0â€“G4 dalam 2 putaran (Antigravity / Gemini)

- **Dikerjakan**:

  - **Putaran 1**: Membangun ulang `/recovery` dengan komposisi 5/7 (`Stage` meter bonus 10 sel LED + `Character` 104px di kiri, 3â€“4 baris protokol besar dengan CTA utama di sesi pertama belum selesai + `SectionDivider` `wave` + strip tipis `AmbientPlayer` di kanan), layar sesi berjalan `Stage` 7/5 (bingkai sudut kamera, lingkaran napas 240px `Tarik`/`Tahan`/`Buang`, timer besar), layar selesai `M9` (`+X%` melengkung ke `Character` `Lega` + konfirmasi `Kamera mati`/`Mikrofon mati`), serta dialog `FatigueScanDialog` & `NoiseCheckDialog` bergaya panggung dengan `AnimatePresence mode="popLayout"`.

  - **Putaran 2 (perbaikan 6/10 kelemahan inspeksi G2)**: Menutup rongga gelap di tengah `Stage` `/recovery` dengan ringkasan sesi hari ini, merapikan strip `AmbientPlayer` jadi 1 baris utuh di desktop, memperbaiki teks durasi `"5 detik"` di `PrivacyModal.tsx`, menyesuaikan tinggi sesi berjalan agar muat utuh di `1440Ã—900`, dan menata ulang baris protokol di `360px`.

- **File utama**: `src/components/recovery/{RecoveryClient,AmbientPlayer}.tsx`, `src/components/sensors/{FatigueScanDialog,NoiseCheckDialog,PrivacyModal}.tsx`, `docs/epics/{E4-brief,E4-review}.md`, `docs/epics/E4/`.

- **Hasil uji**: `npx vitest run` **127/127**; `npx tsc --noEmit` 0 error; `npm run lint` 0 error/warning; `npm run build` 23/23 rute; Chrome CDP 11 screenshot + 1 GIF (`0,85 MB`), `overflow <= 0`, `minFont: 14`, `consoleErrors: []`.

- **Next step**: Epic E5 (`/history` & peta energi 7Ã—24).

### 2026-12-14 (H2) â€” Epic E3 (`/` Landing Page) selesai G0â€“G4 dalam 2 putaran (Antigravity / Gemini)

- **Dikerjakan**:

  - **Putaran 1**: Membangun ulang landing page `/` sesuai `FRONTEND.md` 8.0 + `DESIGN.md` v2: `LandingTopBar` di atas `bg` polos, `LandingHero` 5/7 dengan panggung `stage-hero` (baterai 24 sel LED + `Character` 600 bit + seret penanda kopi K9 + tombol `"Tanpa kopi"`), `AnnotatedBattery` di atas panggung `stage-annotated`, `EnergyBalance` 4/8 sticky dengan batang divergen dari `DEFAULT_CONSTANTS`, `WhatIfComparison` 2 baterai penuh `stage-compare` di pita `band`, `PrivacyDiagram` semua label â‰¥ 15px, `SectionDivider` (`ticks`/`wave`/`notch`), dan penutup bukit dengan tokoh 96px `Segar`.

  - **Putaran 2 (perbaikan 8/10 kelemahan inspeksi G2)**: Memperbaiki overflow mobile `459px` pada `SegmentedControl` `WhatIfComparison` (`innerWidth === scrollWidth === 360`), menambah `hideLegend` pada baris atas perbandingan & penanda kopi `16.00 â†’ 13.00`, merapikan H1 menjadi 4 baris seimbang, menyelaraskan sumbu nol utuh pada `EnergyBalance`, memposisikan tokoh penutup tepat di puncak bukit, memberi ruang lega anotasi `Batas kopi` vs `HP off`, dan merapikan 1 baris footer hero di `1024px`.

- **File utama**: `src/app/page.tsx`, `src/components/landing/{LandingTopBar,LandingHero,AnnotatedBattery,EnergyBalance,WhatIfComparison,PrivacyDiagram}.tsx`, `src/components/battery/Battery24.tsx`, `docs/epics/{E3-brief,E3-review}.md`, `docs/epics/E3/`.

- **Hasil uji**: `npx vitest run` **127/127**; `npx tsc --noEmit` 0 error; `npm run lint` 0 error/warning; `npm run build` 23/23 rute; Chrome CDP 8 screenshot + 2 GIF (`2,05 MB`), `fitsFirstFold: true` di seluruh 1440/1024/768/375/360, `overflow: 0`, `minFont: 14`, `consoleErrors: []`.

- **Next step**: Epic E4 (`/recovery` & dialog sensor).

### 2026-12-14 (H2) â€” Epic E2 (`/hari-ini` Simulator Utama) selesai G0â€“G4 dalam 2 putaran (Antigravity / Gemini)

- **Dikerjakan**:

  - **Putaran 1**: Membangun ulang `/hari-ini` sesuai `DESIGN.md` v2 + `FRONTEND.md` 8.1: `Stage` 12 kolom (`stage-full`, `RollingNumber` 104/64px, `Character` 600 bit LED `onStage`, `Kesiapan tidur` utuh, `Gimana kalau` + popover `Pilih skenario` dengan pratinjau `MiniBattery` langsung, garis waktu seret langsung Kopi/HP off/Tidur siang), `SectionDivider` (`ticks`/`wave`/`notch`), `TodaySentencePanel` (`01 Kalimat hari ini` dengan `ValueToken` + popover satu kontrol + micro-journal sebaris), area kerja 7/5 `items-stretch` (`TaskListPanel` K6/K7/M16, `InsightPanel` + `SourceLabel`, `CaffeineSection` tanpa `Zap` + 3 tombol tambah cepat), dan panel `05 Cek kondisimu` 12 kolom 3 segmen.

  - **Putaran 2 (perbaikan 8/10 kelemahan inspeksi G2)**: Memisahkan warna crimson angka panggung khusus zona `Kehabisan` (`isCritical`), menambah auto-resync DPR pada kanvas `Character.tsx` (menghilangkan buram DPR=2 di mobile `360px`/`375px`), merapikan header panggung mobile tanpa potong `line-clamp-2` (tinggi panggung turun 60px), merapikan judul `03 Saran untukmu` + `SourceLabel` `whitespace-nowrap`, menormalisasi istilah `Kritis` â†’ `Kehabisan` di tampilan saran lokal, menjadikan 3 tombol `Tambah cepat` Kopi simetris `grid-cols-3`, menghapus duplikasi label popover durasi tidur, dan melekatkan koma/titik `ValueToken` (`whitespace-nowrap`).

- **File utama**: `src/components/today/{TodayClient,TodaySentencePanel,TaskListPanel,CaffeineSection,InsightPanel}.tsx`, `src/components/battery/Character.tsx`, `src/components/ui/SourceLabel.tsx`, `docs/epics/{E2-brief,E2-review}.md`, `docs/epics/E2/`.

- **Hasil uji**: `npx vitest run` **127/127**; `npx tsc --noEmit` 0 error; `npm run lint` 0 error/warning; `npm run build` 23/23 rute; Chrome CDP 11 screenshot (`1440/1024/768/375/360`, siang/malam/gimana/demo/popover/reduced) + 3 GIF gerak (`2,66 MB`), `flushDiff: 0`, `overflow <= 0`, `minFont: 14`, `consoleErrors: []`.

- **Masalah / Sisa**: 2 catatan kecil untuk review besok tercatat di `docs/epics/E2-review.md` (#9â€“#10).

- **Next step**: Epic E3 (`/` landing page).

### 2026-12-14 (H2) â€” Epic E1 v2 (â€œPanggung Instrumenâ€ DESIGN.md v2) selesai G0â€“G4 dalam 2 putaran + 4 GIF gerak (Antigravity / Gemini)

- **Dikerjakan**:

  - **Putaran 1 (G1â†’G3)**: Menerapkan `DESIGN.md` v2 menyeluruh di fondasi & baterai: menghapus grid titik (`--dot`, `--color-dot`, `.hero-band-dots` di `globals.css`, `LandingHero.tsx`, `TodayClient.tsx`), menambah token panggung (`stage`, `stage-well`, `stage-line`, `on-stage`, `on-stage-2`, `focus-stage`, `sheen`, `stage-edge`), ramp panggung (`stage-segar/cukup/lelah/tidur`), skala angka `104/64px`, token gerak & versi malam (`globals.css`), pegas `SPRING_SNAP`/`SPRING_BOUNCY`/`SPRING_SOFT` + `useTabVisible()` (`src/lib/motion.ts`), komponen `Stage`, `ValueToken`, `SegmentedControl`, pembaruan 6 keadaan interaksi `DESIGN 10` (`Button`, `Panel`, `Sheet`, `Slider`, `Toast`, `RollingNumber`), anatomi lengkap `Battery24` & `BatteryTimeline` 5 varian (`stage-full`, `stage-hero`, `stage-annotated`, `stage-compare`, `mini`) + momen `M1â€“M7`, `M18`, serta `Character` 8 ekspresi morf 240ms + `M10â€“M13`. Memperbarui `/dev/baterai` dengan pemicu naik/turun energi, mode berpikir, dan galeri 8 ekspresi.

  - **Putaran 2 (perbaikan 13 kelemahan hasil inspeksi screenshot G2)**: Mengganti `<motion.g scaleY>` menjadi `<motion.rect y/height>` di `Character.tsx` agar isi energi & kilau 2px `sheen` berjangkar pasti di dasar badan (`y=119`) pada semua 8 ekspresi; menambah prop `onStage` agar tutup & garis tokoh kontras di panggung gelap; memperbaiki kesejajaran pil aktif & border malam `SegmentedControl`; memindahkan bilah tombol uji ke L0 di bawah `Stage` sehingga seluruh panggung muat utuh di lipatan pertama `1024Ã—768` (`stageBottom=763px`); memisahkan 3 label `stage-annotated` (`18,75% / 48% / 81%`); menyatukan `Sekarang 11.20` + `â–¼` + garis 2px dalam satu sumbu; meningkatkan algoritma anti-tumpuk `BatteryTimeline` menjadi multi-jalur 3 baris + label `Tidur 20m` di `<sm` agar 4 pil di `375px` terpisah bersih.

  - **Revisi pasca-review langsung pengguna (dikunci di `AGENTS.md` & `DESIGN.md`)**: mengganti isi `Character` menjadi kanvas 600 bit menyala (`20Ã—30`) penuh *edge-to-edge* + fisika air dangkal 1D + gelombang gradasi naik + diam di tempat saat diklik; memberi baterai 24 sel matriks bit LED 5px hidup + pendar backlit + gelombang gradasi berjalan (GPU CSS `translate3d`); mengubah warna merah aksen ke merah pekat (*crimson* `#D9363E`/`#DC3C44`, `#9E1B24` AAA); menambah `SectionDivider` (`ticks`/`wave`/`notch`), motif vektor 1px di `Panel`/`Stage`, judul editorial dua bobot + indeks `.mono-slashed`, kesejajaran kartu 6+6 (`items-stretch`), transisi `AnimatePresence` (nol pop-in mendadak), ikon `ChevronDown` simetris di `TimeInput`, serta transisi Siang â†” Malam **GPU Radial Clip-Path View Transition (520ms)**.

- **File utama**: `AGENTS.md`, `DESIGN.md`, `src/app/globals.css`, `src/lib/motion.ts`, `src/lib/stores/profileStore.ts`, `src/components/ui/{Stage,SectionDivider,ValueToken,SegmentedControl,TimeInput,Button,Panel,Sheet,Slider,Toast,RollingNumber}.tsx`, `src/components/battery/{Battery24,BatteryTimeline,Character}.tsx`, `src/components/shell/AppShell.tsx`, `src/components/dev/BatteryDevShowcase.tsx`, `src/components/components.test.tsx`, `src/components/landing/LandingHero.tsx`, `src/components/today/TodayClient.tsx`.

- **Hasil uji**: `npx vitest run` **127/127 lulus** (11 file, termasuk uji `SectionDivider` 3 varian & `Character` 8 ekspresi); `npx tsc --noEmit` 0 error; `npm run lint` 0 error/warning; `npm run build` 23/23 rute; audit statis 0 hex di JSX/TSX komponen, 0 dot-grid, 0 `dangerouslySetInnerHTML`, 0 secret di `.next/static`. Chrome CDP: 10 screenshot (`1440`, `1440-gimana`, `1440-malam`, `1440-reduced`, `1024`, `768`, `375`, `375-gimana`, `360`, `1440-full`), 4 rekaman GIF gerak 4,6â€“6,8 dtk (`e1v2-motion-{charge-react,drag-markers,character,reduced}.gif`), `scrollWidth === 375` & `360`, `0` runtime JS error, serta uji keyboard nyata (`ArrowRight` sel & `ArrowLeft`/`Shift+ArrowLeft`/`Home` slider kopi â†’ `"Tanpa kopi"`). Tambahan pasca-review pengguna: simulasi cairan air reaktif (`Character.tsx`) dan pembatas antar bagian kreatif (`SectionDivider.tsx`: `ticks`, `wave`, `notch`).

- **Masalah / Sisa**: Uji sentuh jari fisik di ponsel dilakukan saat uji perangkat; `/dev/baterai` dijadwalkan dihapus di E8.

- **Next step**: Menunggu balasan `"oke"` pengguna untuk commit lokal `feat(fe): E1 v2 ...`, lalu lanjut ke **Epic E2 (`/hari-ini`)**.

### 2026-12-14 (H2) â€” Epic E1 (Fondasi & baterai) selesai G0â€“G4 dalam 2 putaran (Antigravity / Gemini)

- **Dikerjakan**:

  - **Putaran 1 (G1â†’G3)**: Membangun garis waktu 24 jam + penanda seret langsung `BatteryTimeline.tsx` (skala tick 1px sejajar pusat sel, tick tugas, penanda kopi/HP off/tidur siang `role="slider"` snap 15 menit & zona â€œTanpa kopiâ€, tooltip klik mode biasa, anti-tumpuk otomatis 2 baris), menyempurnakan `Battery24.tsx` (tinggi 112/72px, `Sekarang â–¾`, garis simulasi putus-putus, panah tooltip, 1 baris legenda + ringkasan K5, navigasi `â†/â†’` clamp 0..23), `Character.tsx` (`useId()` clipPath unik, prop `eyesClosed`, `useReducedMotion`), `Button.tsx` (lebar tetap saat `loadingText` via `inline-grid`), `Sheet.tsx` (`scale(0.95)` entrance + `overscroll-contain`), `AppShell.tsx` (top bar 56/64px, popover `rounded-[10px]`), dan halaman uji sementara `/dev/baterai` (`BatteryDevShowcase.tsx`, dihapus di E8).

  - **Putaran 2 (perbaikan 9 dari 10 kelemahan hasil inspeksi screenshot G2)**: Memindahkan `p { text-wrap: pretty; }` ke `@layer base` di `globals.css` agar tidak menimpa `.truncate`, menjangkarkan lingkaran penanda pada jangkar lebar-0 (`w-0`) agar pusat lingkaran dan garis putus-putus lurus di bawah tick tanpa memotong angka jam, menambah clearance tabrakan label desktop (`HP off 22.00` vs `tidur 00.00`), memisahkan `.btn-text-clean` (garis bawah hanya saat hover desktop sesuai DESIGN.md 8) dari `.link-clean`, menghapus duplikasi tombol `Kembalikan`, menampilkan `Kesiapan tidur` di tablet/mobile, dan merapikan legenda mobile maks 2 baris tanpa huruf terpotong.

- **File utama**: `src/components/battery/BatteryTimeline.tsx`, `src/components/battery/Battery24.tsx`, `src/components/battery/Character.tsx`, `src/components/ui/{Button,Sheet,RollingNumber}.tsx`, `src/components/shell/AppShell.tsx`, `src/app/globals.css`, `src/app/dev/baterai/page.tsx`, `src/components/dev/BatteryDevShowcase.tsx`, `src/components/components.test.tsx`. (`/` dan `/hari-ini` tidak disentuh.)

- **Hasil uji**: `npx vitest run` **126/126 lulus** (11 file, termasuk uji keyboard `role="slider"` kopi/HP off/tidur siang, clamp `â†/â†’`, dan `Character` `clipPath` unik); `npx tsc --noEmit` 0 error; `npm run lint` 0 error/warning; `npm run build` 23/23 rute; CDP Chrome headless mengonfirmasi `scrollWidth === innerWidth` di `375px` (`375===375`) dan `360px` (`360===360`), keyboard `Home` â†’ `"Tanpa kopi"` memperbarui headline langsung, dan 0 error runtime JS (hanya 500 jaringan dari `GET /api/cms/public` karena `.env.local` Supabase belum diisi).

- **Masalah / Sisa**: Halaman sementara `/dev/baterai` wajib dihapus pada E8; uji jari fisik di ponsel sungguhan dilakukan saat uji perangkat (di CDP/jsdom sudah diuji lewat `PointerEvents` + `touch-action: none` + target sentuh 48px).

- **Next step**: Menunggu konfirmasi `"oke"` pengguna untuk commit `feat(fe): E1 ...`, lalu lanjut ke **Epic E2 (`/hari-ini`)**.

### 2026-12-14 (H1) â€” DESIGN.md v2 "panggung instrumen" (Claude)

- **Dikerjakan**: Menulis ulang `DESIGN.md` menjadi v2: arah B panggung gelap untuk data energi, token panggung + ramp panggung (kontras dihitung), angka panggung 104px, sistem lapisan L0â€“L4, grid 12 kolom + aturan kerapian A1â€“A12, anatomi instrumen baterai, tokoh 8 ekspresi, kepribadian gerak (pegas, momen M1â€“M20, rangkaian pembuka), keadaan interaksi per elemen, daftar "maksimal tiap halaman", 20 polesan desainer, kamus "Kalimat hari ini". `FRONTEND.md` disinkronkan (penunjuk gerak, slop no. 11, hero landing & `/hari-ini` di panggung, Battery24, G2 wajib rekaman gerak, G3 menambah A1â€“A12/M1â€“M20/DESIGN 12â€“13).

- **File utama**: `DESIGN.md`, `FRONTEND.md`, `docs/DECISIONS.md`.

- **Masalah**: Kode E1 Gemini masih memakai v1 (pita `band` + grid titik); belum diperbarui.

- **Next step**: Gemini memperbarui E1 ke v2 (G0 brief dulu), lalu E2 `/hari-ini`.

### 2026-12-14 (H1/H2) â€” Setup Supabase live, generate `database.types.ts`, & verifikasi tipe/tes (Antigravity / Gemini)

- **Dikerjakan**:

  - Setup proyek Supabase live (`schema.sql`, RLS, seed 6 kafein / 4 protokol / 3 skenario / 8 tips / 4 `app_config`), matikan Confirm email, serta konfigurasi peran `admin` (`admin@circaday.com`) dan `demo_admin` (`demo@circaday.com`).

  - Generate `src/lib/supabase/database.types.ts` dan memasang generic `<Database>` ke `createBrowserClient`, `createServerClient`, `createAnonClient`, dan `createAdminClient`.

  - Menyesuaikan tipe di `src/lib/server/adminCms.ts` dan `src/lib/server/dailyLogs.ts` agar kompatibel penuh dengan `<Database>`.

- **File utama**: `src/lib/supabase/{database.types,client,server,admin}.ts`, `src/lib/server/{adminCms,dailyLogs}.ts`, `.gitignore`.

- **Hasil uji**: Verifikasi REST API live Supabase (seed CMS & blokir RLS anonim `200 []`), `npx tsc --noEmit` (0 error), dan `npx vitest run` (**124/124 lulus**).

- **Masalah**: â€“

- **Next step**: Uji manual alur Auth/RBAC/CMS/AI di browser & centang checklist FR yang lulus di atas.

### 2026-12-14 (H1) â€” Review UI versi pertama & spek komposisi diperbaiki (Claude)

- **Review** (landing `/` dan `/hari-ini`, 1440Ã—900 & 375Ã—812): patuh token, tetapi terasa seperti dokumen/dashboard admin.

  - Landing: separuh kanan hero kosong; baterai & slider di bawah lipatan pertama; semua bagian bersusunan sama; perbandingan "Gimana kalau" berupa batang tipis.

  - `/hari-ini`: tumpukan teks kecil di bawah baterai; form tugas selalu terbuka; tombol "Atur jadwal otomatis" nonaktif saat diam; tokoh pasif.

  - Pelanggaran kecil: `text-[13px]` (`components/landing/PrivacyDiagram.tsx:25,73`, `app/page.tsx:200`), `tracking-widest` (`components/settings/AccountPanel.tsx:556`), ikon hiasan `Zap` (`components/today/CaffeineSection.tsx`), `ArrowRight` (`components/battery/Battery24.tsx:245`).

  - Proses: FE0â€“FE11 dibangun Â±70 menit; audit FE11 hanya mengubah `globals.css` tetapi checklist dilaporkan lolos.

- **Dikerjakan**: FRONTEND.md â€” aturan **Komposisi K1â€“K10** + tabel bintang/lipatan pertama/momen khas tiap halaman (bagian 7); landing 8.0 ditulis ulang (hero terbelah 5/7 dengan instrumen, penanda kopi bisa diseret, neraca energi, perbandingan ukuran penuh); `/hari-ini` 8.1 ditulis ulang (garis waktu dengan penanda bisa diseret, kalimat hari ini menggantikan form check-in, area bawah 7/5, tambah cepat kopi, cek kondisi satu panel); blok komposisi untuk 8.2â€“8.10; **bagian 20: alur epic E1â€“E8 dengan gerbang G0â€“G4** + prompt pembuka. AGENTS.md menunjuk ke alur epic.

- **Next step**: Jalankan E1 (fondasi & baterai) lalu E2 (`/hari-ini`) dengan prompt FRONTEND.md 20.3; perbaiki pelanggaran kecil di atas di epic terkait.

### 2026-12-14 (H2) â€” Penyelesaian FE6â€“FE11: Landing `/`, Edit Akun 8.6.1, Middleware `cd_seen`, OG Image, Audit & Component Tests (Antigravity / Gemini)

- **Dikerjakan**:

  - **FE6**: Implementasi penuh panel Edit Akun (`FRONTEND.md` 8.6.1) di `AccountPanel.tsx` & `src/lib/schemas/account.ts` (tamu edit nama lokal, pengguna login edit nama sebaris optimistis + ubah kata sandi di Sheet + aturan live + kunci 5Ã— salah, `demo_admin` read-only tanpa input di DOM); pembaruan backend `POST /api/auth/demo` untuk memulihkan kata sandi & `full_name` (`"Juri CircaDay"`) via `auth.admin.updateUserById` sebelum login (+ unit test di `routes.test.ts`).

  - **FE7â€“FE8**: Kolom pertama sticky pada tabel mobile `AdminClient.tsx` (`FRONTEND.md` 8.9); shared element transition (`LayoutGroup` + `motion.div layoutId`) dari `MiniBattery` arsip ke `Battery24` detail di `HistoryClient.tsx` (`FRONTEND.md` 2.1).

  - **FE9**: Halaman Landing Server Component `/` (`FRONTEND.md` 8.0) dengan `LandingTopBar`, `LandingHero` (baterai hidup 24 sel + slider kopi terakhir + tombol `Tanpa kopi` + animasi masuk & odometer 100%â†’4% + cookie `cd_seen=1`), `AnnotatedBattery` (SVG teknis + legenda rentang angka), panel Menguras vs Mengisi dari `DEFAULT_CONSTANTS`, perbandingan `Gimana kalau` dari mesin saat build, `PrivacyDiagram`, penutup `LandscapeBackdrop`, dan footer satu baris. Menambahkan pengalihan `/` â†’ `/hari-ini` (307) berbasis cookie `cd_seen=1` (kecuali `?tentang=1`) di `src/middleware.ts` (+ 2 unit test) dan `src/app/opengraph-image.tsx` (`1200Ã—630`).

  - **FE10â€“FE11**: Sinkronisasi `<meta name="theme-color">` di `public/theme-init.js`, penambahan 5 tes komponen React `jsdom` (`src/components/components.test.tsx`: `Battery24` roving tabindex, `Button` loading, `AccountPanel` `demo_admin` 0 input & edit nama tamu, `LandingHero` live toggle), audit `web-design-guidelines` + `unslop` (menambah `color-scheme: light/dark`, `touch-action: manipulation`, dan `overscroll-behavior: none` untuk pointer halus di `globals.css`; `metadataBase` di `layout.tsx`), serta uji HTTP live pada server produksi `next start`.

- **File utama**: `src/app/page.tsx`, `src/app/opengraph-image.tsx`, `src/app/hari-ini/page.tsx`, `src/components/landing/*`, `src/components/settings/AccountPanel.tsx`, `src/lib/schemas/account.ts`, `src/app/api/auth/demo/route.ts`, `src/middleware.ts`, `src/middleware.test.ts`, `src/components/components.test.tsx`, `src/app/globals.css`, `public/theme-init.js`.

- **Hasil uji**:

  - `npx vitest run`: **124/124 lulus** (11 file test: 21 engine, 6 middleware, 4 env, 13 utils, 11 schemas, 31 fallback, 8 pipeline, 7 auth/data, 8 API routes, 10 frontend/schemas, 5 React jsdom components).

  - `npx tsc --noEmit`: lulus (0 error).

  - `npm run lint`: lulus (0 error, 0 warning).

  - `npm run build`: lulus (22/22 rute termasuk `/` dan `/opengraph-image`).

  - Audit statis: 0 hex di `src/components/**`, 0 `dangerouslySetInnerHTML`, 0 pola slop (`animate-pulse`, `backdrop-blur`, gradient, emoji, `!`), 0 secret di `.next/static`.

  - Uji HTTP live (`next start`): seluruh 9 rute + `/opengraph-image` + `/icon.svg` mengembalikan **200**, `/` dengan `Cookie: cd_seen=1` mengembalikan **307 â†’ `/hari-ini`**, `/?tentang=1` dengan `cd_seen=1` mengembalikan **200**, `/admin` tanpa login mengembalikan **307 â†’ `/auth`**.

- **Masalah / Tertunda**: Pemeriksaan visual Chrome DevTools & Lighthouse mobile belum dijalankan otomatis karena remote debugging Chrome (`DevToolsActivePort`) belum aktif di mesin lokal; aset MediaPipe (`public/mediapipe/`) menunggu konfirmasi unduh dari pengguna; uji end-to-end Supabase menunggu `.env.local` & `schema.sql`.

- **Next step**: Jalankan `npm run dev` dan cek visual 360/768/1024/1440px + Lighthouse mobile; konfirmasi unduh aset MediaPipe bila diperlukan; setup Supabase live dan centang FR yang lulus uji manual.

### 2026-12-14 (H2) â€” Implementasi penuh Frontend sesuai DESIGN.md & FRONTEND.md (Antigravity / Gemini)

- **Dikerjakan**:

  - **Sistem desain & kerangka**: Token siang/malam + token gerak + grid titik pita hero di `src/app/globals.css`, font Gabarito & Lexend (`next/font/google`) + skrip tema blocking `public/theme-init.js` (tanpa `dangerouslySetInnerHTML`) di `src/app/layout.tsx`, `src/app/icon.svg`, `AppShell` (top bar sticky 64px, bottom nav mobile 4 item, footer status FR-41 & disclaimer FR-43, dialog Mode Demo, panel `?debug=1`), komponen UI berbasis Radix (`Button`, `Panel`, `Sheet`, `Slider`, `TimeInput`, `SourceLabel`, `ToastHost`, `RollingNumber`, `LandscapeBackdrop`).

  - **State, adapter, AI & sensor**: 6 store Zustand (`dayStore`, `taskStore`, `profileStore`, `cmsStore`, `statusStore`, `uiStore`), `toEngineInput.ts`, `format.ts`, `lib/cms/fallback.ts`, `lib/demo/seed.ts` (deterministik mulberry32), `lib/ai/client.ts` (cache 10 menit + fallback lokal), serta modul sensor `mediaStream.ts`, `noise.ts`, `fatigue.ts`, `recoveryVerify.ts`.

  - **Seluruh 7 halaman + 404/error**:

    - `/` (`TodayClient`): pita hero, `Character` SVG (mata mengikuti kursor desktop), `Battery24` (roving tabindex, tooltip instan, penanda, legenda, ringkasan teks + tabel `sr-only`), `WhatIfPanel` (3 slider + headline berganti), dropdown preset 1-klik, `CheckinSheet`, `CaffeineSection` (combobox + isi sendiri), `TaskListPanel` (+ auto-schedule & batal), `InsightPanel`, `DetailSheet`, dialog `FatigueScanDialog` & `NoiseCheckDialog`.

    - `/recovery`: protokol aktif CMS, modal privasi FR-10, sesi layar penuh 100svh (kamera/mic/lingkaran napas/timer), batas harian 40%, `AmbientPlayer` Web Audio.

    - `/history`: grafik tren Recharts dimuat lazy, heat map 7Ã—24, pola mingguan AI, arsip `MiniBattery` + detail sheet, ekspor CSV.

    - `/settings`: profil biologis, sakelar jurnal AI, tema siang/malam/otomatis, notifikasi, sinkronisasi akun, hapus permanen (`HAPUS`).

    - `/privacy`: halaman bacaan 680px disclaimer & tabel aliran data.

    - `/auth`: masuk/daftar + sync data tamu + â€œMasuk sebagai juriâ€ + `LandscapeBackdrop`.

    - `/admin`: 4 tab (Konten CMS non-optimistis, Konstanta mesin + pratinjau `MiniBattery`, Log AI berfilter, Pengguna & statistik anonim), pita mode juri.

    - `not-found.tsx` & `error.tsx`.

- **File utama**: `src/app/{layout,globals.css,page,not-found,error,icon.svg}`, `src/app/{recovery,history,settings,privacy,auth,admin}/page.tsx`, `src/components/{ui,shell,battery,today,sensors,recovery,history,settings,auth,admin}/*`, `src/lib/{format,adapters,cms,demo,stores,sensors,hooks,ai/client}.ts`, `src/lib/frontend.test.ts`, `public/theme-init.js`.

- **Hasil uji**: `npx vitest run` lulus **115/115** (10 file test); `npx tsc --noEmit` lulus (0 error); `npm run lint` lulus (0 error, 0 warning); `npm run build` sukses (seluruh 7 halaman + 10 API route + middleware); audit 0 hex di `src/components/**`, 0 `dangerouslySetInnerHTML`, 0 secret di `.next/static`.

- **Masalah**: Aset file model MediaPipe (`/public/mediapipe/wasm` & `face_landmarker.task`) belum diletakkan (saat ini otomatis jatuh ke mode manual mulus bila belum ada); perlu uji visual langsung di browser 360â€“1440px.

- **Next step**: Uji visual di browser (`npm run dev`), tambah aset MediaPipe bila dipakai, setup Supabase live, dan jalankan uji manual untuk mencentang checklist FR.

### 2026-12-14 (H2) â€” Arah desain dikunci; DESIGN.md & FRONTEND.md ditulis (Claude)

- **Dikerjakan**: Eksplorasi desain lewat 3 putaran Stitch, lalu dikunci. Ditulis `DESIGN.md` (token warna siang/malam + kontras WCAG, tipografi Gabarito/Lexend, bentuk, pembatas pita hero + panel, tokoh baterai, komponen, bahasa & kamus istilah) dan `FRONTEND.md` (20 aturan animasi, 20 indikator slop, 10 aturan UI, 20 tips, prinsip psikologi pakai/larang, desain semua halaman, Battery24, keadaan, store & adapter, AI, sensor, demo, tema malam, a11y, performa, test, urutan kerja). `AGENTS.md` ditambah daftar skill desain + aturan pasang.

- **File utama**: `DESIGN.md`, `FRONTEND.md`, `AGENTS.md`, `README.md`, `docs/DECISIONS.md`.

- **Masalah**: â€“

- **Next step**: Mulai frontend sesuai FRONTEND.md bagian 18 (token + AppShell â†’ Battery24 â†’ check-in/kopi/tugas â†’ Gimana kalau + preset + demo). Setup Supabase tetap perlu dilakukan.

### 2026-12-14 (H2) â€” Penguatan integration test seluruh 10 API route & middleware RBAC (Antigravity / Gemini)

- **Dikerjakan**: Menambahkan integration test untuk seluruh 10 route handler (`src/app/api/routes.test.ts`: 3 route `/api/ai/*`, `/api/cms/public` cache header, `/api/auth/demo` rate limit & cek role `demo_admin`, `/api/admin/cms/[resource]`, `/api/admin/logs` paginasi & filter, `/api/admin/users` penyamaran email & blokir self-demote, `/api/logs/daily` validasi 31 hari & `user_id` sesi, `/api/user/data` konfirmasi `"HAPUS"`) serta unit test `src/middleware.test.ts` (redirect `/admin` untuk publik/`user`, izinkan `demo_admin`/`admin`). Memperbarui catatan status per FR di checklist.

- **File utama**: `src/app/api/routes.test.ts`, `src/middleware.test.ts`, `docs/PROGRESS.md`.

- **Hasil uji**: `npx vitest run` lulus **107/107** (9 file test); `npx tsc --noEmit` lulus (0 error); `npm run lint` lulus (0 warning/error).

- **Masalah**: â€“

- **Next step**: Setup Supabase live & `.env.local`, generate `database.types.ts` (BACKEND.md 4.3), dan uji manual tabel 15 BACKEND.md.

### 2026-12-14 (H1) â€” F5 s/d F11 Implementasi penuh backend & keamanan (Antigravity / Gemini)

- **Dikerjakan**:

  - **F5**: Pipeline Hybrid AI (`src/lib/ai/pipeline.ts`) + 3 route `/api/ai/{schedule,insight,weekly-pattern}` dengan rate limit 429 (`Retry-After: 60`), validasi Zod 400, fallback lokal tanpa 5xx, dan logging `system_logs` tanpa teks bebas.

  - **F6**: `GET /api/cms/public` memakai `createAnonClient()` (RLS anon) dengan header `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`.

  - **F7**: Instal `@google/genai`, implementasi `src/lib/ai/prompts.ts` (instruksi sistem terpisah dari blok JSON `DATA_PENGGUNA`) & `src/lib/ai/gemini.ts` (structured output, suhu 0.4, timeout `ai_timeout_ms` via `AbortController`, deteksi `TIMEOUT`/`QUOTA`/`UPSTREAM_ERROR`), dihubungkan ke ketiga route AI + unit test mock.

  - **F8**: `src/lib/server/auth.ts` (`getSessionUser`, `requireRole`, `maskEmailForDemo`), `src/middleware.ts` (refresh sesi & proteksi `/admin`), `POST /api/auth/demo` (login juri di server + rate limit + audit).

  - **F9**: Endpoint admin `/api/admin/cms/[resource]` (whitelist 5 resource, validasi rentang `engine_constants`, invalidate cache, audit nama field saja), `/api/admin/logs` (filter & paginasi), `/api/admin/users` (samarkan email untuk `demo_admin`, blokir penurunan peran diri sendiri).

  - **F10**: `GET/POST /api/logs/daily` (last-write-wins berdasarkan `updated_at`, `user_id` selalu dari sesi) dan `DELETE /api/user/data` (konfirmasi `"HAPUS"`, tolak `demo_admin` dengan 403 `READ_ONLY`, hapus `tasks` â†’ `daily_logs` â†’ `profiles` â†’ `auth.admin.deleteUser` â†’ audit â†’ sign-out).

  - **F11**: Header keamanan (`Permissions-Policy`, `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) di `next.config.ts`, audit bundle produksi `.next/static` (0 temuan secret).

- **File utama**: `src/lib/ai/{pipeline,gemini,prompts}.ts`, `src/lib/ai/pipeline.test.ts`, `src/lib/server/{cms,auth,adminCms,dailyLogs,userData}.ts`, `src/lib/server/authAndData.test.ts`, `src/middleware.ts`, `src/app/api/**`, `next.config.ts`, `docs/DECISIONS.md`.

- **Hasil uji**: `npx vitest run` lulus **95/95** (7 file test); `npx tsc --noEmit` lulus (0 error); `npm run lint` lulus (0 warning/error); `npm run build` sukses (seluruh 10 route API + middleware terkompilasi); pemindaian `.next/static` menemukan **0** secret.

- **Catatan FR**: Belum ada FR yang dicentang di checklist karena kriteria penerimaan README bagian 7 memerlukan uji manual dengan Supabase live dan/atau integrasi UI frontend.

- **Masalah**: Next.js 16.5.1 menampilkan peringatan deprecate `middleware.ts` â†’ `proxy.ts` saat build (tetap berfungsi normal; dicatat di `docs/DECISIONS.md`).

- **Next step**: Jalankan `supabase/schema.sql`, isi `.env.local`, lakukan uji manual BACKEND.md 15, lalu integrasikan Frontend.

### 2026-12-14 (H1) â€” F4 Fallback lokal & `validateLogic` (Antigravity / Gemini)

- **Dikerjakan**: Implementasi `validateScheduleOutput` & `isAwakeWallHour` (`validate.ts`), serta 3 fungsi fallback lokal murni & deterministik (`fallback/schedule.ts`, `fallback/insight.ts` dengan salinan lokal 8 seed tips & proteksi placeholder `{x}`, `fallback/weeklyPattern.ts`). Mencatat keputusan `engineInput` opsional di `docs/DECISIONS.md`.

- **File utama**: `src/lib/ai/validate.ts`, `src/lib/ai/fallback/schedule.ts`, `src/lib/ai/fallback/insight.ts`, `src/lib/ai/fallback/weeklyPattern.ts`, `src/lib/ai/fallback.test.ts`, `docs/DECISIONS.md`.

- **Hasil uji**: `npx vitest run` lulus **80/80** (21 engine + 4 env + 13 utils + 11 schemas + 31 fallback/validate, termasuk seluruh 8 kasus `engine.fixture.json` dengan dan tanpa `engineInput`); `npx tsc --noEmit` lulus tanpa error.

- **Masalah**: â€“

- **Next step**: F5 â€” Pipeline AI tanpa Gemini (`src/lib/ai/pipeline.ts` + 3 route `/api/ai/*`).

### 2026-12-14 (H1) â€” F3 Skema Zod bersama klien/server & AI (Antigravity / Gemini)

- **Dikerjakan**: Membuat skema Zod dua sisi tanpa `server-only` untuk `daily_logs` (termasuk query rentang â‰¤ 31 hari, payload sync, dan konfirmasi `"HAPUS"`), `tasks`, 4 tabel CMS + `app_config` (termasuk validasi rentang `engine_constants` FR-38), query admin logs & patch role user, serta skema input/output + `responseSchema` JSON untuk ketiga endpoint AI (`/api/ai/schedule`, `/api/ai/insight`, `/api/ai/weekly-pattern`) lengkap dengan penolakan tag HTML pada teks output AI.

- **File utama**: `src/lib/schemas/dailyLog.ts`, `src/lib/schemas/task.ts`, `src/lib/schemas/cms.ts`, `src/lib/ai/schemas.ts`, `src/lib/schemas/schemas.test.ts`.

- **Hasil uji**: `npx vitest run` lulus **49/49** (21 engine + 4 env + 13 utils + 11 schemas); `npx tsc --noEmit` lulus tanpa error.

- **Masalah**: â€“

- **Next step**: F4 â€” Fallback lokal + `validateLogic` (`src/lib/ai/fallback/*`, `src/lib/ai/validate.ts`).

### 2026-12-14 (H1) â€” F2 Utilitas server (Antigravity / Gemini)

- **Dikerjakan**: Implementasi utilitas server dengan `import "server-only"`: format error seragam & batas body 100 KB (`errors.ts`), ekstraksi & hash IP SHA-256 deterministik (`ip.ts`), logging `system_logs` via service role dengan sanitasi kunci metadata terlarang dan `try/catch` anti-gagal (`log.ts`), pembacaan `app_config` dengan cache 60 detik + fallback bawaan (`config.ts`), serta rate limit per menit/IP & batas harian global WIB (`rateLimit.ts`).

- **File utama**: `src/lib/server/errors.ts`, `src/lib/server/ip.ts`, `src/lib/server/log.ts`, `src/lib/server/config.ts`, `src/lib/server/rateLimit.ts`, `src/lib/server/utils.test.ts`.

- **Hasil uji**: `npx vitest run` lulus **38/38** (21 engine + 4 env + 13 utils); `npx tsc --noEmit` lulus tanpa error.

- **Masalah**: â€“

- **Next step**: F3 â€” Skema Zod (`src/lib/schemas/{dailyLog,task,cms}.ts` dan `src/lib/ai/schemas.ts` + unit test).

### 2026-12-14 (H1) â€” F1 Fondasi Supabase & validasi env (Antigravity / Gemini)

- **Dikerjakan**: Instal `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `server-only`; implementasi validasi env server lazy berbasis Zod (`getServerEnv`, `hasGeminiConfig`) dengan `GEMINI_API_KEY` & `GEMINI_MODEL` opsional; pembuatan tiga Supabase client (`client.ts`, `server.ts` dengan `await cookies()`, `admin.ts` dengan `server-only`); alias `server-only` â†’ `empty.js` di `vitest.config.ts` agar unit test modul server berjalan di Vitest.

- **File utama**: `src/lib/server/env.ts`, `src/lib/server/env.test.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin.ts`, `vitest.config.ts`, `package.json`.

- **Hasil uji**: `npx vitest run` lulus **25/25** (21 engine + 4 env); `npx tsc --noEmit` lulus tanpa error.

- **Masalah**: â€“

- **Next step**: F2 â€” Utilitas server (`src/lib/server/{errors,ip,log,config,rateLimit}.ts`).

### 2026-12-14 (H1) â€” F0 Inisialisasi Next.js & konfigurasi Vitest (Antigravity / Gemini)

- **Dikerjakan**: Inisialisasi Next.js 16.5.1 (App Router, TypeScript, Tailwind CSS v4, ESLint, `src/`, alias `@/*`) melalui folder sementara lalu digabung tanpa menimpa file proyek yang sudah ada.

- **File utama**: `package.json`, `tsconfig.json`, `vitest.config.ts`, `next.config.ts`, `eslint.config.mjs`, `.gitignore`, `src/app/*`, `public/*`, `docs/DECISIONS.md`.

- **Hasil uji**: `npx vitest run` lulus **21/21** (`src/lib/engine/engine.test.ts`); `npm run build` sukses (kompilasi Turbopack + cek TypeScript + static pages bersih).

- **Masalah**: Tidak ada (hanya catatan: `next build` mengambil font Google `Geist` saat build sehingga butuh akses jaringan).

- **Next step**: F1 â€” instal `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `server-only`, lalu buat `src/lib/server/env.ts` dan `src/lib/supabase/{client,server,admin}.ts`.

### 2026-12-14 (H1) â€” Panduan backend & aturan AI netral tool

- Ditambah `BACKEND.md`: struktur folder, env, 3 jenis client Supabase, RBAC, kontrak semua endpoint, pipeline Hybrid AI, fallback, rate limit, logging, sync, hapus akun, keamanan, pengujian, urutan kerja H1â€“H5.

- Aturan AI dipindah ke `AGENTS.md`; `CLAUDE.md`, `GEMINI.md`, Copilot, dan Cursor rules hanya penunjuk.

- `.env.example` ditambah `GEMINI_MODEL`, `DEMO_JUDGE_EMAIL`, `DEMO_JUDGE_PASSWORD`.

- Keputusan baru dicatat di `docs/DECISIONS.md`.

- Next: tetap seperti "Status ringkas".

### 2026-12-14 (H1) â€” Scaffolding

- Dibuat struktur repo CircaDay berisi berkas pendamping Hari 1: `src/lib/engine/*`, `supabase/schema*.sql`, `tools/*`.

- PRD v2.1 ditulis ulang ke `README.md` (rumus direkonstruksi dari `engine_reference.py` karena di PDF berupa gambar).

- Diverifikasi: `python tools/engine_reference.py` cocok Tabel 8 (begadang bed 4,3 / S 70; What-If 17,6 / 85; ideal 60,9 / 95).

- Belum: Next.js, Supabase, deploy.

- Next: lihat "Status ringkas".

