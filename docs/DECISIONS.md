# DECISIONS — catatan keputusan teknis

PRD v2.1 dibekukan. Setiap keputusan/perubahan setelahnya dicatat di sini (terbaru di atas).
Format: tanggal · keputusan · alasan · dampak.

---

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
