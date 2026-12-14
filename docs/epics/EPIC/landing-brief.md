# Brief Epic Landing (`/`) — G0

## 1. Tujuan & Arah (`unslop` + `DESIGN.md` v2)
- **Produk**: Simulator baterai energi 24 jam untuk mahasiswa dan pekerja digital yang menghitung sisa energi per jam dari rutinitas (tidur, kopi, layar, tugas) serta scan wajah 10 detik & cek bising 5 detik di perangkat, lalu menghasilkan saran tindakan nyata.
- **Karakter**: Tenang, presisi instrumen, jujur, tidak berteriak.
- **Dunia**: Panggung instrumen gelap (`stage` `#18231F`) di atas kertas hijau-abu tenang (`bg` `#F3F7F5`), dengan merah pekat (*crimson*) khusus zona `Kehabisan` & penguras energi.
- **Momen utama**: (1) Panggung baterai 24 sel LED hidup + tokoh 600 bit di hero yang bisa langsung digeser; (2) neraca interaktif menguras vs mengisi dengan baterai mini live; (3) panggung animasi sensor LED wajah & bar bising yang memutus video/suara di tepi perangkat.
- **Alur cerita**: `KONDISIMU → ENERGIMU → LAKUKAN INI` tanpa grid kartu putih seragam dan tanpa judul klise.

## 2. Bintang & Komposisi 7 Bagian (`max-w-[1200px]`, grid 12 kolom bergantian)
1. **Hero (`5+7`)**: Judul langsung untuk siapa + manfaat, subjudul 2 kalimat (sebut input & scan wajah 10 detik), 3 keterangan singkat (`Untuk mahasiswa & pekerja digital · Tanpa akun · Bukan alat medis`), Panggung contoh (`Contoh: Raka, mahasiswa — tidur 5 jam, kopi jam 16.00`, shared `<ViewTransition name="panggung">` & `name="tokoh"`), diikuti 1 baris alur anchor `01 Ceritakan harimu → 02 Lihat baterai 24 jam → 03 Lakukan sarannya` (bukan kartu).
2. **Kenalan dengan tokohmu (`5+7`)**: Kiri penjelasan pendek 2 kalimat; kanan `Stage` berisi `CharacterPlayground` (1 tokoh besar 156px + slider energi live + baris 8 ekspresi yang bisa diketuk).
3. **01 Satu hari, 24 sel (`12` di `bg-surface`)**: `AnnotatedBattery` berbasis `7342cfa` + 1 kalimat tentang sumber input (tidur, kopi, layar, tugas, scan wajah, bising).
4. **02 Yang menguras dan mengisi (`4+8` neraca interaktif)**: Kiri sticky 4 kolom; kanan `Stage` 8 kolom dengan pil penguras merah (kiri, rata kiri), baterai mini + angka energi live dari `simulate()`/`applyWhatIf()` di tengah, dan pil pengisi hijau (kanan, rata kiri). Hover/ketuk/fokus faktor langsung mengubah baterai. Mobile: baterai sticky di atas, 2 daftar bertumpuk.
5. **03 Satu perubahan kecil (`12` di `bg-band`)**: `WhatIfComparison` (`stage-compare`) berbasis `7342cfa` + 1 baris *"Di simulator kamu juga dapat jadwal tugas dari AI dan sesi pemulihan 30 detik"* + tautan langsung ke `/hari-ini#jadwal` dan `/recovery`.
6. **04 Scan wajah 10 detik, cek bising 5 detik (`7+5`, lebar penuh `1200px`)**: Kiri `Stage` animasi `SensorFlowStage` (wajah titik bit LED disapu garis pindai + bar bising bergerak + panah `"angka saja"` ke kotak `Saran AI` + garis putus merah `"video & suara berhenti di sini"`, diputar sekali saat masuk viewport + tombol `"Putar ulang"`); kanan teks bahasa biasa tentang MediaPipe (kedipan, menguap) + tombol `"Coba scan wajah"` & `"Coba cek bising"` + tautan `/privacy`.
7. **FAQ (`4+8`) + CTA akhir (`Stage` lebar penuh, TANPA tokoh)**: Judul kiri + accordion kanan (5 pertanyaan nyata), ditutup `Stage` lebar penuh tanpa `<Character>` sesuai aturan G2.

## 3. Target Breakpoint & Tinggi Halaman
- Breakpoint uji wajib: `1440×900` (siang & malam) dan `375×812` (siang & malam), plus uji reduced motion & CPU 4× lebih lambat (`≥50fps`).
- Batas tinggi total: `≤ tinggi landing 7342cfa + 1200px`.
- Jumlah tokoh per halaman: Hero (1 besar, `name="tokoh"`) + Kenalan (1 besar + 8 mini ekspresi) + Logo statis 24px. **0 tokoh di CTA akhir.**

## 4. Momen Gerak (M1–M20 & G7)
- Hero: urutan pembuka angka bergulir (`M5`), sel mengisi daya (`M3`), geser penanda kopi (`M4`), reaksi tokoh (`M10`–`M13`), shared morph `panggung` & `tokoh` ke `/hari-ini` (`G7`).
- Kenalan: goyang air bit saat diketuk, morf ekspresi diam di tempat (`initial={false}`), slider energi live.
- Neraca: hover/ketuk/fokus faktor → baterai mini & `RollingNumber` berubah live.
- Sensor: garis pindai menyapu wajah LED + bar bising bergerak sekali saat masuk viewport (`IntersectionObserver`) + tombol `"Putar ulang"`.
- Semua gerak otomatis melambat/berhenti pada `prefers-reduced-motion` dan saat offscreen (`G6`).

## 5. Aturan Paling Berisiko Dilanggar
- Teks `<14px` atau prosa rata kanan pada sisi penguras neraca (harus `≥14px` dan rata kiri).
- Bagian privasi/sensor menyempit di bawah `1200px` (harus `7+5` penuh `max-w-[1200px]`).
- Duplikasi tokoh atau menyisakan tokoh di CTA penutup.
- Tinggi total halaman melampaui `tinggi(7342cfa) + 1200px` karena padding vertikal boros.
- Performa jatuh di bawah 50fps pada CPU 4× lebih lambat bila animasi offscreen tidak dijeda.

## 6. Skenario Uji UX (G2/G3)
1. Pembaca pertama paham dalam 5 detik untuk siapa CircaDay, apa yang diisi (termasuk scan wajah 10 detik), dan apa hasilnya.
2. Geser kopi / klik `"Tanpa kopi"` di hero → angka, zona, tokoh, dan sel baterai langsung berubah.
3. Klik 8 ekspresi & geser slider di `"Kenalan dengan tokohmu"` → air bit & ekspresi sinkron tanpa remount loncat.
4. Hover/klik/fokus faktor di `"Neraca"` → baterai mini tengah naik/turun sesuai mesin energi.
5. Scroll ke bagian 04 → animasi scan wajah LED berjalan sekali, tombol `"Putar ulang"` memutar ulang, reduced motion menampilkan keadaan akhir bersih.
6. Klik `"Buka simulator"` → transisi `<ViewTransition>` halus ke `/hari-ini` tanpa bentrok dengan tombol tema radial.
