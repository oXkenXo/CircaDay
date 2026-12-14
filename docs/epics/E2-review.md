# Review G3 — Epic E2 (`/hari-ini` Simulator Utama)

Tanggal: 2026-12-14 · Branch: `fe/auto-malam` · Media bukti: `docs/epics/E2/` (**2,66 MB**, 11 PNG + 3 GIF + `report.json`).
Pengujian otomatis: `npx vitest run` **127/127**, `npx tsc --noEmit` 0 error, `npm run lint` 0 error/warning, `npm run build` 23/23 route hijau, `consoleErrors: []`.

---

## 1. Tabel Bukti K1–K10 (Komposisi & Hirarki)

| Kode | Kriteria | Status | Bukti |
|---|---|---|---|
| K1 | 1 bintang per lipatan: Panggung 12 kolom (`Stage`) | Lolos | `TodayClient.tsx:607–845`, `1440-siang.png`, `1024.png` (`stageBottom: 703px < 768px`) |
| K2 | Pembagian 7/5 sejajar impas (`items-stretch`, `flushDiff: 0`) | Lolos | `TodayClient.tsx` area kerja, `1440-demo.png`, `report.json` (`flushDiff: 0` di 1440 & 1024) |
| K3 | Tidak ada 2 panggung gelap bertumpuk dalam satu lipatan | Lolos | Hanya 1 `Stage` di puncak; panel bawah memakai `Panel` terang (`bg-surface`) |
| K4 | Pembatas kreatif antar bagian (`SectionDivider`) | Lolos | `SectionDivider` `ticks` (accentDot), `wave`, dan `notch` terlihat di `1440-demo.png` |
| K5 | Kalimat hari ini 1 kalimat interaktif menggantikan form panjang | Lolos | `TodaySentencePanel.tsx:80–310`, `1440-popover.png`, `motion-token-edit.gif` |
| K6 | Form tambah tugas tertutup default (1 baris input + Enter) | Lolos | `TaskListPanel.tsx`, `1440-demo.png` (form beban & jam hanya terbuka saat fokus/ketik via `AnimatePresence`) |
| K7 | Tombol “Atur jadwal otomatis” hanya muncul saat ≥ 2 tugas belum selesai | Lolos | `TaskListPanel.tsx` (`incompleteCount >= 2`), tampil di `1440-demo.png`, tersembunyi di keadaan kosong `1440-full.png` |
| K8 | Panel Kopi punya 3 tombol Tambah cepat 1 baris + popover katalog | Lolos | `CaffeineSection.tsx:337–360`, `1440-demo.png` (`grid-cols-3` simetris tanpa bungkus ganjil) |
| K9 | Manipulasi langsung di garis waktu (seret Kopi / HP off / Tidur siang + keyboard) | Lolos | `TodayClient.tsx`, `motion-gimana-drag.gif`, `components.test.tsx` (`role="slider"`) |
| K10 | Kartu cek kondisimu penuh 12 kolom dengan 3 segmen sejajar | Lolos | `TodayClient.tsx` (`05 Cek kondisimu`), `1440-demo.png` |

## 2. Tabel Bukti Anti-Slop (1–20)

