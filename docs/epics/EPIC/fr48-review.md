# Review G3 — PAKET C: FR-48 Energi Sekarang (live) + FR-36 Pengingat

Tanggal: 15 Desember 2026
Media bukti (4 screenshot): `docs/epics/EPIC/fr48/`

## 1. Tabel bukti kriteria README 7

| Kriteria | Status | Bukti |
|---|---|---|
| FR-48: persen "sekarang" berubah tanpa reload saat jam berganti | Lolos | `useLiveEnergy` + `energyAtClock()` (interpolasi linear kurva 25 titik, melingkar 24 jam); baris panggung "Energimu sekarang **46%** · Cukup / Sekarang 11.55" (`1440-energi-sekarang.png`); angka memakai `RollingNumber` |
| FR-48: `document.title` memuat persen | Lolos | CDP: `title: "46% · Hari ini — CircaDay"` |
| FR-48: berhenti saat tab tersembunyi | Lolos | `visibilitychange`: timer di-`clearTimeout` saat `hidden`, `tick()` langsung saat `visible` (sinkron ulang) |
| FR-48: zona/tokoh/headline berganti otomatis | Lolos | `live.zone` → label zona di baris sekarang; zona panggung & tokoh sudah reaktif dari `shownResult` (tidak di-reload) |
| FR-36: sakelar 3 pengingat, satu store dengan /settings | Lolos | `reminderStore` (`circaday:v1:reminders`) dipakai `ReminderRow` (hari-ini) & `SettingsClient` (panel Pengingat); 3 sakelar, jam dari hasil mesin: `Batas kopi (19.00)`, `30 menit sebelum Kehabisan`, `Waktunya lepas layar (23.30)` (`1440-pengingat.png`) |
| FR-36: sheet penjelasan dulu, baru `requestPermission()` | Lolos | CDP klik sakelar → `sheet: true`, teks "Izinkan notifikasi?" + "Tidak ada server push" (`1440-sheet-pengingat.png`); permintaan izin hanya di tombol sheet |
| FR-36: jadwal `setTimeout` lokal dihitung ulang saat hasil mesin berubah | Lolos | `useEffect([targets, reminders])` menghitung ulang semua timer; `reminderDelayMs()` (unit test 6 kasus: 4 jam, 0,75 jam, 1,5 jam, melingkar besok 23 jam, null tanpa kopi, null tanpa Kehabisan) |
| FR-36: izin ditolak / API tidak ada → tanpa error | Lolos | `supported` via `useSyncExternalStore` (baris disembunyikan bila API tidak ada); izin `denied` → sakelar kembali mati + teks "Izin ditolak di browser."; 0 error console (CDP `Log.entryAdded` kosong) |
| Unit test baru | Lolos | `src/lib/liveEnergy.test.ts` **10 test** (4 interpolasi/ zona + 6 jadwal); total suite **151/151** |

## 2. Perbaikan selama pengerjaan
- Hydration mismatch `ReminderRow` (server `supported=false`, klien `true`) → diperbaiki dengan `useSyncExternalStore` (SSR snapshot `false`) + `useEffect` untuk `Notification.permission`, bukan initializer yang membaca `window`.
- ID ganda `#ingatkan` (zona Lakukan ini dirender dua kali: desktop + mobile) → diganti `data-reminder-row` (hanya satu yang terlihat, `visible: 1`).
- `useLiveEnergy` & `ReminderRow` memicu lint `react-hooks/set-state-in-effect` → setState dipindah ke `setTimeout(0)` / cleanup ref.

## 3. Verifikasi
- `npx tsc --noEmit`: 0 error
- `npx vitest run`: **151/151 lulus** (10 test baru)
- `npm run lint`: 0 error/warning
- `npm run build`: 23/23 rute hijau
- CDP: `title` memuat persen, 3 sakelar + sheet izin, `consoleErrors: []`, overflow 0 (1440 & 375).