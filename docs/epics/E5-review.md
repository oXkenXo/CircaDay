# Review G3 — Epic E5 (`/history` Riwayat & Peta Energi 7×24)

Tanggal: 2026-12-14 · Branch: `fe/auto-malam` · Media bukti: `docs/epics/E5/` (**1,88 MB**, 10 PNG + 1 GIF + `report.json`).
Pengujian otomatis: `npx vitest run` **127/127**, `npx tsc --noEmit` 0 error, `npm run lint` 0 error/warning, `npm run build` 23/23 route, `consoleErrors: []`.

---

## 1. Tabel Bukti K1–K10 & Komposisi `/history` (FRONTEND.md 8.5 & DESIGN 12)

| Kode | Kriteria | Status | Bukti |
|---|---|---|---|
| K1 | 1 bintang di lipatan pertama: Panggung `Stage` Peta Energi 7×24 utuh beserta filter & Unduh CSV | Lolos | `HistoryClient.tsx:365–510`, `1440-siang.png`, `1024.png`, `360.png` (semua 7 baris muat di lipatan pertama) |
| K2 | Pembagian 8/4 sejajar impas (`flushDiff: 0` di 1440 & 1024) | Lolos | `report.json` `flushDiff: 0` di `1440-siang` & `1024-siang`, `1440-full.png` |
| K3 | Maks 1 `Stage` per lipatan | Lolos | Hanya 1 `Stage` peta 7×24 di puncak halaman; panel bawah memakai `Panel` terang |
| K4 | Ritme bergantian + `SectionDivider` (`ticks`, `wave`, `notch`) | Lolos | Panggung penuh → 8/4 (`Tren` + `Ringkasan`) → kolom sempit 780px (`Pola`) → lebar penuh (`Arsip`), `1440-full.png` |
| K5 | Sumbu jam 7×24 sejajar tepat di atas kolom masing-masing | Lolos | `HistoryClient.tsx:418–442`, `1440-siang.png` (`07.00`–`04.00`), `360.png` (`07.00`–`01.00`) |
| K6 | Hover/fokus sel menampilkan status jam + menyorot baris arsip terkait | Lolos | `HistoryClient.tsx:470–495`, `motion-map-detail.gif` |
| K7 | Klik baris/sel membuka Sheet Detail Hari (`M19` `layoutId`) berisi baterai 24 sel, check-in, kopi, tugas, jurnal | Lolos | `HistoryClient.tsx:660–750`, `1440-detail.png`, `motion-map-detail.gif` |
| K8 | Grafik tren dimuat lazy (`next/dynamic`) dengan warna tunggal `ink` + `cell-cukup` 22%, font ≥ 14px | Lolos | `TrendChart.tsx:31–44`, `1440-full.png` |
| K9 | Pola mingguan AI (FR-27) di kolom sempit dengan `SourceLabel`, format desimal koma Indonesia | Lolos | `HistoryClient.tsx:585–630`, `1440-full.png` (`5,5 jam`, `7,3 jam`, `Saran lokal`) |
| K10 | Keadaan kosong ramah dengan `Character` 112px + tombol `"Isi hari ini"` & `"Pakai data contoh"` | Lolos | `HistoryClient.tsx:287–325`, `1440-empty.png` |

## 2. Anti-Slop (1–20), UI (1–10), Tipografi (1–10), Aksesibilitas (A1–A12), & Gerak (M1–M20)

- **Anti-slop**: 0 hex di `HistoryClient.tsx` & `TrendChart.tsx`, 0 `dangerouslySetInnerHTML`, 0 teks `< 14px` (`report.json` `minFont: 14`), 0 overflow di semua 5 breakpoint (`360/375/768/1024/1440`), 0 console error, tanpa shimmer/pulse, tanpa tanda seru/kata hiperbolis.
- **Tipografi & Aksesibilitas**: Judul dua bobot (`Riwayat energi`, `01`–`05` `.mono-slashed`), label `"Kesiapan tidur"` utuh di setiap baris arsip, pembeda buta warna `◆` (`Kehabisan`) + `—` (`Mulai lelah`) + arsir (`Tidur`) di sel peta 7×24, `aria-label` deskriptif di 168 sel peta, `hanging-quote` pada catatan harian detail, `prefers-reduced-motion` (`1440-reduced.png`).
- **Gerak**: `M20` sapuan kolom peta 7×24, `M19` `layoutId` arsip→detail (`motion-map-detail.gif`), pil `SegmentedControl` `7 hari` / `30 hari`.

---

## 3. Sepuluh Kelemahan Putaran 1 & Perbaikan Putaran 2 (6/10 Diperbaiki)

1. **[Diperbaiki — Kritis]** Label sumbu jam 7×24 (`07.00`–`04.00`) menumpuk di 8 kolom kiri karena `sr-only` keluar dari aliran CSS Grid (dan terpotong jadi `01.1.0` di `360px`) → diganti penempatan persentase presisi `left: ((idx + 0.5) / 24) * 100%` (`1440-siang.png`, `360.png`).
2. **[Diperbaiki]** Sel peta 7×24 di Putaran 1 datar tanpa matriks LED & tanda `—` `Mulai lelah` → ditambahkan `.cell-sheen` + tanda `—` agar seragam dengan DNA instrumen `Battery24` (`1440-siang.png`).
3. **[Diperbaiki]** Tombol `"Unduh csv"` memakai `all-small-caps` sehingga tampil huruf kecil `csv` → diubah ke `Unduh CSV` yang tajam terbaca (`1440-siang.png`, `360.png`).
4. **[Diperbaiki]** Di `360px`, filter `7 hari / 30 hari` dan `Unduh CSV` bertumpuk 2 baris sehingga baris ke-7 (`Sen`) terpotong bottom nav → disatukan 1 baris sejajar (`justify-between`), sehingga seluruh 7 hari (`Sel`–`Sen`) muat di lipatan pertama `360×800` (`360.png`).
5. **[Diperbaiki]** Deskripsi pola mingguan lokal memakai titik desimal Inggris (`5.5 jam`) → dinormalisasi ke koma Indonesia (`5,5 jam`) via `formatIdDecimals()`.
6. **[Diperbaiki]** Klik koordinat statis pada `capture-e5.mjs` meleset dari sel peta karena pita demo → diganti kueri `button[data-heatmap-cell="true"]`, menghasilkan bukti penuh `1440-detail.png` & `motion-map-detail.gif`.
7. **[Tercatat untuk review besok]** Tombol `"Pilih tanggal"` (filter rentang kustom opsional) belum dipasang di samping `7 hari / 30 hari` karena belum menjadi kebutuhan P0.
8. **[Tercatat untuk review besok]** Pada `1440-detail.png`, penanda `19.00` pada baterai detail hari menampilkan batas kopi (`caffeineCutoff`) jika tidak meneruskan `lastCaffeineTime` eksplisit dari `log.caffeine_entries` (bisa diteruskan di polesan E8).
9. **[Tercatat untuk review besok]** Di `360px`, `Data contoh` muncul di pita demo atas sekaligus di sebelah judul `Riwayat energi`; bisa disembunyikan di sebelah judul bila pita demo sudah aktif (polesan E8).
10. **[Tercatat untuk review besok]** Pengujian ekspor file CSV fisik (`circaday-riwayat-YYYY-MM-DD.csv`) diverifikasi manual saat uji browser desktop.