| # | Indikator | Status | Bukti |
|---|---|---|---|
| 1 | Tanpa warna hex di komponen | Lolos | Seluruh `src/components/today/**` hanya memakai token CSS `DESIGN.md` |
| 2 | Tanpa gradien ungu / neon dekoratif | Lolos | `1440-siang.png`, `1440-malam.png` (aksen murni crimson & hijau token) |
| 3 | Tanpa ikon dekoratif tidak bermakna (Zap dihapus dari Kopi) | Lolos | `CaffeineSection.tsx` tidak mengimpor `Zap`; hanya `Coffee`/`CupSoda`/`Leaf` sesuai jenis |
| 4 | Tanpa emoji / label “New ✨” / sparkle pada AI | Lolos | `SourceLabel.tsx` polos 14px `"Dari AI"` / `"Saran lokal"` (`1440-demo.png`) |
| 5 | Tanpa badge pil warna-warni bertumpuk | Lolos | Tidak ada pil berwarna di `InsightPanel`, `TaskListPanel`, `CaffeineSection` |
| 6 | Tanpa tanda seru / kata hiperbolis di teks UI | Lolos | Seluruh teks di `TodayClient`, `TodaySentencePanel`, `InsightPanel` netral Bahasa Indonesia |
| 7 | Istilah zona konsisten (`Segar`/`Cukup`/`Mulai lelah`/`Kehabisan`) | Lolos | `InsightPanel.tsx:20–26` menormalisasi istilah `Kritis` → `Kehabisan` (`1440-demo.png`) |
| 8 | Tanpa `dangerouslySetInnerHTML` | Lolos | Teks AI/catatan dirender sebagai JSX teks biasa (`InsightPanel.tsx:74–79`) |
| 9 | Tanpa kerangka shimmer/pulse berisik | Lolos | `InsightPanel.tsx:54–58` kerangka diam `bg-band` tanpa `animate-pulse` |
| 10 | Tanpa kartu kosong berongga atau tinggi timpang | Lolos | `report.json` `flushDiff: 0` di desktop 1440 & 1024 |
| 11 | Tanpa teks `< 14px` | Lolos | `report.json` `minFont: 14` di semua 6 pemeriksaan (1440/1024/768/375/360) |
| 12 | Tanpa scroll horizontal di mobile 360px/375px | Lolos | `report.json` `overflow: 0` di `360-siang` dan `375-siang` |
| 13 | Tanpa elemen muncul mendadak saat tombol diklik | Lolos | `AnimatePresence` di `TodayClient`, `TodaySentencePanel`, `TaskListPanel`, `CaffeineSection`, `InsightPanel` |
| 14 | Tanpa angka panggung merah saat bukan zona Kehabisan | Lolos | `TodayClient.tsx:534` (`isCritical = shownZoneAtBed === "Kritis"`), `1440-siang.png` (`33%` putih), `1440-demo.png` (`4%` crimson) |
| 15 | Tanpa potongan label `Kesiapan tidur` | Lolos | `report.json` `hasKesiapanFull: true` di semua viewport, `360.png` utuh |
| 16 | Tanpa `tracking-widest` / ALL CAPS | Lolos | Semua judul memakai sentence case dua bobot |
| 17 | Tanda kutip melengkung `“ ”` di copy Indonesia | Lolos | `CaffeineSection.tsx:223` (`“Isi sendiri”`), `TodaySentencePanel.tsx` |
| 18 | Tanpa overlay mengaburkan bintang | Lolos | Popover skenario & token menutup dengan Escape/klik luar (`1440-gimana.png`, `1440-popover.png`) |
| 19 | Tanpa `<select>` bawaan kasar | Lolos | `TaskListPanel.tsx` & `TimeInput.tsx` memakai `appearance-none` + `ChevronDown` `right-3.5` |
| 20 | Bebas error konsol & runtime | Lolos | `report.json` `consoleErrors: []` |

## 3. UI (1–10), Tipografi (1–10), Aksesibilitas (A1–A12), Gerak (M1–M20), & Panggung (DESIGN 12–13)

- **UI 1–10**: Target sentuh ≥ 44px (`.hit` & `h-11`/`h-12`), fokus terlihat di panggung (`focus-stage`) dan permukaan terang, keadaan kosong/bawaan/demo/loading/rate-limit tersedia (`TodayClient.tsx`, `InsightPanel.tsx`, `1440-full.png`, `1440-demo.png`).
- **Tipografi 1–10**: Judul dua bobot (`bold text-ink` + `font-normal text-ink-2`) dengan nomor indeks `.mono-slashed` (`01`–`05`), `tabular-nums` (`.tabular`) di semua angka/jam/mg, `max-w-[68ch]` pada kalimat & saran, `whitespace-nowrap` pada `SourceLabel` & tanda baca token.
- **Aksesibilitas A1–A12**: `<h1>` sr-only semantik, `aria-live="polite"` pada angka panggung & `SourceLabel`, navigasi panah 24 sel + `role="slider"` penanda garis waktu (`components.test.tsx`), `prefers-reduced-motion` (`1440-reduced.png`), pembeda zona non-warna (`−` & `◆` di `1440-demo.png`).
- **Momen Gerak M1–M20 dipakai**:
  - `M3/M4/M5/M6/M7/M18` pada `Battery24` + `RollingNumber` (`motion-gimana-drag.gif`, `motion-token-edit.gif`).
  - `M10/M11/M12/M13` pada `Character` 600 bit LED (`1440-siang.png`, `1440-malam.png`, DPR-resync mulus di `360.png`/`375.png`).
  - `M16` centang tugas SVG `pathLength` (`TaskListPanel.tsx`, `motion-task-check.gif`).
