# DECISIONS — catatan keputusan teknis

PRD v2.1 dibekukan. Setiap keputusan/perubahan setelahnya dicatat di sini (terbaru di atas).
Format: tanggal · keputusan · alasan · dampak.

---

### 2026-12-14 · Rekomendasi takaran & jam kafein harian di panel Kopi hari ini
- **Keputusan**: Menambahkan modul murni `src/lib/caffeinePlan.ts` (`recommendCaffeinePlan`) yang menghitung kisaran aman harian berdasarkan `caffeineSensitivity` (`tinggi` 120 mg, `normal` 200 mg, `rendah` 250 mg), waktu paruh efektif, jam tugas berat pertama, *circadian dip* sesuai `chronotype`, serta sisa kafein saat tidur `<= 50 mg`; lalu menampilkannya di `CaffeineSection.tsx` beserta tombol tambah cepat 1 klik dan menghapus pemakaian ikon `Zap` di komponen tersebut.
- **Alasan**: Pengguna meminta saran jumlah kafein harian dan jam minumnya agar tetap selaras dengan kurva baterai dan tidak mengganggu kesiapan tidur, tanpa mengubah rumus inti `src/lib/engine/engine.ts` maupun menambah klaim medis.
- **Dampak**: Panel **Kopi hari ini** di `/hari-ini` menampilkan progres takaran (`consumedMg / dailyMaxMg`), ringkasan waktu & takaran non-medis, dan hingga 2 tombol tambah cepat sesuai jam rekomendasi (`44px+`, tanpa hex literal).

### 2026-12-14 · Perbaikan siklus hidup kamera `/recovery`, filter log TFLite, & kalibrasi scan kelelahan
- **Keputusan**:
  1. Memperbaiki `RecoveryClient.tsx`: menghapus `phase` dari dependency `useEffect` cleanup sensor (memakai `phaseRef`), menambah fase `"loading"`, menurunkan interval deteksi kamera ke `60` ms, dan menambahkan overlay `<canvas>` titik landmark wajah (`--cell-segar`, tetap terlihat saat video disembunyikan).
  2. Menyaring log info C++/WASM MediaPipe (`INFO: Created TensorFlow Lite...`, `[IW]0000`) di `faceLandmarker.ts` agar tidak memicu Next.js Dev Overlay merah.
  3. Mengkalibrasi `computeFatigueFromFrames()` (histeresis kedipan `0.42/0.30`, PERCLOS kontinu untuk mata sayu, normalisasi `eyeSquint`/`browDown`/`jawOpen`, sampling `45` ms di `FatigueScanDialog.tsx`) dan menyelaraskan `extractHeadAngles()` dengan sumbu kamera depan (`r02`, `r12`, `r22`).
- **Alasan**: Kamera/mikrofon di `/recovery` sebelumnya langsung mati saat transisi ke `phase = "running"` karena cleanup `useEffect` ikut terpanggil; ambang biner `0.7` dan sampling `120` ms melewatkan kedipan & mata sayu sehingga skor lelah selalu rendah (`6`); serta log `INFO:` dari Emscripten dianggap error di mode dev.
- **Dampak**: Kamera `/recovery` terbuka normal untuk Peregangan Leher & Senam Mata, banner merah dev hilang, dan Indeks Kelelahan membedakan wajah segar (< 25) vs sayu/lelah (>= 35).

