# Review G3 — Epic Landing (`/`)

Tanggal: 2026-12-14 · Branch: `fe/auto-malam` · Commit global sebelumnya: `7a53e23` · Dasar tampilan: `7342cfa` (`E3`, tinggi `5617px` di `1440px`).
Media bukti terkompresi: `docs/epics/EPIC/landing/` (12 PNG + 4 GIF + `report.json`).

## 1. Hasil Verifikasi Otomatis & Kinerja (G4 & G6)
- `npx vitest run`: **127/127** lulus (11 file test)
- `npx tsc --noEmit`: **0 error**
- `npm run lint`: **0 error, 0 warning**
- `npm run build`: **23/23 rute** sukses (Turbopack, Next.js 16.5.1)
- Konsol browser live (`report.json`): **`consoleErrors: []`** (0 error, 0 hydration warning)
- Rahasia di `.next/static`: **`0`** (`SECRET_LEAKS=0`)
- Warna hex di komponen landing & global: **`0`** (`HEX_COUNT=0`), `dangerouslySetInnerHTML`: **`0`**
- Tinggi halaman `1440px`: **`5997px`** siang / `6008px` malam → hanya **`+380px`** di atas `7342cfa` (`5617px`), jauh di bawah batas `+1200px` (`≤ 6817px`)
- Kinerja CPU 4× lebih lambat (`Emulation.setCPUThrottlingRate({ rate: 4 })`): **`88.9 fps`** (target `≥ 50 fps`, terbantu jeda `IntersectionObserver` offscreen di `Character.tsx` & `Battery24.tsx`)
- Overflow mobile `375px`: **`scrollWidth = 375 === innerWidth = 375`** (`0px` overflow)
- Ukuran font terkecil terukur di DOM: **`14px`** (`sub14: []`)

---

## 2. Tabel Bukti Pola Slop Terlarang & Slop 1–20

| # | Kriteria | Status | Bukti |
|---|---|---|---|
| S-Ban 1 | Tanpa grid 3/4 kartu putih seragam berturut-turut; maks 1 grid kartu per halaman | Lolos | `src/app/page.tsx` tepat 7 bagian tanpa grid fitur E3b; hanya 1 baris accordion FAQ & 1 kisi 8 ekspresi di dalam `Stage` Kenalan (`1440-siang-full.png`) |
| S-Ban 2 | Setiap bagian punya 1 visual utama (`Stage` / visual besar), bukan judul + paragraf + kartu kecil | Lolos | Hero `Stage`, Kenalan `Stage`, `01` `AnnotatedBattery` `Stage`, `02` Neraca `Stage`, `03` `WhatIfComparison` `Stage`, `04` `SensorFlowStage` `Stage`, Penutup `Stage` (`1440-siang-full.png`) |
| S-Ban 3 | Wadah bagian selalu `max-w-[1200px]` dalam grid 12 kolom (tanpa kolom sempit 820px) | Lolos | Seluruh 7 bagian memakai `max-w-[1200px]`, termasuk Bagian 6 sensor `7+5` (`src/app/page.tsx:207`, `1440-sec6-sensor.png`) |
| S-Ban 4 | Tanpa judul klise ("Tiga langkah…", "Semua yang kamu butuhkan", "Sederhana, cepat, aman") | Lolos | Judul langsung & konkret di `src/app/page.tsx` & `LandingHero.tsx:101–108` |
| S-Ban 5 | Tanpa label kapital kecil di atas setiap judul, tanpa ikon pojok dekoratif, tanpa "Pelajari lebih lanjut >" | Lolos | Judul dua bobot + indeks `.mono-slashed` (`01`–`04`) saja; tautan spesifik (`Baca rincian privasi`, `Coba scan wajah`, `Coba cek bising`) |
| S-Ban 6 | Teks minimal `14px`, paragraf `16px`, rata kiri (kecuali angka) | Lolos | `report.json` `minFont: 14`, `sub14: []`; seluruh pil & deskripsi `EnergyBalance.tsx` rata kiri (`1440-sec4-neraca.png`) |
| Slop 1–20 | Tanpa hex di komponen, tanpa emoji, tanpa tanda seru, tanpa kata hiperbolis, tanpa `dangerouslySetInnerHTML`, tanpa fade-in saat scroll, tanpa duplikasi legenda | Lolos | `HEX_COUNT=0`, `DANGEROUS_HTML=0`, cek `[a-zA-Z]!` = 0 temuan, `WhatIfComparison.tsx:111` `hideLegend` |

---

## 3. Audit Jumlah Tokoh per Halaman (G2)

| Lokasi di `/` | Jumlah | Keterangan | Bukti |
|---|---|---|---|
| Logo header (`LandingTopBar`) | 1 (24px statis) | Tanpa rAF, tanpa kedip (`blinking={false}`, `reactiveLiquid={false}`) | `LandingTopBar.tsx:41–47` |
| Hero `Stage` (`LandingHero`) | 1 besar (112px) | Unik di DOM, shared `<ViewTransition name="tokoh">` | `LandingHero.tsx:218–230` |
| Bagian 2 Kenalan (`CharacterPlayground`) | 1 besar (148px) + 8 mini (46px) | Diizinkan eksplisit oleh G2 untuk baris 8 ekspresi | `CharacterPlayground.tsx:96–198`, `1440-sec2-tokoh.png` |
| Bagian 3–7 & CTA Akhir | **0** | CTA akhir `Stage` lebar penuh tanpa tokoh | `src/app/page.tsx:314–352`, `1440-sec7-faq-cta.png` |
| Total DOM (`[aria-label*="Tokoh baterai"]`) | **11** | Sesuai persis 1 + 1 + 9 + 0 | `report.json` `characterCount: 11` |

