# Review G3 — Epic E1-fix (Fondasi & Baterai — 6 Poin Review)

- **Branch**: `fe/auto-malam` · **Media bukti**: `docs/epics/E1-fix/` (total **3,49 MB**: 11 PNG + 2 GIF + `report.json`)
- **Verifikasi otomatis**: `npx vitest run` **127/127** · `npx tsc --noEmit` **0 error** · `npm run lint` **0 error/warning** · `npm run build` **23/23 rute** · runtime JS error Chrome CDP: **0**.

---

## 1. Bukti 6 Poin Review E1-fix

| # | Poin Review | Status | Bukti Nyata |
|---|---|---|---|
| 1 | Label `Kesiapan tidur` utuh | **Lolos** | `BatteryDevShowcase.tsx:266,277` (`whitespace-nowrap` di desktop/tablet & mobile); terverifikasi utuh 1 baris pada `docs/epics/E1-fix/1024.png`, `1440-siang.png`, dan `360-gimana.png` (`Kesiapan tidur 85`). |
| 2 | Pembeda buta warna selain warna | **Lolos** | `globals.css:405-423` (`.cell-habis-pattern` arsir miring 135°), `Battery24.tsx:222-235` (berlian `◆` 5px di dasar sel `Kehabisan`, garis `—` di dasar `Mulai lelah`), `Battery24.tsx:730-757` (ikon serasi di legenda); terverifikasi jelas pada `docs/epics/E1-fix/1440-grayscale.png` (100% skala abu-abu). |
| 3 | Penanda mobile maks 2 baris | **Lolos** | `BatteryTimeline.tsx:359-424` (packing 2 jalur + pergeseran horizontal *nudge* terukur); terukur di CDP `report.json`: `distinctMarkerRows: 2` pada `375-gimana.png` & `360-gimana.png` dengan 4 pil aktif (`scrollWidth === innerWidth`). |
| 4 | Strip tanpa label di skala jam | **Lolos** | `BatteryTimeline.tsx:506-532` (strip tugas jadi tombol interaktif `aria-label` + `title` + pesan status saat diklik) & `Battery24.tsx:758-767` (legenda `— Tugas` saat ada tugas); teruji CDP: klik strip jam 09.00 → `"Tugas jam 09.00: Laporan praktikum."`. |
| 5 | Ukur kinerja + fallback otomatis | **Lolos** | Terukur di Chrome CDP (CPU software rendering `--disable-gpu`): **61,1 FPS**, rata-rata **16,35 ms/frame**, maks **16,8 ms** untuk 4 kanvas 600 bit `live` + 9 `static` (`report.json`). Fallback otomatis di `Character.tsx:293-305,460-472`: perangkat `hardwareConcurrency <= 2` / `saveData` atau >18 frame lambat (<27fps) otomatis turun ke `data-perf-mode="static-fallback"`. |
| 6 | Penjelasan perubahan di luar E1 | **Lolos** | Perubahan sebelum mode otomatis: (a) `LandingHero.tsx:71` & `TodayClient.tsx:525` masing-masing 1 baris hapus kelas `.hero-band-dots` yang dihapus dari `globals.css` (diminta pada brief E1 v2); keduanya akan dibangun ulang penuh di E2 & E3. (b) `profileStore.ts` ditambah GPU Radial View Transition tema Siang ↔ Malam. (c) `AGENTS.md` & `DESIGN.md` diperbarui sesuai permintaan eksplisit pengguna sebelum mode otomatis dan tidak disentuh lagi sejak branch `fe/auto-malam`. |

---

## 2. Tabel Bukti K1–K10, Slop 1–20, UI/Tipografi, A1–A12, M1–M20, DESIGN 12–13

