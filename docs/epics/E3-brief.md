# Brief G0 — Epic E3 (`/` Landing Page)

## 1. Bintang halaman
**Panggung instrumen `stage-hero`** di kolom 6–12 hero (kolom penuh di mobile): baterai 24 sel menyala (mesin energi asli, preset *Begadang & Ngopi Sore*), angka panggung `4%` crimson + `Character` 600 bit LED reaktif, dan penanda kopi yang langsung bisa diseret di garis waktu tanpa pindah halaman.

## 2. Komposisi per breakpoint (Ritme K4)
- **1440×900 & 1024×768**:
  - Top bar 64px (`bg` → `surface` saat scroll), `max-w-[1200px]`.
  - Hero 12 kolom terbelah **5/7** (`min-h-[calc(100svh-64px)]`), seluruh H1 + CTA 56px `"Buka simulator"` + `Stage` (`stage-hero`) terlihat utuh di lipatan pertama tanpa scroll.
  - Ritme bergantian dengan `SectionDivider` (`ticks` → `wave` → `notch` → `ticks`):
    1. Hero 5/7 (`bg`)
    2. `01 Satu hari, 24 sel` lebar penuh (`surface` + `Stage` `stage-annotated`)
    3. `02 Neraca energi` terbelah **4/8** (`lg:sticky` judul kiri + panel neraca batang divergen kanan)
    4. `03 Satu perubahan kecil, malamnya beda` lebar penuh (`band` + `Stage` `stage-compare` 2 baterai penuh + `4%` → `18%` + CTA ke `/hari-ini?demo=1&gimana=kopi-13`)
    5. `04 Privasi` kolom sempit `760px` (`PrivacyDiagram` semua label ≥ 15px)
    6. Penutup lebar `band` + `LandscapeBackdrop` + `Character` 96px `Segar` berdiri di puncak bukit.
- **768×1024**: Hero bertumpuk rapi (teks atas + `Stage` bawah), Neraca energi 1 kolom, perbandingan 2 baterai penuh tetap horizontal.
- **375×812 & 360×800**: Top bar 56px (`Buka`), H1 34–40px → `Stage` (`Character` 80px, baterai 72px, penanda kopi bisa diseret) → CTA penuh 56px `"Buka simulator"` muat di lipatan pertama; sub-judul di bawah CTA; `scrollWidth === innerWidth`.

## 3. Momen gerak (DESIGN.md 9.3 & 12)
- Urutan pembuka hero ≤ 1,6 dtk (sekali muat, langsung berhenti saat interaksi, nonaktif saat `prefers-reduced-motion`): 24 sel terisi kiri→kanan (`M1`), angka bergulir `100% → 4%` (`M4`).
- Seret penanda kopi langsung di garis waktu hero (`M5/M6/M7/M12/M13` + tombol `"Tanpa kopi"`): sel sore pulih bergaris putus-putus, angka naik, tokoh bereaksi, label `"Coba geser"` hilang setelah interaksi pertama.
- Tanpa animasi fade/slide saat scroll (slop #19); bagian di bawah hero tampil langsung.

## 4. Aturan paling berisiko dilanggar
1. Lipatan pertama di `1024×768` dan `375×812`: seluruh instrumen + `"Buka simulator"` harus terlihat tanpa scroll.
2. Tidak ada teks `< 14px` (di kode v1 `PrivacyDiagram` dan `page.tsx` masih ada `text-[13px]`!).
3. Test unit existing `LandingHero` di `src/components/components.test.tsx` memeriksa H1 `"Lihat kapan energimu habis"`, teks `"Coba geser"`, 24 sel `[role="group"] button[aria-label]`, dan tombol `"Tanpa kopi"` (`aria-pressed`).
4. Tidak ada dua `Stage` dalam satu lipatan, tidak ada hex di komponen, tidak ada kata hiperbolis/tanda seru.

## 5. Skenario uji UX (G2 & G3)
1. Pengunjung membuka `/?tentang=1` di `1440×900`, `1024×768`, `375×812`, `360×800`: instrumen & CTA terlihat tanpa scroll, `overflow <= 0`, `minFont >= 14`.
2. Seret penanda kopi dari `16.00` ke `13.00` atau klik `"Tanpa kopi"`: angka naik real-time, sel membaik bergaris putus, `"Coba geser"` hilang, baris delta muncul.
3. Scroll ke Bagian 2–6: tiap bagian memiliki ritme visual berbeda, tidak ada tabrakan label anotasi atau diagram privasi, tokoh berdiri rapi di atas bukit penutup.

