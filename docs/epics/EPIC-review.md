# Review G3 — EPIC CircaDay (Bentuk Tegas & Gerak Tanpa Kaku)

Tanggal: 2026-12-14 · Branch: `fe/auto-malam` · Dasar revisi: `1d1d061` (`DESIGN.md` 4.2, 4.7, 4.8, 8.4, 9.4–9.6 & `FRONTEND.md` 2, 3, 20).

---

## Langkah 1 — Global & Landing (`/`)

Media bukti terkompresi: `docs/epics/EPIC/landing/` (12 PNG + 4 GIF + `report.json`).

### 1. Hasil Verifikasi Otomatis & Kinerja (G4 & G6)
- `npx vitest run`: **127/127** lulus (11 file test, termasuk uji `Stage` chamfer/offsetBlock/batteryTerminal + `Panel` 4px)
- `npx tsc --noEmit`: **0 error**
- `npm run lint`: **0 error, 0 warning**
- `npm run build`: **23/23 rute** sukses (Next.js 16.5.1 Turbopack)
- Konsol browser live (`report.json`): **`consoleErrors: []`** (0 error, 0 hydration mismatch)
- Rahasia di `.next/static`: **`0`** (`SECRET_LEAKS=0`) · Warna hex di komponen: **`0`** (`HEX=0`) · `dangerouslySetInnerHTML`: **`0`**
- Tinggi `1440px`: **`6167px`** siang & malam (`+550px` dari `7342cfa` `5617px`, di bawah batas `+1200px`)
- Kinerja CPU 4× lebih lambat (`Emulation.setCPUThrottlingRate({ rate: 4 })`): **`141,5 fps`** (target `≥ 50 fps`)
- Ukuran font minimum terukur di DOM: **`14px`** (`sub14: []` di 1440 & 375, siang & malam)
- Overflow mobile `375px`: **`scrollWidth = 375 === innerWidth = 375`** (`0px` overflow)

### 2. Tabel Bukti Slop 1–20 + Tambahan Revisi 14 Des

| # | Kriteria | Status | Bukti |
|---|---|---|---|
| 1–20 | Slop 1–20 (`FRONTEND.md` 3): tanpa hex, tanpa emoji, tanpa sparkle AI, tanpa tanda seru, tanpa kata `"nyata"`/`"optimal"`/`"luar biasa"`, tanpa fade-in scroll, tanpa border kiri berwarna, tanpa 3 kartu fitur | Lolos | Grep `nyata\|sesungguhnya\|luar biasa\|optimal\|Pelajari lebih lanjut` = `0`; `HEX=0`; `src/app/page.tsx` 7 bagian tanpa grid kartu fitur |
| R1 | Radius wadah tegas `≤ 6px` (`Stage`/`Panel`/input/select/tooltip/popover/toast/token = `4px`, sheet/modal = `6px`, legenda = `2px`) | Lolos | `globals.css:52–56`, `Stage.tsx`, `Panel.tsx:59`, `Sheet.tsx:35–36`, `Toast.tsx:110`, `ValueToken.tsx:30`, `TimeInput.tsx:46`, `Battery24.tsx:631,777`, `LandingFaq.tsx:43` |
| R2 | Tanpa motif vektor di sudut kartu (`motif` dihapus total) & tanpa `SectionDivider` (file dihapus) | Lolos | `SectionDivider.tsx` dihapus; grep `SectionDivider\|motif=` = 0 pemakaian kode di seluruh `src/**` |
| R3 | Pemisah bagian memakai pergantian latar lebar penuh `bg ↔ band` / ruang 96px/64px / garis rambut polos (DESIGN 4.8) | Lolos | `src/app/page.tsx`: `bg` (Hero) → `band` (Kenalan) → `bg` (24 sel) → `band` (Neraca) → `bg` (Perubahan kecil) → `band` (Sensor) → `bg` (FAQ + CTA) (`1440-siang-full.png`) |
| R4 | Tanpa nomor indeks bagian (`01`–`04`) di landing maupun baris alur | Lolos | `src/app/page.tsx` & `LandingHero.tsx:314–349` bebas nomor dekoratif; judul tetap editorial dua bobot |
| R5 | Wadah bagian selalu `max-w-[1200px]` dalam grid 12 kolom; maks 1 grid kartu seragam; teks rata kiri `≥ 14px` | Lolos | Seluruh 7 bagian `max-w-[1200px]`, `report.json` `minFont: 14`, `sub14: []`; Neraca kiri & kanan rata kiri (`1440-sec4-neraca.png`) |

