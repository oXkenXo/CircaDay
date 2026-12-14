# PROGRESS — memori proyek CircaDay

Diperbarui di akhir setiap sesi kerja (manusia atau AI). Urutan: status ringkas → checklist FR → log harian (terbaru di atas).

## Status ringkas
- **Hari ini**: H1–H2 (14 Des 2026)
- **Fase**: Seluruh backend F0–F11 + integration test 10/10 API route & middleware selesai (`npx vitest run` 107/107, `tsc --noEmit` bersih, `eslint` bersih, `npm run build` sukses, 0 secret di `.next/static`)
- **Next step**: Setup Supabase (`schema.sql`, matikan Confirm email, buat akun admin & `demo_admin`, isi `.env.local`), generate `database.types.ts`, jalankan uji manual BACKEND.md 15; lalu serahkan ke tim/sesi Frontend & ML
- **Blocker**: –

## Checklist FR (centang = lulus kriteria penerimaan README bagian 7)

### P0
- [ ] FR-01 Mode Tamu (H1)
- [ ] FR-02 Registrasi & Login (H3) — client Supabase siap, halaman `/auth` & uji Supabase belum
- [ ] FR-03 RBAC (H3) — middleware + `requireRole` + RLS siap, halaman `/admin` & uji RLS belum
- [ ] FR-04 Akun Demo Juri (H3) — `POST /api/auth/demo` + proteksi `READ_ONLY` siap, tombol UI & uji live belum
- [ ] FR-05 Check-in Rutinitas (H1) — skema Zod siap, form UI belum
- [ ] FR-06 Pencatat Kafein (H1) — skema Zod & seed CMS siap, UI belum
- [ ] FR-07 Manajemen Tugas (H1) — skema Zod siap, UI belum
- [ ] FR-10 Modal Izin Transparan (H2)
- [ ] FR-11 Scan Kelelahan 10 Detik (H2)
- [ ] FR-13 Pemulihan Terpandu 30 Detik (H2)
- [ ] FR-14 Cek Kebisingan 5 Detik (H2)
- [ ] FR-15 Mode Tanpa Sensor (H2)
- [ ] FR-20 Grafik Baterai 24 Jam (H1) — engine + test sudah ada, grafik belum
- [ ] FR-21 Zona, Batas Kopi, Skor Tidur (H1)
- [ ] FR-22 Simulator What-If (H1) — `applyWhatIf` sudah ada, UI belum
- [ ] FR-23 Preset Skenario 1-Klik (H1) — seed + `GET /api/cms/public` siap, UI belum
- [ ] FR-25 AI Auto-Scheduler (H3) — `POST /api/ai/schedule` + fallback + test siap, UI belum
- [ ] FR-26 AI Sintesis Multimodal (H3) — `POST /api/ai/insight` + fallback + test siap, UI belum
- [ ] FR-28 Fallback Lokal Otomatis (H3) — 3 fallback + pipeline + test siap, UI badge & uji live belum
- [ ] FR-29 Gateway AI Aman (H3) — rate limit 429, Zod, server-only, 0 secret di bundle siap, uji live belum
- [ ] FR-31 Dashboard Analitik 7 Hari (H3)
- [ ] FR-32 Mode Demo 1-Klik & Reset (H1)
- [ ] FR-37 Wellbeing CMS (H3) — `GET /api/cms/public` + `/api/admin/cms/[resource]` siap, UI admin belum
- [ ] FR-39 Log Telemetri AI (H3) — `logAi()` + `GET /api/admin/logs` siap, UI tabel admin belum
- [ ] FR-41 Badge Status Sistem (H4)
- [ ] FR-42 Kontrol Hapus Data (H3) — `DELETE /api/user/data` siap, UI `/settings` & uji live belum
- [ ] FR-43 Disclaimer & Halaman Privasi (H4)

### P1
- [ ] FR-08 Micro-Journal (Zod siap) · [ ] FR-09 Profil Biologis · [ ] FR-12 Overlay Landmark · [ ] FR-16 Latihan Napas
- [ ] FR-17 Ambient Sound · [ ] FR-19 Panel Debug · [ ] FR-24 Rincian Faktor · [ ] FR-27 Pola Mingguan (API + fallback siap)
- [ ] FR-30 Riwayat & Arsip (API siap) · [ ] FR-33 Ekspor CSV · [ ] FR-38 Konstanta Mesin (API + validasi siap) · [ ] FR-45 Cloud Sync (API last-write-wins siap)

