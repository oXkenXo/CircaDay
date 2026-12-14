# Review G3 — LANGKAH B: `/recovery` (Isi Ulang Energi)

Tanggal: 14 Desember 2026  
Putaran: **2 putaran penuh** (`G0 → G1 → G2 → G3 → G1 → G2 → G3 → G4`)  
Media bukti (`0,76 MB` total, ≤ 10 MB): [`docs/epics/EPIC/recovery/`](./recovery/)

---

## 1. Tabel Bukti Kepatuhan (DESIGN 4.2, 4.7, 4.9, 8.4, 9.5 & FRONTEND 3)

| Aspek | Status | Bukti |
|---|---|---|
| **Radius tegas 4px** (DESIGN 4.2) | Lolos | `RecoveryClient.tsx`: bingkai kamera `rounded-[4px]`, ringkasan sesi `rounded-[4px]`, kotak ikon protokol `rounded-[4px]`, meter bonus 10 sel `rounded-[6px]` / sel `rounded-[3px]`, `AmbientPlayer.tsx` `rounded-[4px]`. |
| **Permainan bentuk 4.7** (maks 3) | Lolos | 2 tanda khas: (1) sudut kanan atas terpotong `16px/12px` pada seluruh `Stage`, (2) kutub baterai `batteryTerminal` pada `Stage` selesai (tanpa `Battery24`). |
| **Vektor kreatif 4.9** (`orbit`) | Lolos | `<AccentVector variant="orbit" />` di ruang sepi kiri bawah di luar panggung (`1440-recovery-siang.png`, `1440-recovery-malam.png`, `orbitPresent: true`), 0 tumpang tindih wadah/teks. |
| **Tokoh hemat 8.4** (maks 1) | Lolos | Tepat 1 `Character` di `idle` (meter bonus), 1 `Character` di `running` (terisi pelan mengikuti progres), dan 1 `Character` `Lega` di `done`. |
| **Hitung mundur besar & Napas kotak** | Lolos | `RollingNumber` 52px + bentuk napas memuai pada `Tarik`, menahan pada `Tahan` (skala mengikuti fase sebelumnya), menyusut pada `Buang`, `"Langkah 1 dari 4"`, `breathPhasesSeen: ["Tarik","Tahan","Buang"]` (`gif-recovery-napas.gif`). |
| **Selesai → Lega + RollingNumber naik** | Lolos | M9 `+{boost}%` melengkung masuk ke `Character` `Lega` + `RollingNumber` energi naik live + `Mikrofon mati` / `Kamera mati` (`doneReached: true`, `1440-recovery-selesai.png`, `gif-recovery-selesai.gif`). |
| **Suara latar manusiawi A7** | Lolos | `Dengung hangat` (`brown noise`) & `Hujan lembut` (`suara hujan`) berdampingan 2 kolom, `Play`/`Pause` (`Mulai`/`Jeda`/`Lanjut`), bar suara hidup, volume ikon dinamis + `%`. |
| **Audit slop 1–20 + tambahan** | Lolos | `HEX=0`, `DHTML=0`, 0 nomor indeks `01`, 0 teks < 14px (`minFont: 14`, `sub14: []`), 0 overflow (`375px: 0`, `360px: 0`), 0 console error, 4× CPU **`54,6 fps`**. |

---

## 2. Perbaikan Putaran 1 → Putaran 2
1. **Vektor `orbit` sempat menyentuh sudut kiri bawah `Stage`**: digeser keluar ke margin kosong kiri (`xl:block left-3 bottom-6 w-[132px]`) sehingga 100% di ruang sepi tanpa menyentuh wadah (`1440-recovery-siang.png`).
2. **Teks status napas menulis `"Tahan…"` saat fase `"Tarik"`**: disinkronkan menjadi `${breathWord}… ${remainingSec} detik lagi` (`1440-recovery-napas-aktif.png`).
3. **Sesi napas mobile `375px` terlalu tinggi**: ring napas mobile diringkas `236px`/`176px` sehingga seluruh `Stage` muat bersih di `812px` (`375-recovery-napas-aktif.png`).
4. **Metadata protokol mobile terlipat 2 baris karena tombol `"Mulai sesi"` lebar**: tombol mobile menjadi `"Mulai"` (desktop tetap `"Mulai sesi"`), menjaga baris metadata satu baris utuh (`375-recovery-siang.png`).
5. **Menambahkan `orbit` di ruang kosong layar selesai** pada desktop `xl` untuk kesinambungan visual.

---

## 3. Verifikasi G4
- `npx tsc --noEmit`: 0 error
- `npx vitest run`: **131/131 lulus** (termasuk uji `RecoveryClient` vektor `orbit`, tanpa `01`, dan alur `Napas kotak`)
- `npm run lint`: 0 error/warning
- `npm run build`: **23/23 rute** hijau