| Kelompok | Status | Bukti File / Screenshot / GIF |
|---|---|---|
| **K1–K10** | **Lolos** | K1–K2: `Stage` muat penuh di lipatan pertama `1440-siang.png` (`stageBottom 771px`) & `1024.png` (`765px ≤ 768px`). K3–K4: ritme `12 → 5+7 → 12 → 6+6 → 12` (`1440-full.png`). K5–K8: legenda 1 baris, 1 tombol primer. K9: seret pil langsung (`motion-drag-markers.gif`). K10: terverifikasi buta warna di `1440-grayscale.png`. |
| **Slop 1–20** | **Lolos** | 0 hex di JSX komponen, 0 dot-grid (`--dot`/`hero-band-dots`), 0 `dangerouslySetInnerHTML`, 0 teks `< 14px`, 0 scroll horizontal (`360 === 360`, `375 === 375`), 0 tanda seru di UI, 0 emoji, tanda kutip melengkung `“...”`, fokus `focus-stage` & `focus-ring`. |
| **UI 1–10 & Tipografi 1–10** | **Lolos** | Gabarito + Lexend via `next/font`, judul dua bobot (`BatteryDevShowcase.tsx:197-201`), `tabular-nums`, `text-wrap: balance`, `::selection` `band`, `TimeInput.tsx` `appearance-none` + `ChevronDown` di `right-3.5`, `SegmentedControl` stabil `.tab-stable`. |
| **A1–A12** | **Lolos** | Container `max-w-[1200px]` sejajar (`AppShell.tsx`), grid `12/8/4`, `items-stretch` sejajar di bagian 6+6 (`1440-full.png`), `SectionDivider` (`ticks`/`wave`/`notch`) antar bagian, radius bersarang `18→6px` & `16→11px`, penanda maks 2 baris (`360-gimana.png`). |
| **M1–M20 (cakupan E1)** | **Lolos** | M1–M7 & M18 terekam di `motion-charge-bits.gif` & `motion-drag-markers.gif`; M10–M13 + 600 bit air dangkal 1D + diam di tempat saat diklik di `Character.tsx`; `1440-reduced.png` membuktikan kepatuhan `prefers-reduced-motion`. |
| **DESIGN 12 & 13 (20 polesan)** | **Lolos** | Satuan `%` 45% (`RollingNumber.tsx`), penunjuk `Sekarang` 1 sumbu (`Battery24.tsx:539`), `Panel`/`Stage` motif vektor 1px di lapisan `overflow-hidden` terpisah, transisi tema GPU Radial 520ms (`profileStore.ts`), `AnimatePresence` nol pop-in mendadak. |

---

## 3. Sepuluh Kelemahan & Perbaikan (Putaran 1 → Putaran 2 / E1-fix)
1. Label `Kesiapan tidur` terpotong/melipat di 1024px & dipendekkan jadi `Tidur` di 375px → **Diperbaiki** (`whitespace-nowrap` & teks penuh di mobile, bukti `1024.png`, `360-gimana.png`).
2. `Kehabisan` & `Cukup` mirip di skala abu-abu buta warna → **Diperbaiki** (arsir 135° + berlian `◆` + garis `—` `Mulai lelah` + ikon legenda serasi, bukti `1440-grayscale.png`).
3. 4 pil mode `Gimana kalau` di 360px/375px meluap ke 3 baris → **Diperbaiki** (packing 2 jalur + *nudge* terukur, bukti `360-gimana.png` `distinctMarkerRows: 2`).
4. Strip tugas di skala jam tampil tanpa label/penjelasan → **Diperbaiki** (tombol interaktif + tooltip + legenda `Tugas`, bukti `report.json`).
5. Tidak ada proteksi kinerja perangkat lambat untuk kanvas 600 bit → **Diperbaiki** (watchdog `<27fps` + cek `hardwareConcurrency <= 2` / `saveData` → `static-fallback` + pengukuran 61,1 FPS di CDP).
6. Isi tokoh baterai sempat tidak penuh tepi & tidak hidup → **Diperbaiki** (kanvas 600 bit `20×30` penuh *edge-to-edge* + gelombang gradasi berjalan).
7. Tokoh baterai meloncat/mata terbang dari atas saat diklik → **Diperbaiki** (hapus `key` remount, `initial={false}`, tetap diam di tempat).
8. Transisi Siang ↔ Malam sempat lag karena `html *` → **Diperbaiki** (GPU Radial View Transition 520ms + `flushSync`).
9. Panah dropdown `TimeInput` mepet ujung kanan → **Diperbaiki** (`appearance-none` + `ChevronDown` `right-3.5`).
10. Kartu 6+6 tidak rata bawah → **Diperbaiki** (`items-stretch` + `flex-1`).

**Sisa minor jujur**: di `360-gimana.png`, pil `13.00` dan `22.00` yang digeser tipis ke kanan/kiri untuk menjaga ≤ 2 baris memiliki garis putus-putus lurus di atas posisi pil yang digeser (bukan belokan 90°); fungsionalitas seret & snap 15 menit tetap presisi di jam aslinya.