### P2
- [ ] FR-18 Dikte Suara · [ ] FR-34 Ekspor PDF · [ ] FR-35 Tema Adaptif · [ ] FR-36 Notifikasi · [ ] FR-40 Audit Log & Users (API siap) · [ ] FR-44 PWA

## Log harian

### 2026-12-14 (H2) — Arah desain dikunci; DESIGN.md & FRONTEND.md ditulis (Claude)
- **Dikerjakan**: Eksplorasi desain lewat 3 putaran Stitch, lalu dikunci. Ditulis `DESIGN.md` (token warna siang/malam + kontras WCAG, tipografi Gabarito/Lexend, bentuk, pembatas pita hero + panel, tokoh baterai, komponen, bahasa & kamus istilah) dan `FRONTEND.md` (20 aturan animasi, 20 indikator slop, 10 aturan UI, 20 tips, prinsip psikologi pakai/larang, desain semua halaman, Battery24, keadaan, store & adapter, AI, sensor, demo, tema malam, a11y, performa, test, urutan kerja). `AGENTS.md` ditambah daftar skill desain + aturan pasang.
- **File utama**: `DESIGN.md`, `FRONTEND.md`, `AGENTS.md`, `README.md`, `docs/DECISIONS.md`.
- **Masalah**: –
- **Next step**: Mulai frontend sesuai FRONTEND.md bagian 18 (token + AppShell → Battery24 → check-in/kopi/tugas → Gimana kalau + preset + demo). Setup Supabase tetap perlu dilakukan.

### 2026-12-14 (H2) — Penguatan integration test seluruh 10 API route & middleware RBAC (Antigravity / Gemini)
- **Dikerjakan**: Menambahkan integration test untuk seluruh 10 route handler (`src/app/api/routes.test.ts`: 3 route `/api/ai/*`, `/api/cms/public` cache header, `/api/auth/demo` rate limit & cek role `demo_admin`, `/api/admin/cms/[resource]`, `/api/admin/logs` paginasi & filter, `/api/admin/users` penyamaran email & blokir self-demote, `/api/logs/daily` validasi 31 hari & `user_id` sesi, `/api/user/data` konfirmasi `"HAPUS"`) serta unit test `src/middleware.test.ts` (redirect `/admin` untuk publik/`user`, izinkan `demo_admin`/`admin`). Memperbarui catatan status per FR di checklist.
- **File utama**: `src/app/api/routes.test.ts`, `src/middleware.test.ts`, `docs/PROGRESS.md`.
- **Hasil uji**: `npx vitest run` lulus **107/107** (9 file test); `npx tsc --noEmit` lulus (0 error); `npm run lint` lulus (0 warning/error).
- **Masalah**: –
- **Next step**: Setup Supabase live & `.env.local`, generate `database.types.ts` (BACKEND.md 4.3), dan uji manual tabel 15 BACKEND.md.