### 2026-12-14 · Aset lokal MediaPipe, fallback GPU→CPU, & perbaikan lirik horizontal
- **Keputusan**:
  1. Menambahkan skrip `tools/setup-mediapipe.mjs` (`npm run setup:mediapipe`) untuk menyalin 4 berkas WASM dari `@mediapipe/tasks-vision/wasm` dan mengunduh `face_landmarker.task` ke `public/mediapipe/`.
  2. Memusatkan pemuatan lazy di `src/lib/sensors/faceLandmarker.ts` (`createFaceLandmarker`, `waitForVideoElement`) dengan fallback otomatis `delegate: "GPU"` → `"CPU"` serta timestamp monotonik dan guard dimensi video (`videoWidth > 0`) di `FatigueScanDialog.tsx` dan `RecoveryClient.tsx`.
  3. Memperbaiki `isStepConditionMet()` (`src/lib/sensors/recoveryVerify.ts`) untuk `eyeLookOut` dan `eyeLookIn`: memakai `Math.max(left, right)` karena lirik horizontal bersifat konjugat (hanya satu mata ke luar/dalam saat melirik), sementara `eyeBlink`/`eyeLookUp` tetap dirata-rata bilateral.
  4. Melonggarkan CSP di `next.config.ts` (`connect-src 'self' blob: data: ...` dan `worker-src 'self' blob:`) agar WASM/WebGL/Worker MediaPipe tidak terblokir.
  5. Menambahkan `"public/mediapipe/**"` ke `globalIgnores` di `eslint.config.mjs` agar berkas vendor Emscripten MediaPipe tidak di-lint.
- **Alasan**: Kamera sebelumnya selalu jatuh ke mode manual karena `public/mediapipe/` belum terisi, GPU delegate gagal pada sebagian driver/browser, dan lirik kiri/kanan pada Senam Mata 20-20-20 tidak pernah mencapai rata-rata 0,5 secara bersamaan.
- **Dampak**: Fitur kamera FR-11, FR-12, FR-13, dan `?debug=1` siap diuji langsung di browser (`http://localhost:3000/hari-ini` dan `/recovery`).

### 2026-12-14 · Guard non-medis pada prompt & validator output AI (`MEDICAL_CLAIM_DETECTED`)
- **Keputusan**: Memperketat `BASE_SAFETY_RULES` di `src/lib/ai/prompts.ts` (melarang diagnosis, penyebutan/kesimpulan gangguan medis maupun psikiatris, serta anjuran obat/suplemen/dosis/terapi klinis; memandu respons netral jika jurnal berisi keluhan berat) dan menambahkan validator rekursif `validateNoMedicalClaim()` (`src/lib/ai/validate.ts`) ke `runAiEndpoint()` (`src/lib/ai/pipeline.ts`).
- **Alasan**: Mencegah model Gemini kelepasan memberi diagnosis atau saran obat walau output-nya lolos skema JSON Zod, sekaligus menjaga batas klaim kesehatan PRD 1.5 & 2.2 secara deterministik di server.
- **Dampak**: Ketiga endpoint AI (`/api/ai/schedule`, `/api/ai/insight`, `/api/ai/weekly-pattern`) otomatis jatuh ke fallback lokal (`FALLBACK_LOCAL`, `reason: INVALID_OUTPUT`, `rule: MEDICAL_CLAIM_DETECTED`) bila output mengandung klaim medis, tanpa mengembalikan 5xx dan tanpa mencatat teks bebas ke `system_logs`.

