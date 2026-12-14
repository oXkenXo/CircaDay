# DECISIONS — catatan keputusan teknis

PRD v2.1 dibekukan. Setiap keputusan/perubahan setelahnya dicatat di sini (terbaru di atas).
Format: tanggal · keputusan · alasan · dampak.

---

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
  3c. Tekstur latar: hanya grid titik di pita hero + lanskap bukit satu hue (SVG) di /auth, 404, OG. Noise, grain, halftone, foto buram ditolak (DESIGN.md 4.2).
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
