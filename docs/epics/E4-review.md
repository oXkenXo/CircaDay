# Review G3 — Epic E4 (`/recovery` & Dialog Sensor)

Tanggal: 2026-12-14 · Branch: `fe/auto-malam` · Media bukti: `docs/epics/E4/` (**0,85 MB**, 11 PNG + 1 GIF + `report.json`).
Pengujian otomatis: `npx vitest run` **127/127**, `npx tsc --noEmit` 0 error, `npm run lint` 0 error/warning, `npm run build` 23/23 route, `consoleErrors: []`.

---

## 1. Tabel Bukti K1–K10 & Komposisi `/recovery` + Sensor

| Kode | Kriteria | Status | Bukti |
|---|---|---|---|
| K1 | 1 bintang di lipatan pertama: Split 5/7 sejajar impas (meter bonus 10 sel LED di kiri + daftar sesi kanan) | Lolos | `RecoveryClient.tsx:555–695`, `1440-siang.png`, `1024.png` |
| K2 | Tidak ada ruang kosong berongga di panggung kiri | Lolos | Blok status sesi tercatat hari ini di dalam `Stage` (`RecoveryClient.tsx:589–620`, `1440-siang.png`) |
| K3 | Maks 1 `Stage` per lipatan | Lolos | Hanya 1 `Stage` di kiri (idle) atau 1 `Stage` fokus (running/done) |
| K4 | Daftar sesi baris besar + CTA utama pada sesi pertama belum selesai | Lolos | `RecoveryClient.tsx:660–710`, `1440-siang.png` (`Peregangan leher` primary, lainnya secondary) |
| K5 | `Suara latar` sebagai 1 strip tipis satu baris (bukan panel berat kedua) | Lolos | `AmbientPlayer.tsx`, `1440-siang.png` (`Brown noise`, `Hujan lembut`, `Vol 35%` 1 baris rapi) |
| K6 | Sesi berjalan layar fokus (`Stage` 7/5) muat utuh di viewport desktop | Lolos | `RecoveryClient.tsx:339–475`, `1440-running.png`, `motion-breathing.gif` |
| K7 | Lingkaran napas 240px dengan label fase `Tarik` / `Tahan` / `Buang` + durasi | Lolos | `RecoveryClient.tsx:413–442`, `1440-running.png`, `motion-breathing.gif` |
| K8 | Layar selesai sesi menampilkan momen puncak `M9` (`+X%` ke tokoh `Lega`) + status `Kamera mati` / `Mikrofon mati` | Lolos | `RecoveryClient.tsx:480–547` |
| K9 | Dialog `Scan lelah` & `Cek bising` memakai bingkai panggung + `AnimatePresence mode="popLayout"` + konfirmasi sensor mati | Lolos | `FatigueScanDialog.tsx:338–445`, `NoiseCheckDialog.tsx:180–248`, `1440-sensor-dialog.png`, `1440-sensor-manual.png` |
| K10 | Modal privasi FR-10 selalu muncul sebelum `getUserMedia` + `track.stop()` di semua jalur keluar | Lolos | `PrivacyModal.tsx`, `RecoveryClient.tsx:140–170`, `FatigueScanDialog.tsx:55–98`, `NoiseCheckDialog.tsx:50–68`, `1440-consent.png` |

## 2. Anti-Slop (1–20), UI (1–10), Tipografi (1–10), Aksesibilitas (A1–A12), & Gerak (M1–M20)

- **Anti-slop**: 0 hex di komponen (`RecoveryClient`, `AmbientPlayer`, `FatigueScanDialog`, `NoiseCheckDialog`, `PrivacyModal`), 0 `dangerouslySetInnerHTML`, 0 teks `< 14px` (`report.json` `minFont: 14`), 0 overflow di semua 5 viewport (`360/375/768/1024/1440`), 0 tanda seru/kata hiperbolis, tanda kutip melengkung `“ ”`, 0 console error.
- **Tipografi & Aksesibilitas**: Judul dua bobot (`Isi ulang energi`, `01 Pilih sesi 30 detik`), `.mono-slashed` pada nomor langkah (`Langkah 1 / 4`), `role="progressbar"` dengan `aria-valuetext` pada meter bonus 10 sel, `aria-live="polite"` pada status tahan langkah, `prefers-reduced-motion` (`1440-reduced.png`).
- **Gerak**: Lingkaran napas `EASE_IN_OUT` (`motion-breathing.gif`), `RollingNumber` bonus, `M9` `+X%` arc ke tokoh `Lega`, `popLayout` pada dialog sensor.

---

## 3. Sepuluh Kelemahan Putaran 1 & Perbaikan Putaran 2 (6/10 Diperbaiki)

1. **[Diperbaiki]** Panggung kiri `/recovery` menyisakan rongga gelap besar antara angka bonus dan meter 10 sel → diisi blok status sesi tercatat / panduan singkat dalam `bg-stage-well` (`1440-siang.png`).
2. **[Diperbaiki]** Strip `Suara latar` membungkus `"Hujan lembut"` ke baris kedua di desktop → dipadatkan `sm:flex-nowrap` + `Vol` ringkas sehingga 1 baris utuh sejajar (`1440-siang.png`).
3. **[Diperbaiki]** Copy `PrivacyModal.tsx` menuliskan `"pengukuran 5 detik"` walau dipakai untuk sesi napas 32 detik → disamaratakan jadi `"sesi selesai, dibatalkan, atau halaman ditinggalkan"`.
4. **[Diperbaiki]** Sesi berjalan `min-h-[100svh]` meluber di bawah top bar `AppShell` pada `1440×900` → diubah ke `min-h-[calc(100svh-120px)]` agar muat utuh dalam 1 layar (`1440-running.png`).
5. **[Diperbaiki]** Baris protokol di `360px` membungkus 4 baris sempit → ikon & tombol `Mulai` dibuat proporsional (`w-10 h-10`, `!h-10 !px-4`) pada `< sm` (`360.png`).
6. **[Diperbaiki]** Skrip verifikasi G2 diperluas agar membuka & memotret dialog `Scan tingkat lelah` baik fase izin maupun fase manual (`1440-sensor-dialog.png`, `1440-sensor-manual.png`).
7. **[Tercatat untuk review besok]** Pada `1440-running.png`, top bar `AppShell` masih tampil saat sesi berjalan; menyembunyikan top bar via context/state global saat sesi berjalan bisa dipertimbangkan di E8.
8. **[Tercatat untuk review besok]** Uji kamera MediaPipe live & mikrofon dBFS live membutuhkan perangkat fisik & berkas model `/public/mediapipe/` (mode manual & izin ditolak sudah terverifikasi tanpa error).
9. **[Tercatat untuk review besok]** Pengujian audio Web Audio `AmbientPlayer` (brown noise & hujan lembut) secara auditori dilakukan saat uji perangkat fisik.
10. **[Tercatat untuk review besok]** Penambahan tombol `"Lanjut"` manual opsional saat countdown 0 detik untuk aksesibilitas motorik lambat bisa dievaluasi di E8.
