# Brief Epic Global & Landing (`/`) — G0 (Revisi 14 Des: Bentuk Tegas & Gerak Tanpa Kaku)

## 1. Tujuan & Arah (DESIGN 4.2, 4.7, 4.8, 8.4, 9.4–9.6)
- **Produk**: Simulator baterai energi 24 jam untuk mahasiswa dan pekerja digital yang menghitung sisa energi per jam dari rutinitas (tidur, kopi, layar, tugas) serta scan wajah 10 detik & cek bising 5 detik di browser, lalu memberi saran tindakan yang bisa langsung dijalankan.
- **Bentuk tegas (4.2 & 4.7)**: Wadah memakai radius **4px** (`Stage`, `Panel`, input, select, tooltip, popover, toast, token nilai), sheet/modal **6px**, checkbox **3px**, legenda & sel peta **2px**. Hanya tombol/segmen/penanda (pil), bodi baterai (`18px`), sel (`6px`), dan tokoh (`16px`) yang tetap bulat agar mata langsung tertuju ke instrumen. **Nol** `SectionDivider`, **nol** motif vektor di sudut kartu, **nol** nomor indeks bagian (`01`–`04`).
- **Tepat 3 tanda khas bentuk 4.7 di Landing**:
  1. Sudut kanan atas terpotong 16px (mobile 12px) di semua `Stage` (lapisan latar terpisah agar tooltip/fokus tidak terpotong).
  2. Blok offset `band` 12px di kanan-bawah Hero `Stage` (`≥1024px`).
  3. Kutub baterai 8×48px di sisi kanan CTA penutup `Stage` (`≥1024px`, tanpa `Battery24` dan tanpa tokoh).
- **Pemisah bagian (4.8)**: Pergantian latar lebar penuh `bg ↔ band` (tidak pernah dua `band` berturut-turut) + ruang 96px/64px.

## 2. Komposisi 7 Bagian (`max-w-[1200px]`, grid 12 kolom bergantian)
1. **Hero (`bg`, 5+7)**: Judul langsung, subjudul 2 kalimat (sebut scan wajah 10 detik), 3 keterangan (`Untuk mahasiswa & pekerja digital · Tanpa akun · Bukan alat medis`), Hero `Stage` berlabel `"Contoh: Raka, mahasiswa — tidur 5 jam, kopi jam 16.00"` + blok offset `band` + shared `<ViewTransition name="panggung">` & `name="tokoh"`, dan 1 baris alur anchor `Ceritakan harimu → Lihat baterai 24 jam → Lakukan sarannya` (tanpa nomor, bukan kartu).
2. **Kenalan dengan tokohmu (`band`, 5+7)**: Kiri teks pendek; kanan `Stage` berisi `CharacterPlayground` (tokoh besar 148px + slider energi kontinu + pemilih 8 ekspresi dengan `layoutId` `SPRING_SNAP`, crossfade teks, `RollingNumber`, morf wajah M12, fisika air 1D, & interpolasi warna bit RGB bersamaan).
3. **Satu hari, 24 sel (`bg`, 12)**: `AnnotatedBattery` + 1 kalimat tentang sumber input (tanpa nomor indeks).
4. **Yang menguras dan mengisi (`band`, 4+8)**: Kiri sticky; kanan `Stage` neraca interaktif (pil penguras kiri rata kiri, baterai mini + `RollingNumber` tengah, pil pengisi kanan rata kiri, indikator `layoutId` meluncur, hover/ketuk/fokus → `simulate()`/`applyWhatIf()` live).
5. **Satu perubahan kecil, malamnya beda (`bg`, 12)**: `WhatIfComparison` + 1 baris tautan jadwal tugas AI (`/hari-ini#jadwal`) dan sesi pemulihan 30 detik (`/recovery`).
6. **Scan wajah 10 detik, cek bising 5 detik (`band`, 7+5 penuh 1200px)**: Kiri `SensorFlowStage` yang **terus bergerak** (wajah titik LED terus dipindai garis sapu, 12 bar bising terus bergerak, aliran `"angka saja ↓"` ke `Saran AI`, dinding merah putus-putus `"Video & suara berhenti di sini"`), jeda otomatis saat offscreen / tab tersembunyi / reduced motion; kanan teks MediaPipe (kedipan, menguap) + tombol `"Coba scan wajah"` & `"Coba cek bising"`.
7. **Pertanyaan yang sering muncul + CTA akhir (`bg`, 4+8 + `Stage` lebar penuh)**: Accordion 5 pertanyaan (`4px`) + CTA akhir `Stage` lebar penuh berkutub baterai, **tanpa tokoh**.

## 3. Gerak Tidak Kaku (9.5–9.6) & Uji 0,25×
- Pemilih ekspresi tokoh (`layoutId` `SPRING_SNAP` + morf M12 + air + warna bit RGB simultan).
- Pemilih faktor Neraca (`layoutId` `SPRING_SNAP` + `RollingNumber` + crossfade teks).
- Animasi peraga sensor terus berulang saat di viewport, jeda di luar viewport / tab tersembunyi / reduced motion.
- Transisi antar halaman `<ViewTransition>` native (shared `tokoh` & `panggung`, arah `maju`/`mundur` di AppShell, header diam, reduced motion crossfade 120ms).
- Target kinerja CPU 4× lebih lambat: `≥50fps`.