### 2026-12-14 · DESIGN.md v2: arah "panggung instrumen", grid 12 kolom, kepribadian gerak
- **Keputusan**: DESIGN.md ditulis ulang menjadi v2. (1) Data energi utama tampil di **panggung gelap** `stage` di atas halaman terang (arah B, dipilih dari dua mockup A/B). (2) Token baru: `stage`, `stage-well`, `stage-line`, `on-stage`, `on-stage-2`, `focus-stage`, `sheen`, `stage-edge`, dan **ramp panggung** `stage-segar/cukup/lelah/tidur` (terang = energi; Kehabisan = `accent`). Ramp terang lama tetap untuk permukaan putih. (3) Angka panggung 104/64px, tokoh lebih besar dengan 8 ekspresi. (4) Grid 12 kolom wajib, pembagian kolom terbatas, aturan kerapian A1–A12, jarak antar bagian 96/64px. (5) Kepribadian gerak "Gerak hidup": pegas `snap/bouncy/soft`, katalog momen M1–M20, rangkaian pembuka per halaman; tokoh berkedip (M10) dan bernapas (M11) menjadi pengecualian aturan "tidak ada animasi berulang". (6) Daftar "maksimal tiap halaman" dan 20 polesan tingkat desainer. (7) G2 wajib rekaman video/GIF untuk setiap momen gerak.
- **Alasan**: UI v1 dinilai biasa, kaku, tidak modern, berantakan, dan kurang interaktif; target tim juara 1 termasuk Best Visual Aesthetics. Panggung gelap memberi satu titik fokus kuat dan membuat warna zona menyala tanpa glow; ramp pastel lama terbalik secara intuitif di latar gelap.
- **Dampak**: Pekerjaan E1 (Battery24, Character, token di `globals.css`) perlu diperbarui ke v2 sebelum E2. FRONTEND.md disinkronkan (bagian 2, 3 no. 11, 8.0, 8.1, 9.1, 20.2, 20.3). Arah bisa dikembalikan ke A (instrumen terang) dengan mengganti token panggung, tanpa mengubah struktur.

### 2026-12-14 · Epic E1: penanda garis waktu (`PhoneOff`), clamp navigasi sel, & `@layer base`
- **Keputusan**:
  1. Ikon penanda `HP off` di `BatteryTimeline.tsx` memakai `PhoneOff` dari `lucide-react` (stroke 1,75) karena `SmartphoneOff` tidak diekspor pada versi `lucide-react` terpasang; membedakannya secara jelas dari `Moon` yang dipakai untuk penanda `Tidur`.
  2. Navigasi keyboard `ArrowLeft`/`ArrowRight` pada 24 sel `Battery24` dijepit (*clamp*) di `0..23` (bukan *wrap* 23 → 0) agar selaras dengan urutan waktu linear bangun → tidur.
  3. Aturan `p { text-wrap: pretty; }` di `src/app/globals.css` dibungkus `@layer base` agar tidak menimpa utilitas Tailwind v4 `.truncate` (`white-space: nowrap`).
  4. Memisahkan gaya tombol teks `.btn-text-clean` (garis bawah hanya saat hover desktop / `:focus-visible`, sesuai DESIGN.md 8) dari tautan berjalan `.link-clean` (garis bawah 1px permanen, 2px saat hover).
  5. Halaman uji sementara `/dev/baterai` dibuat untuk verifikasi visual G2/G3 Epic E1 dan dijadwalkan dihapus di E8.
- **Alasan**: Menjaga konsistensi satu set ikon Lucide, ketelitian geometri garis waktu K9, serta memperbaiki temuan nyata dari inspeksi screenshot Putaran 1.
- **Dampak**: Seluruh komponen fondasi & `Battery24` siap dipakai langsung oleh E2 (`/hari-ini`) dan E3 (`/`).

### 2026-12-14 · Detail implementasi FE6–FE11 (OG image, jsdom test, audit web-design-guidelines)
- **Keputusan**:
  1. `src/app/opengraph-image.tsx` memakai nilai hex token `DESIGN.md` secara eksplisit karena Satori (`next/og`) tidak mengevaluasi CSS custom properties (`var(--...)`); aturan tanpa hex tetap dipatuhi 100% di seluruh `src/components/**`.
  2. `src/app/layout.tsx` menyetel `metadataBase` dari `process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"` agar URL Open Graph terselesaikan bersih tanpa peringatan build.
  3. Tes komponen React di `src/components/components.test.tsx` memakai `@testing-library/react` + `jsdom` dengan assertion Vitest bawaan tanpa `@testing-library/jest-dom@8` (karena `@testing-library/jest-dom@8` mensyaratkan Vitest ≥ 5 sementara proyek memakai Vitest v3).
  4. Menambahkan `color-scheme: light / dark`, `touch-action: manipulation` pada kontrol interaktif, serta `overscroll-behavior: none` untuk `@media (pointer: fine)` di `src/app/globals.css` dari audit `web-design-guidelines`.
