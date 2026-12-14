# Brief G0 — LANGKAH C: `/history` (Riwayat & Peta Energi 7×24)

Tanggal: 14 Desember 2026  
Branch: `fe/auto-malam`  
Cakupan: Pembaruan penuh `/history` sesuai revisi bentuk tegas 4px/2px (DESIGN 4.2), vektor `skala-jam` di samping judul (DESIGN 4.9), tokoh hemat (0 tokoh saat terisi, 1 `Malu` saat kosong — DESIGN 8.4), peta 7×24 stagger + tooltip hover/ketuk, dan ritme 12 kolom penuh tanpa kotak sempit mengambang.

---

## 1. Bintang & Alur Utama
- **Keadaan terisi (`entries.length > 0`)**:
  - Kepala halaman: judul editorial dua bobot (`Riwayat` bold + `energi` normal) + **vektor kreatif `<AccentVector variant="skala-jam" />`** di ruang kosong samping judul (di luar panel/panggung), filter `7 hari | 30 hari` (indikator meluncur), dan tombol `Unduh CSV`. **Tanpa tokoh** (DESIGN 8.4).
  - **Bintang (12 kol)**: Panggung `Stage` sudut terpotong berisi **Peta Energi 7×24** — sel `2px` muncul bertahap (`whileInView` stagger kolom × baris M20), hover (desktop) & ketuk (mobile) memunculkan tooltip melayang `4px` (hari, jam, energi %, zona) + menyorot baris arsip terkait.
  - **Baris 2 (`8+4`, `items-stretch`)**: `Tren energi` (Recharts lazy) di kiri + `Ringkasan periode` (4 angka `RollingNumber` bergulir saat ganti 7 ↔ 30 hari) di kanan.
  - **Baris 3 (`5+7`, `items-start`, menggantikan kotak sempit mengambang)**: `Pola minggu ini` (sticky kiri `5 kol` + `SourceLabel`) + `Arsip harian` (kanan `7 kol`, `MiniBattery` + klik membuka detail sheet dengan transisi `layoutId` M19).
- **Keadaan kosong (`entries.length === 0`)**:
  - Tepat 1 `Character` **`Malu`** (`size={112}`) + ajakan `"Isi hari ini"` (`/hari-ini`) + `"Pakai data contoh 7 hari"` + vektor `skala-jam` di ruang kosong samping judul.

## 2. Momen Gerak yang Dibangun & Direkam (G2)
1. **Peta 7×24 stagger masuk viewport + hover/ketuk sel → tooltip (`gif-history-peta.gif`)**.
2. **Ganti rentang 7 ↔ 30 hari & buka detail hari dari arsip (`gif-history-detail.gif`)**.

## 3. Aturan Berisiko & Mitigasi
- **Nomor indeks `01`–`05` & radius > 4px**: seluruh nomor dihapus; seluruh radius wadah = `4px`, sel peta & legenda = `2px`, sheet = `6px`.
- **Tokoh di keadaan terisi**: 0 instance `Character` saat `entries.length > 0`; hanya 1 `Character` `Malu` saat `entries.length === 0`.
- **Kotak sempit 780px di tengah layar lebar**: diganti komposisi `5+7` penuh dalam wadah `max-w-[1200px]` (ritme `12 → 8+4 → 5+7`).
