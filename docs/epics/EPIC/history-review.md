# Review G3 — LANGKAH C: `/history` (Riwayat & Peta Energi 7×24)

Tanggal: 14 Desember 2026  
Putaran: **2 putaran penuh** (`G0 → G1 → G2 → G3 → G1 → G2 → G3 → G4`)  
Media bukti (`1,19 MB` total, ≤ 10 MB): [`docs/epics/EPIC/history/`](./history/)

---

## 1. Tabel Bukti Kepatuhan (DESIGN 4.2, 4.7, 4.9, 8.4, 9.5 & FRONTEND 3)

| Aspek | Status | Bukti |
|---|---|---|
| **Radius tegas 4px / 2px** (DESIGN 4.2) | Lolos | `HistoryClient.tsx` & `TrendChart.tsx`: seluruh wadah/tooltip/baris arsip/detail stage = `rounded-[4px]`, sel peta & kotak legenda = `rounded-[2px]`, sheet = `rounded-[6px]`. |
| **Vektor kreatif 4.9** (`skala-jam`) | Lolos | `<AccentVector variant="skala-jam" />` ringkas (`104px`/`112px`) di samping judul, di luar wadah (`skalaJamPresent: true`, `1440-history-terisi-siang.png`, `1440-history-kosong-siang.png`). |
| **Tokoh hemat 8.4** | Lolos | Terisi: **`0` tokoh** (`mainCharacters: 0`). Kosong: **`1` tokoh `Malu` (`112px`)** + ajakan `Isi hari ini` & `Pakai data contoh 7 hari` (`1440-history-kosong-siang.png`). |
| **Peta 7×24 bertahap + tooltip hover/ketuk** | Lolos | Satu `IntersectionObserver` tunggal memicu stagger 168 sel saat masuk viewport; hover/ketuk sel menampilkan tooltip `4px` terdedikasi di kanan atas panggung (jam, energi %, zona, penguras utama) tanpa menutupi judul (`tooltipVisible: true`, `gif-history-peta.gif`). |
| **Arsip `MiniBattery` + detail sheet** | Lolos | `MiniBattery` 24 sel penuh (`w-[144px] sm:w-[196px]`), sorotan tertaut dengan peta 7×24, klik membuka detail sheet dengan `Battery24` (`gif-history-detail.gif`). |
| **Ritme 12 kolom penuh (tanpa kotak sempit)** | Lolos | `12` (Panggung Peta 7×24) → `8+4` (`Tren energi` + `Ringkasan periode` dengan `RollingNumber`) → `5+7` (`Pola minggu ini` sticky kiri + `Arsip` kanan). |
| **Audit slop 1–20 + kinerja G6** | Lolos | `HEX=0`, `DHTML=0`, 0 nomor indeks `01`–`05`, `minFont: 14`, `sub14: []`, `overflow: 0` (`1440`, `375`, `360`), 4× CPU **`61,2 fps`** (`≥ 50 fps`), `consoleErrors: []`. |

---

## 2. Perbaikan Putaran 1 → Putaran 2
1. **FPS CPU 4× jatuh ke `22,8 fps` pada Putaran 1**: penyebabnya 168 sel peta serentak menjalankan animasi CSS `.cell-sheen`. Melepas `.cell-sheen` pada sel peta 7×24 (mempertahankan warna panggung matte + pembeda buta warna `◆`/`—`) melonjakkan kinerja menjadi **`61,2 fps`**.
2. **`MiniBattery` di `Arsip 7 hari` menyusut jadi kotak kosong kecil**: pembungkus `motion.div` memakai `inline-flex` tanpa lebar tetap sehingga `flex-1` kolaps ke `0px`. Memberi lebar eksplisit `w-[144px] sm:w-[196px] shrink-0` memulihkan ke-24 sel berwarna tajam (`1440-history-terisi-siang.png`, `375-history-terisi-siang.png`).
3. **Tooltip melayang sempat menutupi judul `"Peta energi 7 hari terakhir"`**: dipindahkan ke slot tooltip `4px` terdedikasi di sisi kanan kepala panggung (`min-h-[54px]`) dengan `AnimatePresence` sehingga nol tumpang tindih dan nol geser tinggi layout.
4. **Vektor `skala-jam` terlalu besar (`220px`) meninggikan baris judul**: diringkas menjadi `104px`/`112px` agar panggung peta naik lebih tinggi di lipatan pertama.

---

## 3. Verifikasi G4
- `npx tsc --noEmit`: 0 error
- `npx vitest run`: **133/133 lulus** (termasuk 2 uji baru `HistoryClient` kosong & terisi)
- `npm run lint`: 0 error/warning
- `npm run build`: **23/23 rute** hijau