- **Alasan**: Menjaga build & tes hijau bersih di Next.js 16 + Vitest 3 serta mematuhi panduan aksesibilitas dan interaksi browser modern.
- **Dampak**: 124/124 tes lulus, `next build` 22/22 rute tanpa peringatan `metadataBase`, dan audit anti-slop bersih.

### 2026-12-14 · Detail implementasi frontend (skrip tema, prerender Cache Components, ESLint)
- **Keputusan**:
  1. Skrip tema gelap blocking di `<head>` (`FRONTEND.md` 4 no. 3 & 14) dimuat dari file statis `public/theme-init.js` via `<script src="/theme-init.js" />` agar tidak memakai `dangerouslySetInnerHTML` (aturan keras `AGENTS.md`).
  2. Tanggal WIB harian di komponen klien dibaca lewat hook `useTodayIsoWib()` berbasis `useSyncExternalStore` (`src/lib/hooks/useClientClock.ts`) agar prerender Next.js 16 `cacheComponents` tidak gagal akibat `new Date()` saat SSR.
  3. Menambahkan `.agents/**` ke `globalIgnores` di `eslint.config.mjs` agar skrip internal skill desain pihak ketiga tidak ikut di-lint.
  4. Ikon penanda HP off di `Battery24` memakai `Moon` dari `lucide-react` (karena `SmartphoneOff` tidak diekspor pada versi `lucide-react` terpasang; `Moon` termasuk daftar ikon `DESIGN.md` bagian 6).
- **Alasan**: Memenuhi aturan keras tanpa `dangerouslySetInnerHTML`, menjaga `npm run build` dan `npm run lint` bersih 100%, serta menjaga token & ikon sesuai `DESIGN.md`.
- **Dampak**: Seluruh halaman frontend + 10 API route lulus `next build`, `tsc --noEmit`, `eslint`, dan 115/115 Vitest.

### 2026-12-14 · Komposisi & alur kerja UI per epic
- **Keputusan**: (1) Aturan komposisi K1–K10 wajib untuk semua halaman (FRONTEND.md 7). (2) Nilai berwaktu (kopi, HP off, tidur siang) diubah dengan **menyeret penanda di garis waktu baterai**; penanda adalah `role="slider"`, sehingga FR-22 "tiga slider" tetap terpenuhi. (3) Check-in di `/hari-ini` berupa **kalimat isian** dengan nilai yang bisa diketuk; sheet lengkap tetap ada ("Ubah semua"). (4) Pekerjaan UI dilakukan per epic E1–E8 dengan gerbang G0–G4 (FRONTEND.md 20).
- **Alasan**: Review versi pertama: patuh token tetapi terasa seperti dokumen/dashboard; agent menyelesaikan semua fase dalam ±70 menit tanpa audit nyata. Penilaian UI/UX 25% menuntut komposisi dan interaksi yang kuat.
- **Dampak**: Landing dan `/hari-ini` dibangun ulang; halaman lain disesuaikan saat epicnya. Prompt all-in-one tidak dipakai lagi.

### 2026-12-14 · Landing page di `/`, simulator pindah ke `/hari-ini` (menyimpang dari README 12.1)
- **Keputusan**: `/` menjadi landing page dengan hero berisi baterai 24 sel yang hidup (mesin asli + satu slider kopi). Simulator pindah ke `/hari-ini`. Pengunjung yang sudah pernah membuka simulator (cookie `cd_seen=1`) dialihkan dari `/` ke `/hari-ini` oleh middleware. Rincian di FRONTEND.md 8.0 dan bagian 7.
- **Alasan**: Permintaan pengguna (tim) untuk landing page yang kuat secara visual (penilaian UI/UX 25% + Best Visual Aesthetics). Hero interaktif menjaga tujuan README 12.2: juri tetap langsung mencoba simulasi tanpa login, tanpa harus klik dulu.
- **Dampak**: Skenario demo 0:00 menjadi "buka URL → geser slider kopi di hero → Buka simulator". Tautan internal "Hari ini" menuju `/hari-ini`. `middleware.ts` (BE) perlu aturan pengalihan `/` → `/hari-ini` berbasis cookie; matcher middleware harus mencakup `/`.

