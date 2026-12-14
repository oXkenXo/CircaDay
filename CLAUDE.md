# CLAUDE.md — konteks untuk AI coding assistant

File ini dibaca otomatis oleh Claude Code di awal setiap sesi. Jaga tetap pendek; detail ada di README.

## Proyek
CircaDay = Simulator Baterai Energi 24 Jam (Techcomfest 2027, Web App). Spesifikasi lengkap: `README.md` (PRD v2.1).
Tenggat: 18 Des 2026 20.00 WIB (code freeze 18 Des 12.00 WIB).

## Wajib dibaca sebelum mulai kerja
1. `docs/PROGRESS.md` — status FR, apa yang sudah/belum, next step. **Ini memori utama proyek.**
2. `docs/DECISIONS.md` — keputusan teknis yang sudah diambil; jangan diubah tanpa alasan.
3. Bagian README yang relevan dengan FR yang dikerjakan.

## Wajib dilakukan di akhir setiap sesi kerja
- Update `docs/PROGRESS.md`: centang FR yang lulus kriteria bagian 7, tambah entri log harian (apa yang dikerjakan, file utama, masalah, next step).
- Jika ada keputusan teknis baru (library, struktur, kompromi), tambahkan ke `docs/DECISIONS.md`.

## Aturan keras
- **Rumus energi**: ubah di `tools/engine_reference.py` dulu → generate ulang fixture → sesuaikan `engine.ts` → `npx vitest run` harus hijau. Jangan ubah rumus hanya di TS.
- `DEFAULTS` (Python) dan `DEFAULT_CONSTANTS` (engine.ts) harus selalu sama; seed `app_config` disusun ulang via `python3 tools/build_schema.py`.
- `supabase/schema.sql` dihasilkan dari `schema.template.sql` — edit template, bukan hasilnya.
- Secret (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`) hanya di server, **tanpa** awalan `NEXT_PUBLIC_`.
- Video/audio tidak pernah dikirim ke server; jurnal hanya dikirim jika opt-in; `system_logs.metadata` tanpa teks bebas.
- Endpoint AI selalu balas 200 dengan `source: "ai" | "fallback"` (kecuali 400/429). Fallback lokal dibuat dulu sebelum Gemini.
- Teks dari AI dirender sebagai teks biasa, bukan HTML.
- Waktu = jam desimal (23.5 = 23.30). UI berbahasa Indonesia.
- Ikuti prioritas P0 → P1 → P2 dan aturan pemotongan README 13.1.

## Perintah
- Test engine: `npx vitest run`
- Generate fixture: `python3 tools/engine_reference.py --fixture > src/lib/engine/engine.fixture.json`
- Susun ulang schema: `python3 tools/build_schema.py`
