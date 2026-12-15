# Brief G0 — LANGKAH E: `/admin`

Tanggal: 15 Des 2026 · Branch: `fe/auto-malam` · Acuan: DESIGN.md v2 (4.2, 4.8, 9.5, 11, 12), FRONTEND.md 3, 8.9, 20.

## Tujuan
`/admin` naik ke standar LANGKAH A–D: alat kerja padat & rapi dalam `max-w-[1200px]`, angka besar bergulir, tab meluncur, radius 4px menyeluruh, tanpa tokoh, tanpa vektor, tanpa nomor indeks.

## Kondisi saat ini (audit `AdminClient.tsx`)
Struktur dan seluruh fungsi PRD sudah benar (rail 3+9, toggle non-optimistis, pratinjau `MiniBattery` live, log berfilter & paginasi, ubah peran, pita Mode Juri, `layoutId` rail, select `appearance-none` + `ChevronDown right-3.5`). Yang masih melanggar dokumen:

1. **Nomor indeks** `01`–`04` di rail, judul tab, dan ringkasan (slop no. 9) → hapus semua.
2. **Radius besar** `12px`/`14px`/`16px`/`10px` di pita juri, rail, kotak ringkasan, pratinjau konstanta, input, tab sub-CMS → semua wadah `4px`; rail aktif tetap sederhana (band), tombol sub-tab tetap `4px` (bukan pil, karena bukan kontrol bersegmen melainkan tab filter).
3. **Angka ringkasan Log AI belum `RollingNumber`** (SUCCESS/FALLBACK_LOCAL/rata-rata 22px statis) → bungkus `RollingNumber`.
4. Sub-tab CMS belum meluncur → indikator `layoutId` + `SPRING_SNAP` tanpa mengubah perilaku tab.
5. Skeleton `rounded-[6px]` → `4px`.

## Yang wajib dipertahankan (tidak tersentuh logikanya)
- CMS 4 resource + toggle **non-optimistis** (FR-37) & sheet Tambah.
- Konstanta Mesin + validasi Zod + pratinjau `MiniBattery` live (FR-38).
- Log AI berfilter & paginasi (FR-39) + tabel scroll horizontal sendiri, kolom pertama sticky.
- Pengguna (FR-40) + dropdown peran.
- Pita Mode Juri read-only (`demo_admin`).
- Semua `<select>` `appearance-none` + `ChevronDown` di `right-3.5`.

## Skenario uji UX (FRONTEND 20.1 E7)
- Juri menemukan log FALLBACK_LOCAL ≤ 3 klik (tab Log AI → filter status).
- Simpan oleh juri → toast penolakan jelas.
- Tidak ada frame lompat saat ganti tab / ubah konstanta (angka bergulir).

## Risiko
- `AnimatePresence mode="wait"` antar tab: jangan mengubah logika pemuatan data.
- `RollingNumber` pada angka 22px: ikuti batas bawah satuan 14px.