### 3. Tabel Tanda Khas Permainan Bentuk (DESIGN 4.7 — Maks 3 per Halaman)

| # | Tanda Khas 4.7 | Lokasi di Landing (`/`) | Kepatuhan | Bukti |
|---|---|---|---|---|
| 1 | **Sudut terpotong** kanan atas `16px` (`12px` mobile) | Semua `Stage` (Hero, Kenalan, 24 sel, Neraca, Perbandingan, Sensor, CTA) | Lapisan latar `.stage-chamfer-frame` terpisah dari konten sehingga tooltip/fokus tidak terpotong; malam memiliki garis 1px miring utuh via `::after` | `globals.css:291–355`, `Stage.tsx:39–43`, `1440-siang-hero.png`, `1440-malam-hero.png`, `375-siang-hero.png` |
| 2 | **Blok offset** `band` `12px` kanan-bawah | Hero `Stage` saja (`≥1024px`, maks 1/halaman) | Bentuk datar tanpa bayangan, bukan glow | `Stage.tsx:32–37`, `LandingHero.tsx:136`, `1440-siang-hero.png` |
| 3 | **Kutub baterai** `8×48px` di sisi kanan | CTA Penutup `Stage` saja (`≥1024px`, maks 1/halaman, **tanpa `Battery24`**) | Tidak bertumpuk dengan kutub `Battery24`; hanya di desktop `≥1024px` | `Stage.tsx:46–51`, `src/app/page.tsx:297`, `1440-sec7-faq-cta.png` |

Total tanda khas di Landing = **3/3** (tepat dalam batas). Tanpa blob, lingkaran dekoratif, atau motif vektor.

### 4. Tabel Jumlah Tokoh per Halaman (DESIGN 8.4)

| Halaman / Area | Jumlah | Keterangan | Bukti |
|---|---|---|---|
| Logo header (`LandingTopBar` & `AppShell`) | 1 (24px statis) | `blinking={false}`, `reactiveLiquid={false}` | `LandingTopBar.tsx:41–47`, `AppShell.tsx:236–242` |
| Landing Hero `Stage` | 1 besar (112px) | Unik di DOM, shared `<ViewTransition name="tokoh">` | `LandingHero.tsx:218–228` |
| Landing Kenalan (`CharacterPlayground`) | 1 besar (148px) + 8 mini (46px) | Diizinkan eksplisit DESIGN 8.4 untuk baris 8 ekspresi | `CharacterPlayground.tsx:100–214`, `1440-sec2-tokoh.png` |
| Landing Penutup CTA, `/auth`, `/privacy`, `/settings`, `/admin` | **0** | Dihapus bersih sesuai DESIGN 8.4 | `src/app/page.tsx:295–332`, `AuthClient.tsx`, `1440-sec7-faq-cta.png` |
| Total DOM di Landing | **11** | 1 logo + 1 hero + 9 Kenalan + 0 penutup | `report.json` `characterCount: 11` |

### 5. Uji Gerak Tidak Kaku & Putar Lambat 0,25× (DESIGN 9.4–9.6)

| Interaksi / Momen | Mekanisme | Hasil Uji 0,25× & Bukti |
|---|---|---|
| Pemilih 8 ekspresi tokoh (`CharacterPlayground`) | Indikator meluncur `layoutId="playground-expr-active"` + `SPRING_SNAP`; label & catatan crossfade `blur(2px)`; angka `RollingNumber`; morf wajah M12 + fisika air 1D + **interpolasi warna bit RGB 220ms** di `Character.tsx` simultan | Tidak ada frame lompat; warna bit meluncur halus dari hijau ↔ merah bersama morf & air (`gif-kenalan.gif`, `Character.tsx:465–480,785–793`) |
| Pemilih faktor Neraca (`EnergyBalance`) | Indikator meluncur `layoutId="neraca-active-row"` + `SPRING_SNAP`; `%` & `Siap tidur` pakai `RollingNumber`; label & alasan crossfade `AnimatePresence mode="popLayout"` | Pergantian antar 8 faktor halus tanpa kedip (`gif-neraca.gif`) |
| Peraga sensor landing (`SensorFlowStage`) | Sapuan garis LED wajah, 12 bar bising, dan panah `"angka saja ↓"` **terus berulang** (`repeat: Infinity`); jeda otomatis saat keluar viewport (`IntersectionObserver`), tab tersembunyi (`useTabVisible`), dan `prefers-reduced-motion` | Gerak kontinu tanpa henti di viewport (`gif-sensor.gif`); berhenti bersih pada reduced motion (`1440-reduced-sensor.png`) |
| Transisi antar halaman (`<ViewTransition>`) | Native React 19.3 `<ViewTransition>` (`PageTransition.tsx`), shared `name="tokoh"` + `name="panggung"` + `name="nav-aktif"`, arah `maju`/`mundur` di `AppShell`, header diam, isolasi `data-vt-theme="1"` dari tema radial | Pindah `/` → `/hari-ini` → `/recovery` mulus tanpa bentrok tema (`gif-view-transition.gif`) |