---

## 4. Aksesibilitas (A1–A12) & Katalog Gerak (M1–M20 + G7)

- **A1–A12 (`web-design-guidelines`)**:
  - Skip link `"Lewati ke isi"` (`src/app/page.tsx:45–50`), landmark `<header>`, `<nav aria-label>`, `<main id="isi">`, `<footer>`.
  - Seluruh ikon Lucide dekoratif diberi `aria-hidden="true"`; tombol ikon `ThemeToggleButton` memakai `aria-label` + `aria-pressed` + area sentuh `44×44px` (`ThemeToggleButton.tsx:66–77`).
  - Kontras pada panggung gelap: label 14px penguras di `EnergyBalance.tsx` memakai `text-on-stage` (`15,8:1`) + kotak warna `bg-accent` alih-alih teks merah kecil, sedangkan angka panggung besar `44px–104px` memakai `text-accent`.
  - Seluruh interaksi seret (`BatteryTimeline` `role="slider"`), neraca (`<button aria-pressed>`), FAQ (`aria-expanded` + `aria-controls`), dan `CharacterPlayground` (`<input type="range" aria-valuetext>`) dapat diakses penuh dengan keyboard.
  - `prefers-reduced-motion` diverifikasi langsung (`1440-reduced-sensor.png`): sweep garis scan & goyang air berhenti, menampilkan keadaan akhir bersih; transisi halaman turun ke crossfade 120ms (`globals.css:845–866`).
- **Gerak yang dipakai**:
  - `M1`/`M2` tekan & fokus, `M3` sapuan sel mengisi daya, `M4` geser penanda kopi, `M5` angka bergulir (`RollingNumber`), `M10`–`M13` tokoh berkedip/bernapas/reaksi/tatapan (`gif-kenalan.gif`), neraca live (`gif-neraca.gif`), sweep LED sensor 1× viewport + tombol `"Putar ulang"` (`gif-sensor.gif`), dan `<ViewTransition>` shared `panggung` + `tokoh` + arah `maju`/`mundur` (`gif-view-transition.gif`).

---

## 5. Audit `unslop` & `web-design-guidelines` — Temuan Putaran 1 & Perbaikan Putaran 2 (6/6 Diperbaiki)

1. **[Diperbaiki — Kritis] Overflow kolom kanan Neraca keluar dari `Stage`** (`EnergyBalance.tsx`, tertangkap di Putaran 1 `1440-sec4-neraca.png`): `.btn-press` membawa `white-space: nowrap` dan grid memakai `1fr` tanpa `minmax(0,1fr)` → diganti `grid-cols-[minmax(0,1fr)_172px_minmax(0,1fr)]` + `!whitespace-normal` + `min-w-0` di seluruh kolom & `MiniBattery`. Hasil Putaran 2: 0 overflow.
2. **[Diperbaiki — Kritis] `Ruangan bising` di Neraca menampilkan `+1` alih-alih negatif**: contoh awal `DEFAULT_SCENARIOS[0]` sudah mentok di lantai `4%` → diganti acuan hari kerja menengah (`34%`, `Mulai lelah`) agar keempat penguras bernilai negatif (`-20`, `-11`, `-10`, `-4`) dan keempat pengisi bernilai positif (`+15`, `+8`, `+22`, `+1`) langsung dari `simulate()`.
3. **[Diperbaiki — Kritis] Teks & bar bising terhimpit di `SensorFlowStage.tsx`** (tertangkap di Putaran 1 `1440-sec6-sensor.png`): 3 kolom horizontal di dalam lebar 7 kolom membuat teks membungkus per kata dan kotak bar bising kolaps → diubah menjadi tata letak 2 tingkat lega (Tingkat 1: wajah LED 10 dtk + 12 bar bising 5 dtk; Batas tengah: dinding merah putus-putus + pil hijau `angka saja ↓`; Tingkat 2: JSON angka → Saran AI).
4. **[Diperbaiki — Kritis] React Hydration Error `#418` & angka `4%` terpotong di lipatan awal** (`LandingHero.tsx`, tertangkap oleh logger exception Putaran 2): `useState(Boolean(reduced))` berbeda antara SSR (`null`) dan klien `prefers-reduced-motion: reduce` (`true`), serta delay 420ms memicu roll `100% → 4%` saat pemuatan awal → `displayedPct` langsung memakai `targetPct` (`4%`). Hasil akhir: **`consoleErrors: []`** dan `4%` tajam seketika.
5. **[Diperbaiki — `unslop` Layout & K3]** Panggung Bagian 2 sempat mengintip ~150px di tepi bawah `1440×900` & tombol sekunder hero jatuh ke baris kedua → hero diberi `lg:min-h-[calc(100svh-80px)] lg:flex lg:items-center` dan tautan sekunder dipadatkan menjadi `"Lihat contoh hari Raka"` sehingga 1 baris rapi dan tepat 1 `Stage` di lipatan pertama (`1440-siang-hero.png`).
6. **[Diperbaiki — `unslop` Copy]** Tanda titik di akhir judul H1 dan CTA akhir dihapus (`"sesuai energi, bukan sebaliknya"`, `"Mulai dari hari ini, tanpa akun"`), serta pemisah `·` menggantung di 3 keterangan hero dirapikan.
