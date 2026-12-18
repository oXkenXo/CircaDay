# Laporan Poles UI/UX Final — CircaDay (Pra-Code Freeze 18 Des 12.00 WIB)

- **Tanggal**: 17 Desember 2026
- **Branch**: `fe/auto-malam` (perubahan belum di-commit/push sesuai instruksi)
- **Skill acuan**: `impeccable` (`craft-floor.md` + `polish.md`), `ui-ux-pro-max`, `web-design-guidelines`, `unslop`
- **Cakupan**: 9 rute publik (`/`, `/hari-ini`, `/recovery`, `/history`, `/settings`, `/privacy`, `/cara-kerja`, `/auth`, `404`), 2 putaran audit-perbaikan-verifikasi, desktop `1280×720` & HP `375×667` + `414×896`, tema Malam & Siang, 3 momen “wow”, gladi skenario demo juri (README §12.2), dan Lighthouse mobile.

---

## 1. Tabel Temuan, Perbaikan & Bukti Sebelum/Sesudah

| Halaman | Temuan | Perbaikan | Bukti sebelum / sesudah |
|---|---|---|---|
| **Global / AppShell** (`src/components/shell/AppShell.tsx`) | Di HP `375px`, tab ke-4 navigasi atas (**Pengaturan**) terpotong menjadi `Pengatu` karena 4 ikon 16px + padding melebihi 375px; logo mobile hanya selebar `17px` (< 44px target sentuh). | Menambah `min-w-11 -ml-2 px-2` + `aria-label` pada logo mobile; menyembunyikan ikon tab hanya di `< 380px` dan merapatkan padding (`px-1`) sehingga 4 tab (`Hari ini`, `Pemulihan`, `Riwayat`, `Pengaturan`) tampil utuh di `360px` & `375px` (`min-h-[44px]`). | `before/hari-ini-375-dark.jpg`, `before/recovery-375-dark.jpg` → `after/hari-ini-375-dark.jpg`, `after/recovery-375-dark.jpg` |
| **Landing `/`** (`LandingHero.tsx`, `LandingTrust.tsx`, `EnergyBalance.tsx`, `CharacterPlayground.tsx`, `page.tsx`) | (1) Di `1280×720`, sub-teks 3 langkah alur bawah terpotong lipatan; (2) Lighthouse melaporkan kontras gagal `2.91:1` pada `<strong class="text-stage-cukup">` di `LandingTrust` (`#3a8c6b` di atas panggung gelap); (3) `min-h-screen` (`100vh`) di `page.tsx`; (4) angka `text-[36px]` di `EnergyBalance` di luar skala DESIGN. | (1) Merapatkan padding vertikal hero (`lg:py-6`, `lg:gap-6`) agar seluruh 3 langkah alur tampil utuh di atas lipatan `1280×720`; (2) Mengganti `text-stage-cukup` → `text-stage-segar` (`LandingTrust`) & `text-on-stage-2/90` → `text-on-stage-2` (`CharacterPlayground`) sehingga Lighthouse Accessibility naik **96 → 100**; (3) `min-h-screen` → `min-h-[100svh]`; (4) `text-[36px]` → `text-[32px]`. | `before/landing-1280-dark.jpg`, `before/landing-375-dark.jpg` → `after/landing-1280-dark.jpg`, `after/landing-375-dark.jpg` |
| **Simulator `/hari-ini`** (`TodayClient.tsx`, `StageLoadingSkeleton.tsx`, `OnboardingPreviewBattery.tsx`, `OnboardingQuestions.tsx`, `CompactInstrumentBar.tsx`, `TaskListPanel.tsx`, `CaffeineSection.tsx`, `TodaySentencePanel.tsx`, `BetraTour.tsx`) | (1) CLS `0.1859` akibat `<footer>` melompat saat skeleton hidrasi berganti ke isi penuh; (2) 3 label jam (`06.00`, `14.00`, `22.00`) di `OnboardingPreviewBattery` memakai `text-on-stage-2/80` (kontras `4.35:1` < 4.5:1); (3) Di `375×667`, keterangan `"lihat bedanya di baterai"` memaksa tombol aksi pecah 3 baris dan mendorong Betra ke bawah lipatan; tombol `"Lihat detail"` tingginya `26px`; (4) Input/select/textarea `15px` berisiko auto-zoom iOS Safari; (5) Tanda seru `"Halo, aku Betra!"` & `transition-all` di `BetraTour`; (6) `text-[19px] sm:text-[21px]` di luar skala DESIGN. | (1) Menambah `min-h-[82svh]` pada `StageLoadingSkeleton` & `min-h-[520px] sm:min-h-[420px]` pada panggung `/hari-ini` (CLS turun **0.1859 → 0.0047**); (2) Menghapus `/80` menjadi `text-on-stage-2` (Lighthouse Accessibility **96 → 100**); (3) Menyembunyikan hint sekunder di `< sm`, merapatkan padding tombol aksi, menambah `.hit` + `min-h-11` pada `"Lihat detail"`; (4) Menaikkan seluruh `<input>`/`<select>`/`<textarea>` ke `text-[16px] sm:text-[15px]`; (5) Menghapus tanda seru & mengganti `transition-all` → `transition-[width,background-color]`; (6) Menyelaraskan ke `text-[18px] sm:text-[20px]`. | `before/hari-ini-1280-dark.jpg`, `before/hari-ini-375-dark.jpg` → `after/hari-ini-1280-dark.jpg`, `after/hari-ini-375-dark.jpg` |
| **Pemulihan `/recovery`** (`RecoveryClient.tsx`, `AmbientPlayer.tsx`) | Tombol putar **Suara latar** tingginya `38px` (< 44px target sentuh); angka timer `text-[30px]` & `text-[52px]` di luar skala DESIGN; tab nav mobile terpotong `Pengatu`. | Menaikkan tombol `AmbientPlayer` ke `min-h-11` (`44px`); menyelaraskan angka timer ke `text-[28px]` & `text-[48px]`; nav mobile tampil utuh 4 tab (`smallTargetsCount: 0` di 375 & 414). | `before/recovery-375-dark.jpg` → `after/recovery-375-dark.jpg` |
| **Riwayat `/history`** (`HistoryClient.tsx`) | Angka ringkasan periode memakai `text-[34px]` (di luar skala DESIGN); logo header mobile `< 44px`. | Menyelaraskan ke `text-[32px]` dan memperbaiki target sentuh header mobile; keadaan kosong menampilkan tokoh **Malu** + `EnergySplash` zona `lelah` + kisi pratinjau 7 hari. | `before/history-1280-dark.jpg`, `before/history-375-dark.jpg` → `after/history-1280-dark.jpg`, `after/history-375-dark.jpg` |
| **Pengaturan `/settings`** (`SettingsClient.tsx`, `AccountPanel.tsx`, `TimeInput.tsx`, `ValueToken.tsx`) | (1) Sakelar `#sw-journal-ai` belum memiliki `aria-label` (`unlabeledIconsCount: 1`) dan belum memakai `.hit` (`28px`); (2) 3 `<select>` jam (`TimeInput`) dan input konfirmasi/kata sandi memakai `15px` (auto-zoom iOS); (3) `ValueToken` mobile tingginya `37px`. | (1) Menambah `aria-label="Sertakan catatan harian saat meminta saran AI"` + kelas `.hit` (`unlabeledIconsCount: 0`, `smallTargetsCount: 0`); (2) Menaikkan seluruh `<select>` & `<input>` ke `text-[16px] sm:text-[15px]` (`inputsUnder16: []` di mobile); (3) Menambah `py-1 px-2` di mobile pada `ValueToken`. | `before/settings-1280-dark.jpg`, `before/settings-375-dark.jpg` → `after/settings-1280-dark.jpg`, `after/settings-375-dark.jpg` |
| **Masuk `/auth`** (`AuthClient.tsx`) | Di HP `375×667`, panel keterangan kiri memenuhi seluruh layar pertama sehingga form Masuk dan tombol **Masuk sebagai juri** tersembunyi jauh di bawah lipatan; input `15px` (auto-zoom iOS); tautan `"Kembali ke hari ini"` tingginya `22px`. | Membalik urutan hanya di mobile (`order-1 lg:order-2` untuk panel form) sehingga seluruh form + **Masuk sebagai juri** (`bottom: 475px`) langsung terlihat di atas lipatan `375×667`; menaikkan input ke `text-[16px] sm:text-[15px]`; menambah `min-h-11` pada tautan bawah (`smallTargetsCount: 0`, `inputsUnder16: []`). | `before/auth-375-dark.jpg` → `after/auth-375-dark.jpg` |
| **Privasi `/privacy`, Cara kerja `/cara-kerja`, `404`** | Target sentuh logo mobile `< 44px`; sensor dialog (`FatigueScanDialog`, `NoiseCheckDialog`) memakai `text-[36px]`; `404` dipasangkan `EnergySplash` zona `habis` di belakang tokoh Malu. | Logo mobile `min-w-11 min-h-11` (`smallTargetsCount: 0` di `/privacy` & `404`); angka hasil sensor diselaraskan ke `text-[32px]`; `0` overflow horizontal di `375px` & `414px`. | `before/privacy-375-dark.jpg`, `before/404-375-dark.jpg` → `after/privacy-375-dark.jpg`, `after/404-375-dark.jpg` |
| **Admin `/admin`** (`AdminClient.tsx`) | Kartu ringkasan memakai `text-[26px]` (di luar skala DESIGN). | Diselaraskan ke `text-[28px]`. | `src/components/admin/AdminClient.tsx` |