### 2026-12-14 (H1) — F5 s/d F11 Implementasi penuh backend & keamanan (Antigravity / Gemini)
- **Dikerjakan**:
  - **F5**: Pipeline Hybrid AI (`src/lib/ai/pipeline.ts`) + 3 route `/api/ai/{schedule,insight,weekly-pattern}` dengan rate limit 429 (`Retry-After: 60`), validasi Zod 400, fallback lokal tanpa 5xx, dan logging `system_logs` tanpa teks bebas.
  - **F6**: `GET /api/cms/public` memakai `createAnonClient()` (RLS anon) dengan header `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`.
  - **F7**: Instal `@google/genai`, implementasi `src/lib/ai/prompts.ts` (instruksi sistem terpisah dari blok JSON `DATA_PENGGUNA`) & `src/lib/ai/gemini.ts` (structured output, suhu 0.4, timeout `ai_timeout_ms` via `AbortController`, deteksi `TIMEOUT`/`QUOTA`/`UPSTREAM_ERROR`), dihubungkan ke ketiga route AI + unit test mock.
  - **F8**: `src/lib/server/auth.ts` (`getSessionUser`, `requireRole`, `maskEmailForDemo`), `src/middleware.ts` (refresh sesi & proteksi `/admin`), `POST /api/auth/demo` (login juri di server + rate limit + audit).
  - **F9**: Endpoint admin `/api/admin/cms/[resource]` (whitelist 5 resource, validasi rentang `engine_constants`, invalidate cache, audit nama field saja), `/api/admin/logs` (filter & paginasi), `/api/admin/users` (samarkan email untuk `demo_admin`, blokir penurunan peran diri sendiri).
  - **F10**: `GET/POST /api/logs/daily` (last-write-wins berdasarkan `updated_at`, `user_id` selalu dari sesi) dan `DELETE /api/user/data` (konfirmasi `"HAPUS"`, tolak `demo_admin` dengan 403 `READ_ONLY`, hapus `tasks` → `daily_logs` → `profiles` → `auth.admin.deleteUser` → audit → sign-out).
  - **F11**: Header keamanan (`Permissions-Policy`, `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) di `next.config.ts`, audit bundle produksi `.next/static` (0 temuan secret).
- **File utama**: `src/lib/ai/{pipeline,gemini,prompts}.ts`, `src/lib/ai/pipeline.test.ts`, `src/lib/server/{cms,auth,adminCms,dailyLogs,userData}.ts`, `src/lib/server/authAndData.test.ts`, `src/middleware.ts`, `src/app/api/**`, `next.config.ts`, `docs/DECISIONS.md`.
- **Hasil uji**: `npx vitest run` lulus **95/95** (7 file test); `npx tsc --noEmit` lulus (0 error); `npm run lint` lulus (0 warning/error); `npm run build` sukses (seluruh 10 route API + middleware terkompilasi); pemindaian `.next/static` menemukan **0** secret.
- **Catatan FR**: Belum ada FR yang dicentang di checklist karena kriteria penerimaan README bagian 7 memerlukan uji manual dengan Supabase live dan/atau integrasi UI frontend.
- **Masalah**: Next.js 16.5.1 menampilkan peringatan deprecate `middleware.ts` → `proxy.ts` saat build (tetap berfungsi normal; dicatat di `docs/DECISIONS.md`).
- **Next step**: Jalankan `supabase/schema.sql`, isi `.env.local`, lakukan uji manual BACKEND.md 15, lalu integrasikan Frontend.

### 2026-12-14 (H1) — F4 Fallback lokal & `validateLogic` (Antigravity / Gemini)
- **Dikerjakan**: Implementasi `validateScheduleOutput` & `isAwakeWallHour` (`validate.ts`), serta 3 fungsi fallback lokal murni & deterministik (`fallback/schedule.ts`, `fallback/insight.ts` dengan salinan lokal 8 seed tips & proteksi placeholder `{x}`, `fallback/weeklyPattern.ts`). Mencatat keputusan `engineInput` opsional di `docs/DECISIONS.md`.
- **File utama**: `src/lib/ai/validate.ts`, `src/lib/ai/fallback/schedule.ts`, `src/lib/ai/fallback/insight.ts`, `src/lib/ai/fallback/weeklyPattern.ts`, `src/lib/ai/fallback.test.ts`, `docs/DECISIONS.md`.
- **Hasil uji**: `npx vitest run` lulus **80/80** (21 engine + 4 env + 13 utils + 11 schemas + 31 fallback/validate, termasuk seluruh 8 kasus `engine.fixture.json` dengan dan tanpa `engineInput`); `npx tsc --noEmit` lulus tanpa error.
- **Masalah**: –
- **Next step**: F5 — Pipeline AI tanpa Gemini (`src/lib/ai/pipeline.ts` + 3 route `/api/ai/*`).

### 2026-12-14 (H1) — F3 Skema Zod bersama klien/server & AI (Antigravity / Gemini)
- **Dikerjakan**: Membuat skema Zod dua sisi tanpa `server-only` untuk `daily_logs` (termasuk query rentang ≤ 31 hari, payload sync, dan konfirmasi `"HAPUS"`), `tasks`, 4 tabel CMS + `app_config` (termasuk validasi rentang `engine_constants` FR-38), query admin logs & patch role user, serta skema input/output + `responseSchema` JSON untuk ketiga endpoint AI (`/api/ai/schedule`, `/api/ai/insight`, `/api/ai/weekly-pattern`) lengkap dengan penolakan tag HTML pada teks output AI.
- **File utama**: `src/lib/schemas/dailyLog.ts`, `src/lib/schemas/task.ts`, `src/lib/schemas/cms.ts`, `src/lib/ai/schemas.ts`, `src/lib/schemas/schemas.test.ts`.
- **Hasil uji**: `npx vitest run` lulus **49/49** (21 engine + 4 env + 13 utils + 11 schemas); `npx tsc --noEmit` lulus tanpa error.
- **Masalah**: –
- **Next step**: F4 — Fallback lokal + `validateLogic` (`src/lib/ai/fallback/*`, `src/lib/ai/validate.ts`).

### 2026-12-14 (H1) — F2 Utilitas server (Antigravity / Gemini)
- **Dikerjakan**: Implementasi utilitas server dengan `import "server-only"`: format error seragam & batas body 100 KB (`errors.ts`), ekstraksi & hash IP SHA-256 deterministik (`ip.ts`), logging `system_logs` via service role dengan sanitasi kunci metadata terlarang dan `try/catch` anti-gagal (`log.ts`), pembacaan `app_config` dengan cache 60 detik + fallback bawaan (`config.ts`), serta rate limit per menit/IP & batas harian global WIB (`rateLimit.ts`).
- **File utama**: `src/lib/server/errors.ts`, `src/lib/server/ip.ts`, `src/lib/server/log.ts`, `src/lib/server/config.ts`, `src/lib/server/rateLimit.ts`, `src/lib/server/utils.test.ts`.
- **Hasil uji**: `npx vitest run` lulus **38/38** (21 engine + 4 env + 13 utils); `npx tsc --noEmit` lulus tanpa error.
- **Masalah**: –
- **Next step**: F3 — Skema Zod (`src/lib/schemas/{dailyLog,task,cms}.ts` dan `src/lib/ai/schemas.ts` + unit test).

### 2026-12-14 (H1) — F1 Fondasi Supabase & validasi env (Antigravity / Gemini)
- **Dikerjakan**: Instal `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `server-only`; implementasi validasi env server lazy berbasis Zod (`getServerEnv`, `hasGeminiConfig`) dengan `GEMINI_API_KEY` & `GEMINI_MODEL` opsional; pembuatan tiga Supabase client (`client.ts`, `server.ts` dengan `await cookies()`, `admin.ts` dengan `server-only`); alias `server-only` → `empty.js` di `vitest.config.ts` agar unit test modul server berjalan di Vitest.
- **File utama**: `src/lib/server/env.ts`, `src/lib/server/env.test.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin.ts`, `vitest.config.ts`, `package.json`.
- **Hasil uji**: `npx vitest run` lulus **25/25** (21 engine + 4 env); `npx tsc --noEmit` lulus tanpa error.
- **Masalah**: –
- **Next step**: F2 — Utilitas server (`src/lib/server/{errors,ip,log,config,rateLimit}.ts`).

### 2026-12-14 (H1) — F0 Inisialisasi Next.js & konfigurasi Vitest (Antigravity / Gemini)
- **Dikerjakan**: Inisialisasi Next.js 16.5.1 (App Router, TypeScript, Tailwind CSS v4, ESLint, `src/`, alias `@/*`) melalui folder sementara lalu digabung tanpa menimpa file proyek yang sudah ada.
- **File utama**: `package.json`, `tsconfig.json`, `vitest.config.ts`, `next.config.ts`, `eslint.config.mjs`, `.gitignore`, `src/app/*`, `public/*`, `docs/DECISIONS.md`.
- **Hasil uji**: `npx vitest run` lulus **21/21** (`src/lib/engine/engine.test.ts`); `npm run build` sukses (kompilasi Turbopack + cek TypeScript + static pages bersih).
- **Masalah**: Tidak ada (hanya catatan: `next build` mengambil font Google `Geist` saat build sehingga butuh akses jaringan).
- **Next step**: F1 — instal `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `server-only`, lalu buat `src/lib/server/env.ts` dan `src/lib/supabase/{client,server,admin}.ts`.

### 2026-12-14 (H1) — Panduan backend & aturan AI netral tool
- Ditambah `BACKEND.md`: struktur folder, env, 3 jenis client Supabase, RBAC, kontrak semua endpoint, pipeline Hybrid AI, fallback, rate limit, logging, sync, hapus akun, keamanan, pengujian, urutan kerja H1–H5.
- Aturan AI dipindah ke `AGENTS.md`; `CLAUDE.md`, `GEMINI.md`, Copilot, dan Cursor rules hanya penunjuk.
- `.env.example` ditambah `GEMINI_MODEL`, `DEMO_JUDGE_EMAIL`, `DEMO_JUDGE_PASSWORD`.
- Keputusan baru dicatat di `docs/DECISIONS.md`.
- Next: tetap seperti "Status ringkas".

### 2026-12-14 (H1) — Scaffolding
- Dibuat struktur repo CircaDay berisi berkas pendamping Hari 1: `src/lib/engine/*`, `supabase/schema*.sql`, `tools/*`.
- PRD v2.1 ditulis ulang ke `README.md` (rumus direkonstruksi dari `engine_reference.py` karena di PDF berupa gambar).
- Diverifikasi: `python tools/engine_reference.py` cocok Tabel 8 (begadang bed 4,3 / S 70; What-If 17,6 / 85; ideal 60,9 / 95).
- Belum: Next.js, Supabase, deploy.
- Next: lihat "Status ringkas".