### 2026-12-14 · Edit akun: nama panggilan & ubah kata sandi (tambahan di luar PRD)
- **Keputusan**: Panel "Akun" di `/settings` mendapat edit nama panggilan (`profiles.full_name`, kolom sudah ada) dan ubah kata sandi (`supabase.auth.updateUser` dari browser, verifikasi kata sandi lama lewat `signInWithPassword`). Tidak ada ganti email, foto profil, atau halaman `/profile`. Rincian di FRONTEND.md 8.6.1.
- **Alasan**: Pengguna yang login butuh kontrol dasar atas akunnya; tanpa perubahan schema dan tanpa endpoint baru. Ganti email ditolak karena konfirmasi email dimatikan (FR-02) dan menambah alur rawan error.
- **Dampak**: (1) `src/lib/schemas/account.ts` baru (klien). (2) **BE**: `POST /api/auth/demo` harus mengembalikan kata sandi & `full_name` akun juri ke nilai env sebelum login, karena juri bisa memanggil `updateUser` dari DevTools. (3) Supabase Auth: minimum password length = 8.

### 2026-12-14 · Arah desain dikunci (DESIGN.md & FRONTEND.md)
- **Keputusan**:
  1. Konsep visual: satu **baterai mendatar 24 sel** (satu sel per jam) + tokoh baterai bergaris sederhana sebagai identitas. Dipilih setelah 3 putaran Stitch; arah "dashboard", maskot stiker, cuaca, dan pastel warna-warni ditolak (terlalu kaku / slop / terlalu ramai).
  2. Warna: hijau bertingkat untuk zona + coral pucat `cell-habis #F6C9BC` untuk Kritis; `accent-text #B34A30` (bukan `#C4553A` dari Stitch yang hanya 4,1:1).
  3. Pembatas antar bagian: pita hero `band #E7F0EC` + panel putih satu tingkat + garis antar baris (permintaan pengguna: tampilan Stitch terasa tanpa batas). Panel tidak boleh bersarang.
  3b. Semua abu satu keluarga hue (±150–160°): `ink #1F2E29`, `ink-2 #546962` (sebelumnya `#1F2A2E` / `#56656B` berhue 196°), sesuai poles poin 4 FRONTEND.md 5.1.
  3c. Tekstur latar: hanya lanskap bukit satu hue (SVG) di penutup landing, /auth, 404, OG. Grid titik di pita hero **dihapus** (14 Des, permintaan pengguna: mengganggu). Noise, grain, halftone, foto buram ditolak (DESIGN.md 4.2).
  4. Font Gabarito (judul/angka) + Lexend (teks), via `next/font`.
  5. Label zona di UI: Segar / Cukup / Mulai lelah / Kehabisan / Tidur; kode & API tetap Puncak/Stabil/Rendah/Kritis. Istilah PRD lain diterjemahkan (DESIGN.md bagian 9).
  6. Mode What-If ("Gimana kalau"): headline ikut berganti ke hasil simulasi (mis. "Kalau kopi jam 1 siang, energimu jadi 18% saat tidur"), sel yang membaik bergaris putus-putus, tiga slider PRD 4.10 tampil langsung.
  7. Skill desain: Impeccable, UI UX Pro Max, vercel-react-best-practices, web-design-guidelines, unslop (daftar & cara pasang di AGENTS.md). Anthropic frontend-design tidak dipakai karena Impeccable sudah membangun di atasnya.