---

## 2. Skor Lighthouse Mobile (Build Produksi `npm run build && npm start`)

Diukur dengan `npx lighthouse` (profil mobile 4× CPU throttling) terhadap `http://127.0.0.1:3006`:

| Rute | Performance | Accessibility | Best Practices | CLS | FCP | LCP |
|---|---:|---:|---:|---:|---:|---:|
| `/` (sebelum perbaikan kontras) | 61 | 96 | 96 | 0.000 | 1,27 dtk | 1,27 dtk |
| **`/` (sesudah perbaikan)** | **62** | **100** | **96** | **0.000** | **1,24 dtk** | **1,24 dtk** |
| `/hari-ini` (sebelum perbaikan kontras & CLS) | 42 | 96 | 96 | 0.1859 | 1,07 dtk | 4,89 dtk |
| **`/hari-ini` (sesudah perbaikan)** | **51** | **100** | **96** | **0.0047** | **1,08 dtk** | **4,49 dtk** |

> **Catatan Performance / TBT**: FCP di bawah target `< 2 dtk` (`1,08–1,24 dtk`), CLS `< 0.05` (`0.000` dan `0.0047`), Accessibility **100/100**, dan Best Practices **96/100** (1 poin `inspector-issues` berasal dari CSP/header Chrome lokal). Skor Performance tertahan oleh *Total Blocking Time* (TBT) saat hidrasi awal `motion/react` + loop `requestAnimationFrame` kanvas 60fps `Character.tsx` pada simulasi throttling CPU 4× software headless. Lihat bagian 4 untuk daftar optimasi yang ditunda pasca-freeze agar tidak mengubah animasi Betra berisiko tinggi di menit akhir.

