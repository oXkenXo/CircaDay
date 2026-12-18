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
3. `docs/PRD.md` — PRD v2.1 lengkap. Baca bagian yang relevan dengan FR yang dikerjakan.
4. `BACKEND.md` — wajib jika menyentuh Supabase, `src/app/api/**`, `src/lib/server/**`, `src/lib/ai/**`, `proxy.ts`.
5. `DESIGN.md` + `FRONTEND.md` — wajib jika menyentuh tampilan: `src/app/**` (selain `api`), `src/components/**`, `globals.css`, store, sensor di klien.

Urutan otoritas: `docs/PRD.md` > BACKEND.md / DESIGN.md / FRONTEND.md > skill desain > kode yang ada.
Rujukan lama 'README §x' di kode/dokumen = `docs/PRD.md` §x.

## Skill desain (wajib untuk pekerjaan UI)
Sebelum mengerjakan UI, cek apakah skill berikut sudah terpasang di tool-mu. **Kalau belum, pasang dulu.
Kalau pemasangan gagal atau tool-mu tidak mendukung skill, berhenti dan beri tahu pengguna** — jangan diam-diam lanjut tanpa skill.

| Skill | Peran | Pasang |
|---|---|---|
| Impeccable | Arah & kerajinan visual saat membangun | `npx skills add https://github.com/pbakaus/impeccable --skill impeccable` |
| UI UX Pro Max | Cek pola UX, aksesibilitas, konsistensi | `npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max` |
| vercel-react-best-practices | Pola React/Next.js | `npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices` |
| web-design-guidelines | Audit akhir tiap halaman | `npx skills add vercel-labs/agent-skills --skill web-design-guidelines` |
| unslop | Audit "rasa AI" pada teks & tampilan (CC BY 4.0, heydamir/unslop) | Claude Code: `claude plugin install unslop --marketplace heydamir/unslop`; Antigravity/Codex/lainnya: salin folder skill ke `.agents/skills/unslop/` |

- Saran skill yang bertentangan dengan DESIGN.md/FRONTEND.md **kalah**. Catat di DECISIONS jika perlu menyimpang.
- Hasil Stitch/generator UI hanya acuan visual; rulebook melarang template, jadi kodenya tidak ditempel.
- Pekerjaan UI wajib mengikuti **alur epic & gerbang G0–G4** di FRONTEND.md bagian 20 (brief dulu, screenshot, tabel bukti, minimal dua putaran). Jangan mengerjakan semua halaman sekaligus.

## Lakukan di akhir setiap sesi kerja
- Update `docs/PROGRESS.md`: centang FR yang lulus kriteria `docs/PRD.md` bagian 7; tambah entri log harian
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
- UI: hanya token DESIGN.md (tanpa hex di komponen), tanpa `dangerouslySetInnerHTML`, lolos 20 indikator slop FRONTEND.md bagian 3.
- Standar visual & interaksi hasil review E1 v2 (berlaku untuk semua epic E2–E8, rincian di `DESIGN.md`):
  - Aksen & zona `Kehabisan` memakai **merah pekat (*crimson*)** (`--accent` / `--accent-text` / `--cell-habis`).
  - Baterai 24 sel memakai **matriks bit LED 5px hidup + pendar backlit token + gelombang gradasi naik** (GPU CSS `translate3d`, bukan blok datar diam); tokoh baterai memakai **kanvas 600 bit (`20×30`) penuh *edge-to-edge* + fisika air dangkal 1D + gelombang gradasi naik**, dan **tetap diam di tempat saat diklik** (`initial={false}`, tanpa remount SVG).
  - **Bentuk tegas (revisi 14 Des, menggantikan SectionDivider & motif):** wadah (Panggung, Panel, sheet, input, tooltip, toast, token nilai) memakai radius **4px** (sheet/modal 6px). Yang tetap bulat hanya yang punya fungsi: tombol & kontrol bersegmen (pil), penanda jam, bodi baterai, sel, dan tokoh. **Dilarang**: motif vektor di sudut kartu (`motif`), `SectionDivider` bervektor (`ticks`/`wave`/`notch`), ornamen di tengah garis. Karakter visual datang dari **permainan bentuk** DESIGN 4.7 (sudut terpotong panggung, kutub baterai, blok offset, tepi berundak) dan pemisah bagian DESIGN 4.8 (pergantian latar lebar penuh atau garis rambut polos). **Vektor kreatif** boleh, tapi hanya di ruang sepi di luar kartu, bervariasi, maks 2 per halaman, dan tidak di setiap halaman (peta DESIGN 4.9). Kartu berdampingan tetap `items-stretch` agar sejajar impas.
  - **Tokoh hemat:** maks satu tokoh besar per halaman, hanya di tempat yang disebut DESIGN 8.4.
  - Judul memakai **tipografi editorial dua bobot** (`bold text-ink` + `normal text-ink-2`). **Tanpa nomor indeks bagian** (`01`, `04`; revisi 14 Des).
  - Hindari elemen muncul mendadak saat tombol diklik (wajib `AnimatePresence` + transisi mulus); `<select>` wajib `appearance-none` + `ChevronDown` Lucide di `right-3.5`.
  - **Tidak ada yang kaku** (DESIGN 9.5): setiap perubahan keadaan bergerak, termasuk indikator pilihan yang meluncur (`layoutId`), morf ekspresi tokoh + air, angka bergulir. Animasi peraga di landing (scan wajah, bar bising) **terus bergerak**, berhenti hanya di luar viewport, tab tersembunyi, atau reduced motion.
  - **Poles, slop, dan mikrointeraksi**: setiap halaman lolos FRONTEND §3 (20 indikator slop), §5.1 (17 poles), dan §2.2 (11 mikrointeraksi: yang "Ada" dicek, yang "P2" hanya jika sempat).
  - **Transisi antar halaman** wajib `<ViewTransition>` bawaan React/Next 16 dengan elemen bersama dan arah navigasi (DESIGN 9.6).
  - Transisi tema Siang ↔ Malam wajib memakai **GPU Radial Clip-Path View Transition** (`applyThemeToDocument` dengan `startViewTransition` + `flushSync`, **bukan** `html * { transition }` yang lag).
- Ikuti prioritas P0 → P1 → P2 dan aturan pemotongan `docs/PRD.md` 13.1. Jangan menambah fitur di luar PRD tanpa mencatatnya di DECISIONS.

## Perintah
- Test: `npx vitest run`
- Generate fixture: `python3 tools/engine_reference.py --fixture > src/lib/engine/engine.fixture.json`
- Susun ulang schema: `python3 tools/build_schema.py`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
