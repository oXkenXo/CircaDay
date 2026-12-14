# G0 Brief — Epic E2 (`/hari-ini` — Simulator Utama)

- **Branch**: `fe/auto-malam` · **Rute**: `/hari-ini`
- **Bintang (K1)**: Panggung instrumen gelap (`Stage`, 12 kolom, `motif="dial"`) berisi `Battery24` (`stage-full`), angka panggung 104/64px `RollingNumber`, `Character` 600 bit (`onStage`, `Berpikir` saat AI memuat), `Kesiapan tidur`, serta tombol `Gimana kalau` & `Pilih skenario` (popover dengan `MiniBattery` pratinjau).
- **Komposisi target (1440 / 1024 / 768 / 375 / 360)**:
  - `1440×900` & `1024×768`: seluruh panggung utama (angka 104px, tokoh, `Kesiapan tidur` utuh, baterai 24 sel, garis waktu, legenda) terlihat utuh di lipatan pertama tanpa scroll.
  - `768×1024`: panggung 8 kolom + `Kalimat hari ini` lebar penuh + area kerja bertumpuk rapi.
  - `375×812` & `360×800`: `scrollWidth === innerWidth`, penanda maks 2 baris, urutan panggung → Kalimat hari ini → Jadwal → Saran → Kopi → Cek kondisimu.
- **Ritme bagian (K4) & Pembatas**:
  1. `Stage` 12 kolom penuh (panggung instrumen)
  2. `SectionDivider` (`ticks` + `accentDot`) → `Kalimat hari ini` (`Panel` 12 kolom penuh, `ValueToken` interaktif + popover 1 kontrol + `Tambah catatan` + `Ubah semua`)
  3. `SectionDivider` (`wave`) → Area kerja terbelah **7/5** (`items-stretch`): kiri `Jadwal hari ini` (form tertutup bawaan K6, tanpa tombol nonaktif K7), kanan tumpukan `Saran untukmu` + `Kopi hari ini` (3 tombol tambah cepat + katalog tanpa ikon `Zap`)
  4. `SectionDivider` (`notch`) → `Cek kondisimu` (`Panel` 12 kolom penuh, 3 segmen dipisah garis tegak 1px, bukan 3 kartu)
- **Momen gerak yang diterapkan & direkam (GIF)**:
  - `M3/M4/M5/M6/M12`: ubah nilai `ValueToken` di Kalimat hari ini atau seret penanda → baterai + angka + tokoh bereaksi langsung (<16ms).
  - `M7/M18`: aktifkan `Gimana kalau` → sel hantu + pegangan seret pil kopi/HP off/tidur siang + headline berganti (`M15` crossfade) + tombol `Kembalikan`.
  - `M16`: centang tugas menggambar path centang & coretan.
  - `?gimana=kopi-13` & `?demo=1` didukung penuh.
- **Aturan berisiko**:
  - Panggung `/hari-ini` punya headline + penyebab + 2 tombol + baterai → jaga padding ringkas agar tetap muat di lipatan pertama `1024×768` & `1440×900`.
  - Menghapus ikon hiasan `Zap` di `CaffeineSection.tsx` (tercatat di `PROGRESS.md` log review v1).
  - Semua `<select>` di `TaskListPanel.tsx` memakai `appearance-none` + `ChevronDown` Lucide `right-3.5`.
- **Skenario uji UX**:
  1. Ketuk token `[7 jam]` di `Kalimat hari ini` → ubah ke `5 jam` → cek baterai & angka panggung langsung berubah tanpa membuka form panjang.
  2. Aktifkan `Gimana kalau` → seret pil kopi ke `13.00` → cek headline berganti & tombol `Kembalikan` mengembalikan tanpa menimpa data asli.
  3. Tambah kopi 1 ketukan via `Tambah cepat` → muncul di daftar & langsung memperbarui baterai.
  4. Tambah 2 tugas di `Jadwal hari ini` → tombol `Atur jadwal otomatis` baru muncul (K7).

