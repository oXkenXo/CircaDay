# Review G3 — Epic E3 (`/` Landing Page)

Tanggal: 2026-12-14 · Branch: `fe/auto-malam` · Media bukti: `docs/epics/E3/` (**2,05 MB**, 8 PNG + 2 GIF + `report.json`).
Pengujian otomatis: `npx vitest run` **127/127** (termasuk uji `LandingHero`), `npx tsc --noEmit` 0 error, `npm run lint` 0 error/warning, `npm run build` 23/23 route, `consoleErrors: []`.

---

## 1. Tabel Bukti K1–K10 & Ritme Landing (FRONTEND.md 8.0)

| Kode | Kriteria | Status | Bukti |
|---|---|---|---|
| K1 | 1 bintang di lipatan pertama: `Stage` `stage-hero` + CTA `"Buka simulator"` terlihat tanpa scroll di 1440, 1024, 768, 375, 360 | Lolos | `report.json` `fitsFirstFold: true` pada kelima viewport (`1440-siang.png`, `1024.png`, `360.png`) |
| K2 | Pembagian 5/7 hero & 4/8 sticky neraca tanpa separuh layar kosong | Lolos | `LandingHero.tsx:96–105`, `src/app/page.tsx:86–109`, `1440-full.png` |
| K3 | Maks 1 `Stage` per lipatan | Lolos | Hero `Stage` (`y=120`), `01` `AnnotatedBattery` (`y=1080`), `03` `WhatIfComparison` (`y=2700`), terpisah luas oleh `SectionDivider` & section non-panggung |
| K4 | Ritme bergantian tanpa dua bagian berurutan bersusunan sama | Lolos | 5/7 (`bg`) → lebar penuh (`surface`) → 4/8 sticky (`bg`) → puncak lebar (`band`) → kolom sempit 820px (`bg`) → penutup bukit (`band`) (`1440-full.png`) |
| K5 | Bagian 2 baterai beranotasi gaya manual teknis tanpa tabrakan | Lolos | `AnnotatedBattery.tsx`, `1440-full.png` (`Batas kopi`, `HP off`, `Waktu tidur` berjarak bersih) |
| K6 | Bagian 3 Neraca energi divergen dari sumbu nol, semua nilai dari `DEFAULT_CONSTANTS` | Lolos | `EnergyBalance.tsx:21–80`, `1440-full.png` (sumbu nol vertikal utuh kiri/kanan) |
| K7 | Bagian 4 perbandingan 2 baterai penuh dengan sel membaik `↑` + CTA ke `/hari-ini?demo=1&gimana=...` | Lolos | `WhatIfComparison.tsx`, `1440-full.png`, `motion-compare-toggle.gif` |
| K8 | Bagian 5 diagram privasi semua label ≥ 15px + tautan `/privacy` | Lolos | `PrivacyDiagram.tsx` (`text-[15px]` & `text-[16px]`, 0 `text-[13px]`), `report.json` `minFont: 14` |
| K9 | Manipulasi langsung penanda kopi di hero (`role="slider"` + `"Tanpa kopi"`) tanpa menulis ke store | Lolos | `LandingHero.tsx`, `motion-hero-coffee.gif`, `components.test.tsx` lulus |
| K10 | Penutup lanskap bukit satu hue + tokoh 96px `Segar` berdiri di puncak bukit | Lolos | `src/app/page.tsx:194–205`, `1440-full.png` |

## 2. Tabel Bukti Anti-Slop (1–20) & Khusus Landing