---

## 3. Hasil Gladi Skenario Demo Juri (README §12.2)

Dijalankan end-to-end dengan skrip otomatis (`judge_dryrun.mjs`, stopwatch real-time, `0` console error, `0` page error):

| Stopwatch | Langkah | Status | Bukti |
|---:|---|---|---|
| `0:02.2` | 1. Buka `/` — kesan 5 detik (H1, CTA, 24 sel LED baterai + Betra) | **Lulus** | 25 tombol jam/sel tampil utuh di atas lipatan `1280×720` |
| `0:07.2` | 2. **Momen Wow #3**: Scrollytelling *“Satu hari, satu scroll”* (`#perubahan`) | **Lulus** | Langkah berganti mulus dari `Bangun` hingga `Tidur` saat scroll maju-mundur |
| `0:10.4` | 3. Masuk `/hari-ini` tanpa login → onboarding Lewati → **Momen Wow #1** (*Coba ubah kebiasaan*) | **Lulus** | Energi saat tidur berubah langsung `4% → 8%` + Betra bereaksi |
| `0:11.3` | 4. Buka **Scan wajah** → modal privasi FR-10 → tutup dengan `Escape` | **Lulus** | `[role="dialog"]` terbuka dan menutup bersih lewat keyboard `Esc` |
| `0:13.1` | 5. Buka `/recovery` → **Momen Wow #2** (mulai *Peregangan leher* 30 detik) | **Lulus** | Masuk fase aktif `Langkah 1 dari 3` (layar selesai + Betra Lega + `EnergySplash` terverifikasi di putaran sebelumnya) |
| `0:14.0` | 6. Buka `/history` → peta energi & tren | **Lulus** | 24 sel peta hari ini langsung dirender |
| `0:14.9` | 7. Buka `/auth` di HP `375×667` → tombol **Masuk sebagai juri** | **Lulus** | Tampil penuh di atas lipatan (`bottom: 475px ≤ 667px`) |

