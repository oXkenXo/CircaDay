# PROGRESS — memori proyek CircaDay

Diperbarui di akhir setiap sesi kerja (manusia atau AI). Urutan: status ringkas → checklist FR → log harian (terbaru di atas).

## Status ringkas
- **Hari ini**: H1 (14 Des 2026)
- **Fase**: scaffolding selesai, belum ada kode aplikasi
- **Next step**: inisialisasi Next.js + Tailwind + shadcn + Zustand; `npm i && npx vitest run` (21/21); jalankan `schema.sql` di Supabase; deploy preview Vercel
- **Blocker**: –

## Checklist FR (centang = lulus kriteria penerimaan README bagian 7)

### P0
- [ ] FR-01 Mode Tamu (H1)
- [ ] FR-02 Registrasi & Login (H3)
- [ ] FR-03 RBAC (H3)
- [ ] FR-04 Akun Demo Juri (H3)
- [ ] FR-05 Check-in Rutinitas (H1)
- [ ] FR-06 Pencatat Kafein (H1)
- [ ] FR-07 Manajemen Tugas (H1)
- [ ] FR-10 Modal Izin Transparan (H2)
- [ ] FR-11 Scan Kelelahan 10 Detik (H2)
- [ ] FR-13 Pemulihan Terpandu 30 Detik (H2)
- [ ] FR-14 Cek Kebisingan 5 Detik (H2)
- [ ] FR-15 Mode Tanpa Sensor (H2)
- [ ] FR-20 Grafik Baterai 24 Jam (H1) — engine + test sudah ada, grafik belum
- [ ] FR-21 Zona, Batas Kopi, Skor Tidur (H1)
- [ ] FR-22 Simulator What-If (H1) — `applyWhatIf` sudah ada, UI belum
- [ ] FR-23 Preset Skenario 1-Klik (H1) — seed sudah di schema.sql
- [ ] FR-25 AI Auto-Scheduler (H3)
- [ ] FR-26 AI Sintesis Multimodal (H3)
- [ ] FR-28 Fallback Lokal Otomatis (H3)
- [ ] FR-29 Gateway AI Aman (H3)
- [ ] FR-31 Dashboard Analitik 7 Hari (H3)
- [ ] FR-32 Mode Demo 1-Klik & Reset (H1)
- [ ] FR-37 Wellbeing CMS (H3)
- [ ] FR-39 Log Telemetri AI (H3)
- [ ] FR-41 Badge Status Sistem (H4)
- [ ] FR-42 Kontrol Hapus Data (H3)
- [ ] FR-43 Disclaimer & Halaman Privasi (H4)

### P1
- [ ] FR-08 Micro-Journal · [ ] FR-09 Profil Biologis · [ ] FR-12 Overlay Landmark · [ ] FR-16 Latihan Napas
- [ ] FR-17 Ambient Sound · [ ] FR-19 Panel Debug · [ ] FR-24 Rincian Faktor · [ ] FR-27 Pola Mingguan
- [ ] FR-30 Riwayat & Arsip · [ ] FR-33 Ekspor CSV · [ ] FR-38 Konstanta Mesin · [ ] FR-45 Cloud Sync

### P2
- [ ] FR-18 Dikte Suara · [ ] FR-34 Ekspor PDF · [ ] FR-35 Tema Adaptif · [ ] FR-36 Notifikasi · [ ] FR-40 Audit Log · [ ] FR-44 PWA

## Log harian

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