### 6. Vektor Kreatif di Ruang Sepi (DESIGN 4.9)

| Varian dipasang di `/` | Lokasi | Di luar kartu/teks? | Uji picingkan mata | Gerak & Bukti |
|---|---|---|---|---|
| `sirkadian` | Ruang kosong kanan bawah Hero (`LandingHero.tsx`, `hidden lg:block`) | Ya — di luar `Stage` dan sejajar kanan baris alur tanpa menabrak teks | Lolos — garis 1–1,5px `border` + 2 titik aksen kalah menonjol jauh dari panggung gelap | Tergambar sekali (`pathLength` 1050ms) lalu mengambang siklus 10 dtk ≤ 5px (`1440-siang-hero.png`, `1440-malam-hero.png`, `gif-vektor.gif`) |
| `rasi-wajah` | Ruang kosong kanan bawah bagian Sensor (`src/app/page.tsx`, `bg-band`, `hidden lg:block`) | Ya — di luar `SensorFlowStage` dan di bawah tautan privasi | Lolos — garis rambut `1.15px` `border` + 2 titik landmark menghilang lebih dulu saat mata dipicingkan | Tergambar sekali lalu bergerak sangat pelan siklus 10 dtk, berhenti di luar viewport / tab tersembunyi / reduced motion (`1440-sec6-sensor.png`) |

Total vektor di Landing: **2/2** (`report.json` `accentVectors: ["sirkadian", "rasi-wajah"]`), semua 7 varian `AccentVector` lulus unit test (`128/128`), `fps4xHero: 133,4 fps`, `0px` scroll horizontal di `1440` & `375`.

### 7. Aksesibilitas A1–A12 & Audit `unslop` / `web-design-guidelines` (Putaran 1 → Putaran 2)

- **A1–A12**: Skip link `"Lewati ke isi"`, landmark semantik, `aria-label` + `aria-pressed` 44×44px pada `ThemeToggleButton`, `role="slider"` keyboard pada `BatteryTimeline`, `aria-expanded`/`aria-controls` pada FAQ, kontras ≥ 4,5:1 di permukaan terang & gelap (termasuk teks penguras di Neraca memakai `text-on-stage` 15,8:1 + indikator kotak `bg-accent`), `prefers-reduced-motion` teruji (`1440-reduced-sensor.png`).
- **Temuan Putaran 1 → Perbaikan Putaran 2**:
  1. **[Diperbaiki — Kritis]** `RollingNumber` merender satuan `%` pada ukuran `0.45em` sehingga pada angka `18px` di `CharacterPlayground` menghasilkan `8.1px` (`sub14` gagal) → diubah ke `text-[max(14px,0.45em)]` di `RollingNumber.tsx:66` sehingga angka panggung besar `104px` tetap 45% (`46,8px`) dan teks sedang tidak pernah `< 14px` (`report.json` Putaran 2: `minFont: 14`, `sub14: []`).
  2. **[Diperbaiki]** `TimeInput.tsx` dan `PrivacyDiagram.tsx` masih menyisakan radius `10px`/`18px` → diselaraskan ke `rounded-[4px]` sesuai DESIGN 4.2.
  3. **[Diperbaiki]** Jarak antara blok offset 12px di bawah Hero `Stage` dan garis alur agak rapat, serta `min-h-[48px]` catatan ekspresi `CharacterPlayground` meninggalkan ruang kosong kecil di 1 baris → ditambah `lg:mb-3` di Hero Stage wrapper dan diperketat ke `min-h-[26px]` di `CharacterPlayground` (`1440-siang-hero.png`, `1440-sec2-tokoh.png`).
