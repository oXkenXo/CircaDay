# AGENTS.md — aturan untuk semua AI coding assistant

Berlaku untuk AI apa pun (Cursor, Copilot, Codex, Windsurf, Gemini, Claude, ChatGPT, dll.) dan juga manusia.
File khusus tool (`CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.cursor/rules/`) hanya menunjuk ke sini.
**Ubah aturan di file ini saja.** Kalau AI-mu tidak membaca file ini otomatis, tempel/lampirkan di awal chat.

## Proyek
CircaDay = Simulator Baterai Energi 24 Jam (Techcomfest 2027, Web App). Next.js App Router + TypeScript + Supabase + Gemini.
Tenggat: 18 Des 2026 20.00 WIB (code freeze 18 Des 12.00 WIB).

## Baca sebelum mulai kerja
1. `docs/PROGRESS.md` — status FR, apa yang sudah/belum, next step. **Ini memori utama proyek.**
2. `docs/DECISIONS.md` — keputusan teknis yang sudah diambil; jangan diubah tanpa alasan.
3. `README.md` — PRD v2.1 lengkap. Baca bagian yang relevan dengan FR yang dikerjakan.
4. `BACKEND.md` — wajib jika menyentuh Supabase, `src/app/api/**`, `src/lib/server/**`, `src/lib/ai/**`, `middleware.ts`.

Urutan otoritas: README (PRD) > BACKEND.md > kode yang ada.

## Lakukan di akhir setiap sesi kerja
- Update `docs/PROGRESS.md`: centang FR yang lulus kriteria README bagian 7; tambah entri log harian
  (tanggal, siapa/AI apa, yang dikerjakan, file utama, masalah, next step).
- Keputusan teknis baru (library, struktur, kompromi, penyimpangan dari PRD) → tambahkan ke `docs/DECISIONS.md`.

## Aturan keras
- **Rumus energi**: ubah di `tools/engine_reference.py` dulu → generate ulang fixture → sesuaikan `engine.ts` → `npx vitest run` harus hijau. Jangan ubah rumus hanya di TS.
- `DEFAULTS` (Python) dan `DEFAULT_CONSTANTS` (`engine.ts`) selalu sama; seed `app_config` disusun ulang via `python3 tools/build_schema.py`.
- `supabase/schema.sql` dihasilkan dari `schema.template.sql` — edit template, bukan hasilnya.
- Secret (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`, `DEMO_JUDGE_*`) hanya di server, **tanpa** awalan `NEXT_PUBLIC_`. Jangan pernah commit `.env*` selain `.env.example`.
- Video/audio tidak pernah dikirim ke server; jurnal hanya dikirim jika opt-in; `system_logs.metadata` tanpa teks bebas.
- Endpoint AI selalu balas 200 dengan `source: "ai" | "fallback"` (kecuali 400/429). Fallback lokal dibuat dulu sebelum Gemini.
- Teks dari AI dirender sebagai teks biasa, bukan HTML.
- Validasi semua input dengan Zod; skema di `src/lib/schemas/` dipakai klien & server.
- Waktu = jam desimal (23.5 = 23.30). UI dan pesan error berbahasa Indonesia.
- Ikuti prioritas P0 → P1 → P2 dan aturan pemotongan README 13.1. Jangan menambah fitur di luar PRD tanpa mencatatnya di DECISIONS.

## Perintah
- Test: `npx vitest run`
- Generate fixture: `python3 tools/engine_reference.py --fixture > src/lib/engine/engine.fixture.json`
- Susun ulang schema: `python3 tools/build_schema.py`