| # | Indikator | Status | Bukti |
|---|---|---|---|
| 1 | Tanpa warna hex di komponen | Lolos | Seluruh `src/components/landing/**` & `src/app/page.tsx` memakai token CSS |
| 2 | Tanpa eyebrow/pil di atas H1, tanpa "Powered by AI", tanpa ✨ | Lolos | `LandingHero.tsx:99–108`, `1440-siang.png` |
| 3 | Tanpa 3 kartu fitur berikon / testimoni / statistik karangan | Lolos | Semua angka berasal dari `simulate()` & `DEFAULT_CONSTANTS` |
| 4 | Tanpa tanda seru / kata hiperbolis di teks UI | Lolos | Seluruh copy `page.tsx` & `landing/**` memakai kamus `DESIGN.md` 14 |
| 5 | Tanpa teks `< 14px` (diperbaiki dari 13px di v1) | Lolos | `report.json` `minFont: 14` di semua 5 breakpoint |
| 6 | Tanpa scroll horizontal di 375px & 360px | Lolos | `report.json` `innerWidth: 360`, `scrollWidth: 360`, `overflow: 0` (`360.png`) |
| 7 | Tanpa animasi fade/slide saat scroll (slop #19) | Lolos | Nol `whileInView`; bagian bawah hero tampil langsung |
| 8 | Tanpa `dangerouslySetInnerHTML` | Lolos | 0 kemunculan di `src/components/landing/**` & `src/app/page.tsx` |
| 9 | Tanpa duplikasi legenda di perbandingan 2 baterai | Lolos | `WhatIfComparison.tsx:107` (`hideLegend` pada baris atas), `1440-full.png` |
| 10 | Bebas error konsol & runtime | Lolos | `report.json` `consoleErrors: []` |

## 3. UI (1–10), Tipografi (1–10), Aksesibilitas (A1–A12), Gerak (M1–M20), & DESIGN 12–13

- **UI & Tipografi**: CTA 56px `"Buka simulator"` (`h-14 text-[17px]`), judul editorial dua bobot + indeks `.mono-slashed` (`01`–`04`), H1 `text-balance` 4 baris rapi di desktop & 3 baris di 360px (`1440-siang.png`, `360.png`), tanda kutip melengkung `“Saran lokal”`, `tabular-nums` pada semua persentase & skor tidur.
- **Aksesibilitas A1–A12**: Skip link `"Lewati ke isi"`, `aria-live="polite"` ter-debounce 500ms di hero, `role="slider"` + keyboard di penanda kopi hero, `role="img"` + `aria-label` deskriptif di `AnnotatedBattery`, `prefers-reduced-motion` (`1440-reduced.png`), pembeda buta warna (`−` & `◆`) di legenda & sel.
- **Gerak M1–M20**: Urutan pembuka hero ≤ 1,6 dtk dapat diinterupsi (`M1`/`M4`), seret penanda kopi langsung (`M5/M6/M7/M12/M13` di `motion-hero-coffee.gif`), kontrol segmen `layoutId` + angka bergulir di perbandingan (`motion-compare-toggle.gif`).

---

## 4. Sepuluh Kelemahan Putaran 1 & Perbaikan Putaran 2 (8/10 Diperbaiki)

1. **[Diperbaiki — Kritis]** Di `375px` & `360px`, `WhatIfComparison` `SegmentedControl` melebar ke `459px` sehingga halaman mobile mengecil dengan ruang putih kanan → label dipadatkan (`Kopi 13.00`, `HP off 22.00`, `Tidur 20 mnt`) + pembungkus `max-w-full overflow-x-auto`, hasil `innerWidth === scrollWidth === 360` (`360.png`).
2. **[Diperbaiki]** Baris atas `WhatIfComparison` menampilkan legenda warna duplikat dan penanda `19.00` (batas kopi) alih-alih `16.00` → ditambah prop opsional `hideLegend` di `Battery24.tsx` + dipasang `lastCaffeineTime={16}` vs `13` dan `+4 poin` (`1440-full.png`).
3. **[Diperbaiki]** H1 landing terpecah jadi 5 baris (`benar-` / `benar habis.`) pada `1440px` → ukuran fluida disesuaikan (`clamp(2.15rem, 1.4rem + 2.1vw, 3.4rem)`) menjadi 4 baris seimbang (`1440-siang.png`).
4. **[Diperbaiki]** Deskripsi `EnergyBalance` rata kiri penuh sehingga memutus sumbu nol tengah → pada `sm+` deskripsi penguras rata kanan di kiri sumbu dan pengisi rata kiri di kanan sumbu, membentuk neraca simetris utuh (`1440-full.png`).
5. **[Diperbaiki]** Tokoh 96px penutup melayang cukup jauh di atas bukit → diposisikan tepat berdiri di puncak bukit hijau (`bottom-[82px] sm:bottom-[118px]`, `1440-full.png`).
6. **[Diperbaiki]** Label `Batas kopi (19.00)` di `AnnotatedBattery` terlalu dekat ke garis `HP off (23.30)` → digeser `textAnchor="end"` ke kiri garisnya dengan jarak lega (`1440-full.png`).
7. **[Diperbaiki]** Di `1024px`, tombol `"Tanpa kopi"` jatuh ke baris kedua di bawah teks contoh hero → baris dirapikan `sm:flex-nowrap` + teks dipadatkan sehingga 1 baris rapi (`1024.png`).
8. **[Diperbaiki]** Label diagram privasi & catatan kopi di v1 memakai `13px` → seluruhnya dinaikkan ke `15px`/`14px` (`report.json` `minFont: 14`).
9. **[Tercatat untuk review besok]** Pada `1440-malam.png`, panggung gelap duduk di atas latar malam gelap (`bg`) dengan batas `stage-edge` tipis; keterbacaan baik namun kontras bingkai luar panggung di tema malam bisa dicek lagi di E8.
10. **[Tercatat untuk review besok]** Pengukuran skor Lighthouse mobile (`Performance ≥ 95`, `Accessibility ≥ 95`) dijadwalkan di putaran audit akhir E8.

