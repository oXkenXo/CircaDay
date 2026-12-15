# Brief G0 — LANGKAH D: `/settings`, `/auth`, `/privacy`, `404`

Tanggal: 14 Des 2026 · Branch: `fe/auto-malam` · Acuan: DESIGN.md v2 (4.2, 4.7, 4.8, 4.9, 8.4, 9.4–9.6, 11, 12, 14, 16), FRONTEND.md 2, 3, 7, 8.6, 8.6.1, 8.7, 8.8, 8.10, 20.

## Tujuan
Empat halaman pendukung naik ke standar visual LANGKAH A/B/C: bentuk tegas 4px, tanpa nomor indeks, tanpa tokoh kecuali 404, vektor kreatif sesuai peta 4.9, gerak tidak kaku (9.5), dan seluruh fungsi PRD tetap utuh.

## Per halaman

### `/settings` (SettingsClient.tsx + AccountPanel.tsx)
- **Bintang (K1):** pratinjau baterai live di panggung `Stage` kecil, sticky kanan (**8+4** desktop, `max-w-[1200px]`).
- **Momen khas (K8):** ubah sensitivitas kafein / kronotipe / target tidur → `simulate()` asli menghitung ulang, sel pratinjau & angka kesiapan tidur berubah live (`RollingNumber`).
- **Wajib dipertahankan:** seluruh 8.6.1 (edit nama sebaris optimistis, ubah sandi di sheet, `demo_admin` = 0 input, sinkron, keluar), sakelar tema `applyThemeToDocument` radial, opt-in jurnal AI, pengingat (jika didukung), hapus data `HAPUS` (FR-42).
- **Perbaikan bentuk:** popover `rounded-[12px]` → `4px`; tombol tema `rounded-[12px]` → `4px`; input semua `4px`; hapus nomor indeks `01–04`.
- **Larangan:** tanpa tokoh, tanpa `AccentVector`, tanpa eyebrow.

### `/auth` (AuthClient.tsx)
- **Komposisi:** kiri lanskap bukit satu hue (`LandscapeBackdrop` dalam wadah `band` 5 kolom), kanan form 7 kolom; `AccentVector variant="sel-terurai"` di ruang sepi kiri; tanpa tokoh.
- **Momen khas:** tab `Masuk | Daftar` meluncur (`layoutId` + `SPRING_SNAP` via `SegmentedControl`); error validasi muncul mulus (`AnimatePresence`) tepat di bawah kolom input.
- **Wajib dipertahankan:** FR-04 tombol `Masuk sebagai juri`, eye toggle, sinkron data tamu.
- **Perbaikan bentuk:** hapus nomor `01–03`; input `rounded-[12px]` → `4px`.

### `/privacy` (app/privacy/page.tsx)
- **Komposisi:** `max-w-[1200px]`, `SensorFlowStage` (reuse, jangan duplikat) di atas sebagai ringkasan visual, TOC sticky 3/12 + kolom bacaan 9/12, tabel data radius 4px, garis rambut 1px polos sebagai pemisah.
- **Vektor:** `AccentVector variant="jejak-bit"` di ruang sepi (samping judul / bawah artikel, luar wadah).
- **Perbaikan:** hapus eyebrow `mono-slashed` "Transparansi data".

### `404` (not-found.tsx)
- Tokoh `Character` ekspresi `Malu` **`size={112}`**, `AccentVector variant="sel-terurai"` di ruang sepi, `LandscapeBackdrop`, tombol kembali ke `/hari-ini` + tautan `/`. Tanpa tanda seru.

## Skenario uji UX (FRONTEND 20.1 E6)
- Masuk sebagai juri ≤ 1 klik (dari `/auth`).
- Hapus data tidak bisa terjadi tanpa sengaja (dialog `HAPUS`).
- Ubah profil → pratinjau berubah tanpa tombol simpan.
- Pindah tab Masuk/Daftar tidak menggeser layout.

## Risiko terbesar
1. Mengubah komponen bersama (`SegmentedControl`, `LandscapeBackdrop`) — jangan; gunakan prop/kelas yang ada.
2. Pratinjau `/settings` harus memakai `simulate()` asli (sudah) dan tidak menulis ke store.
3. Vektor hanya di ruang sepi, tidak di belakang teks; `<768px` disembunyikan bila menabrak.
