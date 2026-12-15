# Review G3 — PAKET D: FR-49 Mode kerja

Tanggal: 15 Desember 2026
Media bukti (7 screenshot + `report.json`): `docs/epics/EPIC/fr49/`

## 1. Tabel bukti kriteria README 7 & FRONTEND 8.1

| Kriteria | Status | Bukti |
|---|---|---|
| Pemicu Mode kerja di zona KONDISIMU + satu `WorkModeBar` di `/hari-ini` | Lolos | `WorkModeTrigger` di bawah Cek kondisimu (`1440-pemicu-mode-kerja.png`); state dibagi lewat `workModeStore` tanpa persist, satu `WorkModeBar` di `TodayClient.tsx` |
| Modal privasi FR-12 dulu, lalu pilihan sesi `25 / 50 menit` & interval `15 / 25 menit` | Lolos | `PrivacyConsentView` sebelum pengaturan (`1440-sheet-atur.png`), diuji di CDP & unit test `components.test.tsx` |
| Pita menempel di bawah layar (`fixed bottom-0`), ikon jeda/stop, toast naik di atas pita | Lolos | CDP 1440 (`barTop: 843`, `barBottom: 900`, `toastBottom: 820`, `toastAboveBar: true`, `--workmode-offset: 56px`, `1440-pita-aktif-siang.png`, `1440-pita-aktif-malam.png`) & 375 (`barBottom: 812`, `toastAboveBar: true`, tombol `44×44px`, `overflow: 0`, `375-pita-aktif-siang.png`, `375-pita-aktif-malam.png`) |
| Cek kamera ±10 detik memakai pipeline MediaPipe + pratinjau 160×120 + semua track berhenti | Lolos (perangkat kamera uji Chromium) | CDP dengan `--use-fake-device-for-media-stream`: `getUserMediaCalls: 1`, `<video>` aktif (`640×480`, pratinjau `160×120` + cincin hitung mundur di atas pita pada `1440-cek-kamera-pratinjau.png`), setelah 10 detik pratinjau menutup sendiri (`hasVideo: false`), **`liveTracks: 0`**, **`endedTracks: 1`**, hasil satu baris muncul di pita, dan saat dihentikan toast `"Mode kerja dihentikan · 1 cek · kamera mati."` |
| Klasifikasi menunduk (`pitch > 20°` ≥ 60% frame), terlalu dekat (`> 45%`), jadwal cek penutup 1 mnt sebelum akhir, & tab tersembunyi | Lolos (unit test; webcam fisik tinggal cek manual) | `src/lib/sensors/workMode.test.ts` (**13 test**) + `WorkModeBar.tsx` (`visibilitychange` memanggil `stopAllMedia()` & menunda cek hingga tab terlihat); uji webcam fisik wajah menunduk `> 20°` perlu dicek langsung di laptop ber-webcam |
| Tanpa error console & tanpa slop | Lolos | CDP `consoleErrors: []`, `minFont: 14`, `HEX=0`, `dangerouslySetInnerHTML=0`, `SECRET_LEAKS=0` di `.next/static` |

## 2. Penyelesaian dari commit WIP `23e0a99`
- Menjalankan verifikasi penuh: `npx tsc --noEmit` (0), `npx vitest run` (**165/165**, termasuk 13 test `workMode.test.ts` + 1 test komponen `WorkModeTrigger & WorkModeBar` di `components.test.tsx`), `npm run lint` penuh (0), dan `npm run build` (**24/24 rute**).
- Memperbaiki teks status mobile `< sm` pada pita bawah `WorkModeBar.tsx` (`Cek 13.22 · 25 menit`) agar jam cek berikutnya tidak terpotong `"13...."` di layar `375px`, serta menaikkan tombol ikon Jeda/Stop ke `44×44px` (`w-11 h-11`).
- Menguji siklus cek kamera 10 detik + pemuatan MediaPipe + `track.stop()` nyata di Chrome CDP dengan perangkat video uji Chromium, dan menyimpan 7 screenshot bukti (`1440` & `375`, siang & malam, sheet atur, dan pratinjau kamera aktif) di `docs/epics/EPIC/fr49/`.
- Mencatat perpindahan pita ke bawah layar di `FRONTEND.md` 8.1, `docs/DECISIONS.md`, dan `docs/PROGRESS.md`.

## 3. Verifikasi akhir
- `npx tsc --noEmit`: **0 error**
- `npx vitest run`: **165/165 lulus** (13 file test)
- `npm run lint`: **0 error/warning**
- `npm run build`: **24/24 rute hijau**
- Audit statis: `HEX=0`, `dangerouslySetInnerHTML=0`, `SECRET_LEAKS=0`
- CDP: `overflow: 0` (375px), `toastAboveBar: true` (1440 & 375), `liveTracks: 0 / endedTracks: 1` setelah cek 10 detik, `consoleErrors: []`.