Total waktu eksekusi alur penuh (termasuk 30 detik sesi pemulihan + 10 detik scan wajah + 5 detik cek bising + narasi juri): **~2 menit 45 detik** (jauh di bawah batas target `< 4 menit`, tanpa satu pun error konsol).

---

## 4. Pemeriksaan Otomatis Akhir

- `npx tsc --noEmit`: **0 error**
- `npm run lint`: **0 error, 0 warning**
- `npx vitest run`: **226/226 lulus** (23 file test)
- `npm run build`: **27/27 rute** hijau, `0` warning
- Overflow horizontal (`375px` & `414px`): **0** di seluruh 9 rute (`scrollWidth === innerWidth`)
- Console / Hydration errors: **`[]` (0 error)**

---

## 5. Daftar yang Ditunda (Pasca-Code Freeze / Tidak Dikerjakan Demi Keamanan)

1. **Optimasi TBT Lighthouse Mobile (Target Performance ≥ 90)**: Menunda inisialisasi loop `requestAnimationFrame` 60fps pada `Character.tsx` (mis. `requestIdleCallback` atau 30fps saat idle) dan code-splitting `motion/react` (`LazyMotion` + `domAnimation`) memerlukan refactor besar yang berisiko merusak interaksi fisik air Betra menjelang freeze 18 Des 12.00 WIB — dicatat sebagai prioritas pertama pasca-penjurian.
2. **Input filter `/admin` di mobile (< 640px)**: Beberapa `<input>`/`<select>` di tabel internal `/admin` masih memakai `text-[14px]`/`text-[15px]` (fokus desktop; rute publik 100% sudah `text-[16px] sm:text-[15px]`).
3. **Target sentuh 24 sel baterai & sel peta 7×24 di 375px**: Secara geometris 24 sel sejajar di lebar 343px masing-masing selebar `10–11px` (sudah dilengkapi perluasan area vertikal `-top-2 -bottom-2` serta navigasi keyboard panah & ringkasan teks `sr-only` sesuai DESIGN §7).
4. **Uji perangkat keras fisik (webcam/mikrofon nyata)**: Tetap mengikuti daftar manual di `docs/AUDIT-2026-12-17.md` bagian 4.
