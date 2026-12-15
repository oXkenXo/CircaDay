# Review G3 — LANGKAH E: `/admin`

Tanggal: 15 Desember 2026
Putaran: **2 putaran penuh** (G1 → G2 → G3 → G1 → G2 → G3)
Media bukti (5 screenshot): `docs/epics/EPIC/langkah-e/`

## 1. Tabel bukti kepatuhan

| Aspek | Status | Bukti |
|---|---|---|
| Radius tegas 4px (DESIGN 4.2) | Lolos | Audit regex: 0 `rounded-[5..19px]` di `AdminClient.tsx`; rail, pita juri, ringkasan, pratinjau, input, select, sub-tab, skeleton = `4px` |
| Tanpa nomor indeks (slop 9) | Lolos | CDP `indexes: []` (sebelumnya `01`–`04a` di rail & judul tab); label "Akun juri · hanya lihat" tanpa `demo_admin` jargon |
| Tanpa tokoh & vektor (8.4/4.9) | Lolos | CDP `vectors: 0`, 0 canvas tokoh; halaman kerja padat |
| Tab & sub-tab meluncur (9.5) | Lolos | Rail desktop: `layoutId="admin-rail-active"` + `SPRING_SNAP` (sudah ada); sub-tab CMS: indikator outline `layoutId="admin-cms-sub-active"` baru |
| Angka bergulir (M5/9.5) | Lolos | Ringkasan Log AI: SUCCESS / FALLBACK_LOCAL / rata-rata dibungkus `RollingNumber` 22px, satuan `ms` 45% |
| `<select>` appearance-none + ChevronDown | Lolos | CDP `selects: ["none","none"]`, ikon di `right-3.5` |
| Fungsi PRD utuh | Lolos | 141/141 test; toggle non-optimistis (403 READ_ONLY → toast), pratinjau `MiniBattery` live (`simulate(payload, constants)`), filter + paginasi log, ubah peran, sheet Tambah, pita Mode Juri |
| Tabel scroll sendiri + kolom sticky | Lolos | `overflow-x-auto scroll-quiet` + `sticky left-0` kolom pertama semua tabel |
| Audit statis & CDP | Lolos | `HEX=0`, `minFont: 14`, overflow 0 (375: `scrollW===innerW`), `consoleErrors: []`, login juri → `/admin` 200 |

## 2. Perbaikan Putaran 1 → Putaran 2
1. Nomor indeks `01`–`04a` di rail, judul tab & ringkasan → dihapus semua.
2. Radius `12/14/16/10px` → `4px` menyeluruh (rail aktif tetap tegas, bukan pil).
3. Angka ringkasan statis → `RollingNumber`.
4. Sub-tab CMS tanpa indikator gerak → outline `layoutId` meluncur.
5. Label kepala "demo_admin · hanya lihat" (jargon kode) → "Akun juri · hanya lihat".
6. `mono-slashed` di sel tabel data (waktu/fitur/latensi/status) tetap — itu konteks monospace data, bukan nomor indeks bagian.

Sisa disengaja: tabel admin boleh scroll horizontal di dalam wadahnya sendiri (A12); tab Log AI tetap filter bar (bukan panggung).

## 3. Verifikasi G4
- `npx tsc --noEmit`: 0 error
- `npx vitest run`: **141/141 lulus**
- `npm run lint`: 0 error/warning
- `npm run build`: 23/23 rute hijau
- CDP (login juri live): `h1: "Panel admin"`, ringkasan `SUCCESS 6 · FALLBACK_LOCAL 19 · 1.637 ms`, pita Mode Juri tampil, 25 baris log, 0 error console.