- **DESIGN 12 & 13**: 1 `Stage` per lipatan, batas kopi & sisa kafein 1 baris, motif vektor 1px di sudut kartu (`Panel`/`Stage`), pratinjau `MiniBattery` di popover `Pilih skenario` (`1440-gimana.png`).

---

## 4. Sepuluh Kelemahan Putaran 1 & Perbaikan Putaran 2 (8/10 Diperbaiki)

1. **[Diperbaiki]** Angka `33%` (`Mulai lelah`) berwarna merah crimson padahal belum `Kehabisan` → dipisah `isCritical = shownZoneAtBed === "Kritis"` (`TodayClient.tsx:534`).
2. **[Diperbaiki]** Kanvas `Character` DPR=2 buram sebagian saat beralih dari viewport DPR=1 ke mobile DPR=2 → auto-resync `canvas.width`/`height` + `ctx.setTransform` di loop rAF (`Character.tsx:766–777`, terbukti jernih di `360.png` & `375.png`).
3. **[Diperbaiki]** Header panggung mobile (`360px`/`375px`) memotong kalimat penyebab dengan `line-clamp-2` dan menumpuk 3 baris tombol → disusun ulang: baris 1 `[33% + Character 76px]`, baris 2 penyebab penuh tanpa potong, baris 3 `Kesiapan tidur 100 · Lihat detail >`, tinggi panggung turun `755px → 695px`.
4. **[Diperbaiki]** Judul `03 Saran untukmu langkah utama` + `Saran lokal` membungkus 2 baris di kolom 5 (`1440-demo.png`) → dipadatkan menjadi `03 Saran untukmu` + `SourceLabel` `whitespace-nowrap shrink-0`.
5. **[Diperbaiki]** Istilah legacy `"Kritis"` muncul di headline saran lokal (`"Energi di zona Kritis, butuh jeda"`) → dinormalisasi di `InsightPanel.tsx:20–26` menjadi `"Kehabisan"` sesuai kamus `DESIGN.md` 14.
6. **[Diperbaiki]** Tombol `Tambah cepat` di `Kopi hari ini` membungkus ganjil 2+1 (`+ Kopi susu` jatuh sendiri) → dijadikan `grid-cols-3` simetris 1 baris (`CaffeineSection.tsx:340`).
7. **[Diperbaiki]** Popover durasi tidur menduplikasi teks `"5 j"` dan `"Geser jam tidur 5 jam"` → disatukan jadi 1 baris stepper `− 5,0 jam +` + slider bersih (`TodaySentencePanel.tsx:125–176`, `1440-popover.png`).
8. **[Diperbaiki]** Tanda koma/titik di `Kalimat hari ini` berjarak dari `ValueToken` dan bisa terpisah di baris baru → dibungkus `whitespace-nowrap` bersama token (`TodaySentencePanel.tsx`).
9. **[Tercatat untuk review besok]** Pada layar 360px sangat sempit, tombol `Gimana kalau` dan `Pilih skenario ▾` masih membungkus 2 baris karena panjang teks tombol + padding 16px (tetap terbaca rapi & target sentuh 44px terjaga).
10. **[Tercatat untuk review besok]** `DetailSheet` & `CheckinSheet` memakai `Sheet` dasar dari E1; pemolesan visual tombol segmen `CheckinSheet` memakai `SegmentedControl` bisa diselaraskan di putaran polesan akhir E8.

