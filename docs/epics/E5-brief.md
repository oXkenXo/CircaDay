# Brief G0 — Epic E5 (`/history` Riwayat & Peta Energi 7×24)

## 1. Bintang halaman
**Panggung Peta Energi 7×24 (`Stage`)** selebar 12 kolom di lipatan pertama: 7 hari terakhir × 24 jam menyala memakai ramp panggung + pembeda buta warna (`◆` pada `Kehabisan`, arsir `Tidur`), ringkasan `"Hari terbaikmu: …"`, tooltip interaktif saat hover/ketuk sel, dan sorotan tertaut ke baris arsip hari tersebut.

## 2. Komposisi per breakpoint
- **1440×900 & 1024×768**:
  - Baris atas: judul editorial dua bobot `Riwayat catatan energi` + `SegmentedControl` (`7 hari` / `30 hari`) + tombol sekunder `Unduh CSV`.
  - Lipatan pertama: Panggung `Stage` peta energi 7×24 utuh + legenda satu baris.
  - `SectionDivider` (`ticks`) → Split **8/4** `items-stretch`: kiri `01 Tren energi` (Recharts lazy), kanan `02 Ringkasan` (4 angka bertumpuk 36px tabular).
  - `SectionDivider` (`wave`) → kolom sempit `760px` `03 Pola minggu ini` (AI/fallback + `SourceLabel`).
  - `SectionDivider` (`notch`) → `04 Arsip harian` lebar penuh dengan `MiniBattery` + `layoutId` M19 ke detail sheet.
- **768×1024**: Peta 7×24 penuh, Tren + Ringkasan 2×2 bertumpuk, Pola & Arsip penuh.
- **375×812 & 360×800**: Peta 24 kolom tetap terbaca (label jam tiap 6 jam, ketuk sel menampilkan status di atas peta), Ringkasan 2×2 dipisah garis, `scrollWidth === innerWidth`.
- **Keadaan kosong**: `Character` 112px + `"Belum ada riwayat"` + `[Isi hari ini]` + `[Pakai data contoh]`.

## 3. Momen gerak (DESIGN 9.2 & 12)
- `M20`: sapuan kolom kiri→kanan peta 7×24 saat muat (`delay: col * 0.014`, mati di `prefers-reduced-motion`).
- `M19`: transisi `layoutId` dari `MiniBattery` baris arsip ke sheet detail hari.
- `SegmentedControl` 7/30 hari dengan pil meluncur `layoutId`.

## 4. Aturan paling berisiko dilanggar
1. `TrendChart.tsx` sebelumnya memakai `fontSize: 13` pada sumbu X/Y → wajib dinaikkan ke `14`.
2. Label `"Tidur 70"` di arsip harian sebelumnya terlalu singkat → perjelas menjadi `"Kesiapan 70"` / `"Kesiapan tidur"`.
3. Peta 24 kolom di layar `360px` tidak boleh meluber menyamping (`gap-[1px]` + label hari ringkas `w-8`).

## 5. Skenario uji UX (G2 & G3)
1. Buka `/history` kosong: tampil tokoh 112px + tombol `"Pakai data contoh"` tanpa error.
2. Aktifkan data contoh (7 hari): buka `/history` di `1440/1024/768/375/360` + malam + reduced motion → peta 7×24 utuh di lipatan pertama, 8/4 sejajar impas (`flushDiff: 0`), `overflow <= 0`, `minFont >= 14`.
3. Hover/klik sel di peta 7×24 → tooltip muncul & baris arsip terkait tersorot → klik baris arsip membuka detail sheet baterai 24 sel hari itu.