- **Penyimpangan dari PRD**: FR-41 "badge" ditampilkan sebagai teks status diam di footer (`Saran: AI aktif / saran lokal`), dan label "Fallback" (FR-28) ditampilkan sebagai "Saran lokal". Artinya sama; uji penerimaan membaca label baru ini.
- **Alasan**: Penilaian UI/UX 25% + penghargaan estetika; target semua umur; rulebook melarang template; hindari ciri AI slop.
- **Dampak**: Frontend mengikuti DESIGN.md (tampilan) dan FRONTEND.md (perilaku & halaman). Hasil Stitch hanya acuan, tidak masuk repo.

### 2026-12-14 · Detail implementasi backend F6–F11 (anon client publik, middleware, CSP)
- **Keputusan**:
  1. Menambahkan `createAnonClient()` (tanpa cookie, `persistSession: false`) di `src/lib/supabase/server.ts` khusus untuk `GET /api/cms/public` dan pembacaan template `cms_energy_tips`, agar RLS anon selalu berlaku dan respons ber-cache CDN (`Cache-Control: public, s-maxage=60, stale-while-revalidate=300`) tidak terpengaruh cookie sesi admin.
  2. Mempertahankan `src/middleware.ts` sesuai spesifikasi `BACKEND.md` bagian 2 & 5 (Next.js 16.5.1 memberi peringatan deprecate ke `proxy.ts`, tetapi tetap mendukung dan mengompilasinya).
  3. Header CSP di `next.config.ts` menambahkan `wss://*.supabase.co` di `connect-src`, `style-src 'self' 'unsafe-inline'`, `font-src 'self' data:`, dan `'unsafe-inline'` di `script-src` (ditambah `'unsafe-eval'` khusus saat `NODE_ENV=development`) untuk kompatibilitas hidrasi Next.js App Router, Tailwind, dan MediaPipe WASM.
- **Alasan**: Mencegah kebocoran data CMS nonaktif lewat CDN cache, mematuhi struktur dokumen backend, dan memastikan aplikasi Next.js + MediaPipe berjalan mulus di produksi dengan proteksi CSP & `Permissions-Policy`.
- **Dampak**: Jika tim ingin menghilangkan peringatan deprecate Next.js 16 di kemudian hari, `src/middleware.ts` dapat dimigrasi ke `src/proxy.ts` via `npx @next/codemod@canary middleware-to-proxy`.

### 2026-12-14 · Fallback `schedule` mendukung `engineInput` opsional (F4)
- **Keputusan**: Body `POST /api/ai/schedule` menerima field opsional `engineInput` (divalidasi dengan `engineInputSchema`). Jika disertakan, `fallbackSchedule()` memanggil `simulate()` dari `src/lib/engine/engine.ts` untuk menghitung ulang kurva setelah tiap penempatan tugas; jika tidak disertakan, fallback mengestimasi perubahan kurva langsung dari `energyProfile.curve` menggunakan bobot `w_tugas`.
- **Alasan**: Memenuhi catatan BACKEND.md bagian 9 agar fallback tetap akurat memakai mesin energi saat `engineInput` tersedia, namun tetap kompatibel penuh dengan kontrak minimal PRD 8.2 tanpa `engineInput`.
- **Dampak**: Klien boleh mengirim hanya kontrak minimal PRD 8.2 atau menyertakan `engineInput` untuk simulasi ulang presisi. Kedua jalur diuji di `src/lib/ai/fallback.test.ts` untuk seluruh kasus `engine.fixture.json`.

