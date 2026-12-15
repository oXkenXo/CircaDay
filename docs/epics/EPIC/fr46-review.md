# Review G3 — PAKET A: FR-46 Onboarding 30 Detik

Tanggal: 15 Desember 2026
Media bukti (4 screenshot): `docs/epics/EPIC/fr46/`

## 1. Tabel bukti kriteria README 7

| Kriteria | Status | Bukti |
|---|---|---|
| FR-46: di jendela penyamaran, `/hari-ini` tidak menampilkan angka energi sebelum 3 pertanyaan dijawab | Lolos | CDP storage dibersihkan (`localStorage.clear` + cookie dihapus): `angkaEnergi: 0`, `onboarding: true`, 3 bar indikator, pertanyaan "Jam berapa kamu bangun tadi?" (`1440-onboarding.png`, `375-onboarding.png`) |
| FR-46: data contoh selalu berlabel | Lolos | `Lewati, pakai contoh hari` → `dataContoh: true` + tombol `Kosongkan` (`1440-lewati-contoh.png`); pita yang sama dipakai preset & Mode demo (tak diubah) |
| Setiap jawaban langsung mengisi sel baterai | Lolos | `OnboardingPreviewBattery`: sel menyala dari jawaban sementara (`data-onboarding-preview`); setelah "Lihat baterai" → `selTerisi: 23`, `angkaEnergi: 1` (`1440-setelah-jawab.png`) |
| 3 pertanyaan satu per satu meluncur horizontal, indikator 3 bar (bukan "1/3") | Lolos | `OnboardingQuestions.tsx`: `AnimatePresence` x ±36px arah maju/mundur; indikator = 3 bar tipis `scaleX` terisi (CDP `barIndikator: 3`, tanpa teks "1/3") |
| Field belum diisi → "belum diisi" di kalimat hari ini | Lolos | `TodaySentencePanel` prop `unfilledFields` + `ValueToken` varian `unfilled` (dotted, ink-2) → `belumDiisi: true` setelah onboarding |
| Nilai netral disebut di "Lihat detail" | Lolos | `DetailSheet` prop `neutralNotes`: "durasi layar 6 jam (sedang); HP off 22.00; kondisi pikiran biasa" |
| Daftar tugas kosong bawaan + keadaan kosong | Lolos | Tidak ada tugas dibuat onboarding; zona Lakukan ini tetap menampilkan "Isi kondisimu dulu…" (tak diubah) |
| Panel di dalam panggung (bukan modal) | Lolos | Panel pertanyaan dirender di dalam `Stage` (`1440-onboarding.png`), bukan Sheet |

## 2. Perubahan utama
- `TodayClient.tsx`: keadaan kosong lama (kerangka + tokoh Cukup + 2 tombol) diganti onboarding; `handleOnboardingComplete` membangun log dari jawaban; `handleOnboardingSkip` → contoh hari berpita.
- Komponen baru: `OnboardingQuestions.tsx` (3 langkah + bar indikator), `OnboardingPreviewBattery.tsx` (24 sel kosong dashed → menyala per jawaban).
- `TodaySentencePanel.tsx`: prop `unfilledFields` + catatan nilai netral; `ValueToken.tsx`: varian `unfilled`.
- `DetailSheet.tsx`: prop `neutralNotes`.
- `createDefaultDailyLog` TIDAK lagi dipakai untuk tampilan pertama — hanya sebagai basis log setelah jawaban (wake/sleep/kopi ditimpa).

## 3. Verifikasi
- `npx tsc --noEmit`: 0 error
- `npx vitest run`: 141/141 lulus
- `npm run lint`: 0 error/warning
- `npm run build`: 23/23 rute hijau
- CDP penyamaran 1440 & 375: `scrollW === innerW` (375: `375===375`), onboarding tampil, 0 angka energi, overflow 0.