### 2026-12-14 · Setup Next.js 16 & konvensi fondasi backend (F0–F1)
- **Keputusan**:
  1. Menggunakan Next.js 16.5.1 (App Router, TypeScript, Tailwind CSS v4, ESLint, `src/`, alias `@/*`) dengan `vitest.config.ts` (alias `@/*`, `environment: "node"`).
  2. API `cookies()` dari `next/headers` dipanggil asinkron (`await cookies()`), sesuai Next.js 15+/16.
  3. Client Supabase sementara dibuat tanpa generic `<Database>` (tanpa tipe manual), disertai komentar `TODO` untuk memasang `database.types.ts` hasil `npx supabase gen types typescript` (BACKEND.md 4.3).
  4. Validasi env di `src/lib/server/env.ts` bersifat lazy via `getServerEnv()` dengan cache setelah panggilan pertama. Wajib saat dipakai: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`. Opsional: `GEMINI_API_KEY`, `GEMINI_MODEL` (kosong = jalur fallback `NO_API_KEY`), `DEMO_JUDGE_EMAIL`, `DEMO_JUDGE_PASSWORD` (dicek di `/api/auth/demo`). Browser client membaca `process.env.NEXT_PUBLIC_*` secara literal agar disisipkan Next.js ke bundle klien.
- **Alasan**: Menjaga `npx vitest run` dan `next build` tidak crash tanpa `.env.local`, memastikan kompatibilitas Next.js terbaru, dan menghindari duplikasi tipe DB manual yang cepat usang.
- **Dampak**: Semua kode server memakai `getServerEnv()` dan `await cookies()`; browser client tidak pernah mengimpor `src/lib/server/env.ts`.

### 2026-12-14 · Aturan AI netral tool: `AGENTS.md` sebagai sumber tunggal
- **Keputusan**: Aturan untuk AI assistant ditulis di `AGENTS.md`. `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`,
  dan `.cursor/rules/circaday.mdc` hanya penunjuk ke sana.
- **Alasan**: Tim memakai berbagai AI. `AGENTS.md` adalah konvensi lintas tool; aturan tidak terduplikasi dan tidak saling bertentangan.
- **Dampak**: Ubah aturan hanya di `AGENTS.md`. Untuk AI berbasis chat (web), lampirkan `AGENTS.md` + `docs/PROGRESS.md` di awal percakapan.

### 2026-12-14 · Keputusan backend tambahan (detail di BACKEND.md)
- **Login juri lewat server** (`POST /api/auth/demo`, kredensial di env `DEMO_JUDGE_*`) — agar password juri tidak ada di bundle klien. Endpoint ini tidak ada di tabel API PRD.
- **Batas harian global AI tercapai → fallback** (`reason: DAILY_CAP`), bukan 429. 429 hanya untuk batas per IP per menit.
- **CRUD `tasks` setelah login langsung via browser client** (RLS `tasks_owner`), tanpa endpoint tugas tersendiri; sinkronisasi massal tetap lewat `POST /api/logs/daily`.
- **Nama model Gemini dari env `GEMINI_MODEL`**, tidak di-hardcode.
- **Hapus akun ditolak untuk `demo_admin`** agar akun juri tidak hilang saat penjurian.

### 2026-12-14 · Engine acuan = versi kickoff (`tools/engine_reference.py`)
- **Keputusan**: Ada dua varian Python (`engine (1).py` di Downloads dan `kickoff/tools/engine_reference.py`). Dipakai versi kickoff.
- **Alasan**: Versi kickoff yang dipakai untuk membuat `engine.fixture.json` dan identik baris-per-baris dengan `engine.ts`
  (faktor layar tidak dikali `frac`, faktor lain dikali `frac`). Varian lain setara secara matematis, beda hanya cara menulis.
- **Dampak**: Tidak ada; fixture dan test tetap valid.

### 2026-12-14 · Memori proyek berbasis file di repo
- **Keputusan**: Konteks lintas sesi disimpan di `AGENTS.md` (aturan), `docs/PROGRESS.md` (status & log), dan file ini.
- **Alasan**: Ikut ter-commit ke git, bisa dibaca semua anggota tim dan semua AI tool, tanpa dependensi tambahan.
- **Dampak**: Setiap sesi kerja diakhiri dengan update PROGRESS.md.
