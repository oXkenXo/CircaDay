# DESIGN.md — Sistem Visual CircaDay (v2)

Sumber tunggal untuk tampilan CircaDay: warna, tipografi, lapisan, grid, instrumen baterai, tokoh, gerak, interaksi, dan bahasa.
Perilaku teknis dan desain per halaman ada di [FRONTEND.md](FRONTEND.md). Jika keduanya berbeda soal **tampilan atau gerak**, dokumen ini yang menang.

> **Status:** v2, 14 Des 2026. Menggantikan v1 (dikunci 14 Des pagi). Alasan revisi: hasil UI v1 terasa biasa, kaku,
> tidak modern, layout berantakan, dan tidak interaktif. Arah v2 = **B "panggung instrumen"**: halaman terang,
> data energi tampil di panggung gelap seperti alat ukur yang presisi.
> **Target:** juara 1 Techcomfest 2027, termasuk penghargaan Best Visual Aesthetics. Setiap halaman harus terlihat seperti
> buatan desainer frontend profesional, bukan template.
> **Urutan otoritas:** README (PRD) > DESIGN.md / FRONTEND.md > skill desain > hasil Stitch > selera AI.

---

## Daftar isi
0. [Yang berubah dari v1](#0-yang-berubah-dari-v1)
1. [Konsep & arah](#1-konsep--arah)
2. [Warna](#2-warna)
3. [Tipografi](#3-tipografi)
4. [Lapisan, bentuk, garis, bayangan](#4-lapisan-bentuk-garis-bayangan)
5. [Grid, tata letak, dan kerapian](#5-grid-tata-letak-dan-kerapian)
6. [Ikon](#6-ikon)
7. [Instrumen baterai (anatomi)](#7-instrumen-baterai-anatomi)
8. [Tokoh baterai](#8-tokoh-baterai)
9. [Gerak hidup (kepribadian gerak)](#9-gerak-hidup-kepribadian-gerak)
10. [Interaksi & keadaan elemen](#10-interaksi--keadaan-elemen)
11. [Komponen visual](#11-komponen-visual)
12. [Maksimal tiap halaman](#12-maksimal-tiap-halaman)
13. [Polesan tingkat desainer](#13-polesan-tingkat-desainer)
14. [Bahasa & teks](#14-bahasa--teks)
15. [Tema malam](#15-tema-malam-fr-35-p2)
16. [Checklist review desain](#16-checklist-review-desain)

---

## 0. Yang berubah dari v1

| Area | v1 | v2 |
|---|---|---|
| Hero | Pita `band` pucat, baterai putih seperti progress bar | **Panggung gelap** (`stage`) berisi angka raksasa, tokoh, baterai dengan anatomi alat ukur |
| Angka utama | 48px, tenggelam | **Angka panggung** 104px desktop / 64px mobile, warna sesuai zona |
| Sel baterai | Kotak pastel datar | Sel dengan kilau atas, sel tidur bergaris miring, sel "sekarang" ditunjuk, skala jam bertingkat |
| Zona di panggung | Pastel (terang = lelah, gelap = segar, terbalik dengan intuisi) | **Terang = energi**: segar paling terang, kehabisan memakai koral `accent` |
| Grid | "Maks 1120px, rata kiri", tanpa aturan kolom | 12 kolom tegas, aturan kerapian A1–A12, batas elemen per area |
| Jarak antar bagian | 48px | 96px desktop / 64px mobile; rapat di dalam kelompok, lega di antara kelompok |
| Gerak | Sebagian besar hanya transisi warna | **Kepribadian gerak**: berpegas, tokoh bernyawa (kedip, napas, reaksi), sel "mengisi daya", penanda diseret lalu memantul |
| Interaksi | Banyak teks statis | Setiap elemen interaktif punya 6 keadaan yang dirancang (bagian 10) |
| Tokoh | Kecil, pasif | Lebih besar, 8 ekspresi, bereaksi terhadap setiap perubahan energi; **hemat**, hanya di lokasi 8.4 |
| Bentuk (rev. 14 Des) | Radius besar di semua kartu, motif vektor di sudut, pembatas bervektor | **Sudut tegas 4px**, permainan bentuk dari baterai (4.7), pemisah = pergantian latar (4.8) |

Yang **tetap**: konsep baterai 24 sel, palet satu hue hijau + satu koral, Gabarito + Lexend, Lucide, larangan slop, bahasa Indonesia santai.

---

## 1. Konsep & arah

**Satu ide:** seluruh hari pengguna digambar sebagai **satu baterai mendatar berisi 24 sel**, satu sel per jam,
dari bangun sampai bangun lagi. Warna sel = energi pada jam itu. Semua elemen lain melayani baterai ini.

**Arah B — panggung instrumen.** Halaman terang dan lega seperti kertas. Data energi yang paling penting ditaruh di
**panggung gelap** yang terasa seperti layar alat ukur: angka besar, skala jam, penanda yang bisa diseret. Kontras
terang–gelap ini memberi satu titik fokus yang jelas, terlihat modern, dan membuat warna zona menyala tanpa glow.

**Nuansa:** presisi seperti instrumen, hangat seperti teman. Presisi datang dari grid, skala, angka tabular, dan
garis rambut. Kehangatan datang dari tokoh baterai, bahasa, dan gerak yang berpegas.

**Lima prinsip desainer** (dipakai untuk memutus perdebatan desain):
1. **Satu bintang per layar.** Setiap lipatan pertama punya satu elemen yang jelas paling penting (biasanya panggung). Lainnya mengalah: lebih kecil, lebih pucat, lebih sedikit.
2. **Warna = energi.** Warna hanya untuk zona energi dan satu koral untuk hal mendesak. Hierarki selain itu memakai ukuran, bobot, dan jarak.
3. **Sebab-akibat terlihat dan terasa.** Setiap input langsung mengubah baterai yang sama, dan perubahan itu **digerakkan** (sel menyala, angka bergulir, tokoh bereaksi) agar mata menangkap akibatnya.
4. **Sentuh datanya langsung.** Ubah nilai dengan menyeret penanda di baterai, mengetuk kata di kalimat, atau mengetuk sel, bukan lewat form panjang.
5. **Tenang di luar, hidup di dalam.** Tata letak tenang dan rapi; kehidupan hanya ada di panggung dan tokoh. Tidak ada dekorasi yang bergerak.

---

## 2. Warna

### 2.1 Token permukaan terang (bawaan)
| Token | Hex | Dipakai untuk | Kontras |
|---|---|---|---|
| `bg` | `#F3F7F5` | Latar halaman | — |
| `band` | `#E7F0EC` | Latar bagian berselang di landing, kepala `/history` | ink 12,2:1 · ink-2 5,1:1 |
| `surface` | `#FFFFFF` | Panel, sheet, modal, tooltip, tombol sekunder | — |
| `border` | `#DDE5E1` | Garis rambut 1px, garis input | — |
| `ink` | `#1F2E29` | Teks utama, ikon, tombol utama | 13,1:1 di `bg` |
| `ink-2` | `#546962` | Teks sekunder, label, metadata | 5,4:1 di `bg` |
| `on-ink` | `#FFFFFF` | Teks di atas tombol `ink` | 14,7:1 |
| `accent` | `#D9363E` | Merah pekat (*crimson*): tanda mendesak, sel Kehabisan di panggung, isi tokoh saat Kritis | ≥ 3,4:1 (angka besar di `stage`) |
| `accent-text` | `#9E1B24` | Teks/angka mendesak merah pekat di permukaan terang | 7,3:1 di `bg` (WCAG AAA) |
| `focus` | `#1F2E29` | Cincin fokus 2px + offset 2px di permukaan terang | — |

### 2.2 Token panggung (permukaan gelap)
Panggung adalah lapisan khusus untuk data energi utama (bagian 4.1). Hue sama dengan `ink` (±160°).

| Token | Nilai | Dipakai untuk | Kontras di `stage` |
|---|---|---|---|
| `stage` | `#18231F` | Latar panggung | 15,0:1 terhadap `bg` (pemisah kuat) |
| `stage-well` | `#111916` | Lubang tempat sel duduk (track di dalam baterai) | — |
| `stage-line` | `#34453E` | Garis rambut, tick jam minor, arsir sel tidur | dekoratif |
| `on-stage` | `#EEF4F1` | Teks utama, angka netral | 14,5:1 |
| `on-stage-2` | `#A9BAB3` | Label, skala jam, garis bodi baterai | 8,0:1 |
| `focus-stage` | `#EEF4F1` | Cincin fokus di panggung | — |
| `sheen` | `rgba(255,255,255,.22)` | Kilau 2px di sisi atas setiap sel | — |
| `stage-edge` | `inset 0 1px 0 rgba(255,255,255,.06)` | Garis cahaya 1px di tepi atas panggung | — |

### 2.3 Pemetaan zona (dua ramp, satu arti)
Satu permukaan = satu ramp. **Legenda selalu duduk di permukaan yang sama dengan baterai yang dijelaskannya.**

| Zona (kode) | Label UI | Rentang | Ramp terang (`cell-*`) | Ramp panggung (`stage-*`) |
|---|---|---|---|---|
| Puncak | **Segar** | 70–100 | `#3E9A74` | `stage-segar` `#5CCB98` (8,0:1) |
| Stabil | **Cukup** | 40–69 | `#7CC0A0` | `stage-cukup` `#3A8C6B` (4,0:1) |
| Rendah | **Mulai lelah** | 25–39 | `#C4E3D3` | `stage-lelah` `#2B5546` (1,9:1, dibantu kilau + label) |
| Kritis | **Kehabisan** | < 25 | `#DF4A52` | `accent` `#D9363E` (merah pekat) |
| (tidur) | **Tidur** | — | `#E3EAF3` | `stage-tidur` `#1F2B33` + arsir miring `stage-line` |

- Ramp panggung mengikuti intuisi **"makin terang, makin bertenaga"**, dan Kehabisan menyala **merah pekat (*crimson*)**. Ramp terang dipakai di permukaan putih (mini baterai di daftar, isi tokoh, pratinjau admin).
- Kode dan API tetap memakai istilah PRD (`Puncak`, `Stabil`, `Rendah`, `Kritis`). Label ramah hanya untuk UI.
- Zona tidak pernah hanya disampaikan lewat warna: selalu ada legenda, tooltip, dan kalimat ringkasan.
- Tidak ada warna lain. Ungu, biru-ungu, gradasi pelangi, dan warna "brand" tambahan dilarang. Pendar *backlit* terkendali hanya diizinkan pada sel & bodi baterai panggung serta puncak bit tokoh memakai `color-mix()` dari token panggung (bukan neon di luar token).

### 2.4 Proporsi warna per layar
Kira-kira **70% terang** (`bg`, `surface`) · **20% panggung** (`stage`) · **10% warna zona + koral**.
Panggung yang memenuhi lebih dari ±40% lipatan pertama membuat halaman terasa "dark mode setengah jadi". Pengecualian: dialog scan/bising (bagian 12).

---

## 3. Tipografi

Font lewat `next/font/google`, di-host sendiri (CSP `font-src 'self'`). **Gabarito** untuk tampilan dan angka, **Lexend** untuk teks.

| Peran | Font | Desktop | Mobile | Bobot | LH | Tracking |
|---|---|---|---|---|---|---|
| **Angka panggung** (persen utama) | Gabarito | 104px | 64px | 700 | 0.9 | -0.045em |
| Judul landing (hanya `/`) | Gabarito | 72px | 40px | 700 | 1.02 | -0.03em |
| Judul halaman | Gabarito | 48px | 32px | 700 | 1.04 | -0.032em |
| Angka sedang (Kesiapan tidur, hasil scan) | Gabarito | 40px | 32px | 700 | 1 | -0.03em |
| Judul bagian | Gabarito | 26px | 21px | 700 | 1.2 | -0.022em |
| Wordmark | Gabarito | 22px | 20px | 700 | 1 | -0.01em |
| Teks lead (di bawah judul) | Lexend | 19px | 17px | 400 | 1.55 | -0.005em |
| Teks utama | Lexend | 17px | 16px | 400 | 1.6 | 0 |
| Label instrumen (di panggung) | Lexend | 15px | 14px | 500 | 1.3 | 0.005em |
| Teks pendukung | Lexend | 15px | 15px | 400 | 1.6 | 0 |
| Tombol & label | Lexend | 15px | 15px | 500 | 1.33 | 0 |
| Label terkecil | Lexend | 14px | 14px | 400 | 1.43 | 0 |

Aturan:
- Ukuran judul dan angka mengalir dengan `clamp()` di antara nilai mobile dan desktop.
- **Angka panggung:** tanda `%` berukuran 45% dari angka, rata atas dengan tinggi huruf kapital, jarak 0.04em. Satuan kecil seperti ini adalah ciri tipografi data profesional.
- **Tidak ada teks di bawah 14px.** Teks utama selalu 400. Sentence case di mana pun; tanpa huruf kapital semua, tanpa italic.
- Semua angka `tabular-nums`; angka di kolom rata kanan. Angka panggung tabular agar tidak bergoyang saat bergulir.
- Format Indonesia: desimal koma (`4,3%`), jam titik (`16.00`), rentang en dash (`40–69`), minus asli `−`.
- Panjang baris teks 45–68 karakter (`max-width: 64ch`). Judul `text-wrap: balance`, paragraf `text-wrap: pretty`.
- Tanda kutip melengkung (“ ” ’), tautan bergaris bawah dengan offset 0.2em, tebal 1px.
- Hierarki dibuat dari **kontras skala** (minimal 1,5× antar tingkat yang bersebelahan) dan **permainan bobot editorial dua tingkat** pada judul (`font-bold text-ink` untuk frasa utama + `font-normal text-ink-2` untuk nuansa pendukung). **Tanpa nomor indeks bagian** (`01`, `04`, dst.; revisi 14 Des, sesuai slop no. 9). Angka urut hanya untuk langkah yang memang berurutan dan dibaca berurutan ("Langkah 2 dari 3" di sesi pemulihan), bukan dari warna pelangi atau kapital semua.

---

## 4. Lapisan, bentuk, garis, bayangan

### 4.1 Sistem lapisan
| Lapisan | Token | Isi | Aturan |
|---|---|---|---|
| L0 Halaman | `bg` | Seluruh latar | Polos. Tanpa titik, grid, atau noise. |
| L1 Bagian berselang | `band` | Bagian berselang di landing, kepala `/history` | Selebar layar. Tidak pernah dua `band` berturut-turut. |
| L2 Panel | `surface` + 1px `border` | Kelompok isi (jadwal, saran, kopi) | Satu tingkat saja; tidak ada panel di dalam panel. |
| L3 **Panggung** | `stage` + `stage-edge` | Hanya data energi utama: instrumen baterai, peta energi, sesi pemulihan, kamera scan | Maks **1 per lipatan**, maks 2 per halaman (landing maks 3). |
| L4 Mengambang | `surface` + bayangan | Tooltip, popover, sheet, modal, toast, penanda yang sedang diseret | Satu-satunya lapisan yang berbayang. |

Panggung tidak berisi panel. Panggung boleh duduk di L0 atau L1, tidak di dalam L2.

### 4.2 Radius
| Elemen | Radius |
|---|---|
**Revisi 14 Des:** sudut wadah dibuat **tegas**. Radius besar di setiap kartu + bayangan lembut adalah ciri template AI.
Yang tetap bulat hanya yang bulatnya punya arti: bisa disentuh (tombol, penanda) atau benda (baterai, tokoh).

| Elemen | Radius |
|---|---|
| Panggung | 4px + **sudut terpotong** kanan atas (4.7) |
| Panel | 4px |
| Sheet, modal | 6px (sheet mobile: atas saja) |
| Tooltip, popover, input, select, toast | 4px |
| Token nilai (Kalimat hari ini), chip | 4px |
| Checkbox | 3px |
| Kotak legenda, sel peta energi | 2px |
| Bodi baterai | 18px (mini 6px) — benda, tetap membulat |
| Sel baterai | 6px (mini 2px) |
| Tokoh | 16px |
| Tombol, kontrol bersegmen, penanda jam | pil penuh |

Kontras bentuk itu disengaja: di antara wadah bersudut tegas, baterai dan tokoh menjadi satu-satunya yang membulat,
sehingga mata langsung tertuju ke sana.
Radius bersarang: elemen dalam tidak boleh terlihat "lebih bulat" dari wadahnya (kecuali baterai, tokoh, tombol).

### 4.3 Garis
- Pemisah dan input di permukaan terang: 1px `border`. Di panggung: 1px `stage-line`.
- Bodi baterai di panggung: 2px `on-stage-2`; bodi tokoh: 2,5px `ink`. Mini baterai: 1,5px `ink`.
- Garis penanda jam: 1,5px putus-putus (6 on, 4 off) `on-stage-2`; saat diseret menjadi garis penuh `on-stage`.
- Sel membaik di mode "Gimana kalau": outline 2px putus-putus `on-stage`.
- **Tidak ada border kiri berwarna** di kotak mana pun.

### 4.4 Bayangan
Hanya L4: `0 1px 2px rgba(31,46,41,.06), 0 8px 24px rgba(31,46,41,.10)`.
Penanda yang sedang diseret memakai bayangan ini juga. Panggung **tidak** berbayang; kedalamannya dari kontras + `stage-edge`.
Tidak ada glow, tidak ada `backdrop-filter: blur` dekoratif, tidak ada bayangan berwarna.

### 4.5 Tekstur
Hanya satu: **lanskap bukit satu hue** (3 lapis `cell-lelah` → `cell-cukup` → `cell-segar`), SVG buatan sendiri.
Dipakai di penutup landing, panel kiri `/auth`, 404, dan gambar OG 1200×630. Tidak di halaman kerja.
Grid titik di pita hero sempat dipakai lalu **dihapus** (14 Des) karena mengganggu. Tidak dipakai juga: grain, halftone,
dithering, blob, glassmorphism, gradasi berwarna, foto blur, blueprint grid, contour lines.
Garis vektor aksen yang **boleh** dipakai diatur terpisah di 4.9 (hanya di ruang sepi, bukan di kartu).

### 4.6 Jarak (dasar 4px, ritme 8px)
`4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128`
- Antar bagian utama: **96px desktop / 64px mobile**. Antar panel dalam satu bagian: 24px / 16px.
- Padding panggung: 32px desktop / 20px mobile. Padding panel: 24px / 16px.
- Judul bagian → isi: 16px; di atas judul bagian: dua kali lipat jarak di bawahnya.
- Tombol 48px tinggi, padding samping 24px (lebih besar dari atas-bawah).
- Prinsip: **rapat di dalam kelompok, lega di antara kelompok.**

### 4.7 Permainan bentuk (tanda khas, pengganti motif vektor)
Karakter visual datang dari **bentuk wadahnya sendiri**, bukan hiasan yang ditempel. Semua bentuk berasal dari benda
yang sama: baterai dan alat ukur. Maks **3 tanda khas per halaman**; tiap tanda punya alasan.

| Tanda | Bentuk | Di mana | Aturan |
|---|---|---|---|
| **Sudut terpotong** | Sudut kanan atas dipotong miring 16px (mobile 12px), seperti casing perangkat | Semua Panggung; maks satu Panel utama per halaman | `clip-path: polygon(...)`. Garis tepi di sisi miring digambar ulang lewat lapisan `::before` dengan polygon yang sama, inset 1px, agar tepi tetap utuh. Fokus/tooltip tidak boleh terpotong: konten yang meluap ditaruh di luar lapisan ber-`clip-path`. |
| **Kutub baterai** | Tonjolan 8×48px warna `stage`, radius 0 4 4 0, di tengah sisi kanan panggung | Panggung yang **tidak** berisi baterai 24 sel (sesi pemulihan, sensor, CTA penutup) di ≥1024px; maks satu per halaman | Panggungnya sendiri menjadi baterai. Tidak dipakai pada panggung berisi Battery24 agar tidak ada dua kutub bertumpuk. Duduk di gutter, tidak menggeser grid. Tidak di mobile. |
| **Blok offset** | Persegi `band` tanpa radius, ukuran sama dengan panggung, digeser 12px ke kanan-bawah di belakangnya | Maks **satu per halaman**, di belakang bintang halaman (≥1024px) | Ini bentuk, bukan bayangan (4.4 tetap berlaku). Malam: `band` malam. |
| **Tepi berundak** | Tepi atas bagian berlatar `band`/`stage` lebar penuh dibuat 3 anak tangga setinggi 8px, lebar anak tangga = 1 kolom grid | Maks satu per halaman, pada pergantian latar | `clip-path` atau SVG polos satu warna. Tidak di halaman kerja padat (`/admin`). |

**Dilarang:** motif vektor dekoratif di dalam/di sudut kartu, panel, atau panggung (busur dial, gelombang, grid-corner; aksen ruang sepi hanya di luar wadah, lihat 4.9), ornamen di tengah garis pemisah non-LED, blob generik/lingkaran dekoratif tanpa asal-usul, gradasi bentuk/pelangi, bentuk yang tidak berasal dari baterai/alat ukur. Pengecualian resmi: bentuk cair `percikan-energi` yang berasal dari air baterai Betra (diatur ketat di 4.9) dan **Lapisan Bit** turunan matriks LED baterai 24 sel (diatur ketat di 4.10).

### 4.8 Pemisah antar bagian
`SectionDivider` (`ticks`, `wave`, `notch`) **tidak dipakai lagi**. Pemisah memakai salah satu, berurutan menurut prioritas:
1. **Pergantian latar lebar penuh**: `bg` ↔ `band`, dan pada landing satu bagian `stage` gelap lebar penuh.
   Ini pemisah utama dan paling kuat. Boleh memakai tepi berundak (4.7) maks sekali.
2. **Ruang**: jarak antar bagian 96px desktop / 64px mobile (4.6) tanpa garis, bila dua bagian berlatar sama.
3. **Garis rambut polos atau `BitDivider` (4.10)**: garis rambut 1px `border` selebar wadah 1200px, atau **`BitDivider`** (24 sel mini LED 6×10px, maks 3 per halaman) yang boleh dipadukan dengan pergantian latar untuk memberi ritme perangkat hidup.

### 4.9 Vektor kreatif (aksen di ruang sepi, revisi 14 Des)
Garis vektor buatan sendiri **boleh** dipakai untuk menghidupkan area yang terasa sepi, dengan syarat ketat.
Tujuannya memberi rasa "dibuat dengan tangan", bukan menghias setiap sudut.

**Di mana boleh:** hanya di **ruang kosong di luar wadah**: margin samping judul bagian, celah di sebelah blok teks
pendek, latar hero di luar panggung, bagian berlatar `band`/`stage` lebar penuh, keadaan kosong, 404.
**Di mana dilarang:** di dalam atau di sudut kartu, Panel, Panggung, sheet, toast (khusus **Lapisan Bit** turunan matriks LED di dalam Panel/Panggung diatur terpisah di 4.10; motif dekoratif lain tetap dilarang); di belakang teks atau data
(tidak boleh menurunkan kontras); di halaman kerja padat; sebagai pembatas bagian non-LED.

**Kosakata (semua dari dunia CircaDay, garis 1–1,5px, token saja):**
| Varian | Bentuk | Cocok untuk |
|---|---|---|
| `sirkadian` | Kurva gelombang 24 jam dengan titik kecil matahari di puncak dan bulan di lembah | Hero landing |
| `skala-jam` | Busur dial dengan 24 tick, tick tiap 6 jam lebih panjang | Riwayat |
| `orbit` | Lintasan elips tipis dengan dua titik (matahari, bulan) | Pemulihan |
| `sel-terurai` | 4–6 sel baterai garis tepi yang lepas dan berserakan miring | 404, auth |
| `jejak-bit` | Titik bit LED membentuk pola gelombang yang memudar | Privasi |
| `gelombang-suara` | Bar/garis amplitudo vertikal tipis | Bagian sensor landing (cadangan) |
| `rasi-wajah` | Titik-titik landmark wajah yang dihubungkan garis rambut | Cadangan |
| `percikan-energi` | Bentuk organik cair dari air baterai Betra (`splashPath` Catmull-Rom + 1–3 tetes kecil terlepas), isi token zona `--cell-*`, blur `0` | Hero landing (`segar`), band fitur landing (`cukup`), `/history` kosong (`lelah`), `404` (`habis`), `/recovery` selesai (zona energi baru) |

**Aturan penempatan (revisi 15 Des, setelah percobaan pertama terasa "asal tempel"):**
1. **Wajib berjangkar.** Setiap vektor berawal/berakhir pada elemen nyata (tepi panggung, penanda langkah, tokoh)
   atau pada tepi layar (*bleed*), dan **menghubungkan** sesuatu. Uji: tulis satu kalimat "vektor ini menghubungkan
   X dengan Y karena Z". Kalau tidak bisa, hapus.
2. **Dilarang melayang di pojok.** Tidak boleh diposisikan dengan offset bebas dari sudut bagian
   (`absolute right-6 bottom-2`, `left-3 bottom-6`, dst.). Posisi dihitung dari elemen jangkarnya, di grid yang sama.
3. **Besar dan sengaja, atau tidak sama sekali.** Lebar minimal 3 kolom grid, atau bleed sampai tepi layar.
   Coretan kecil (< 200px) dilarang, kecuali sel berserakan di sekitar tokoh 404.
4. **Sejajar grid.** Ujung vektor jatuh di garis kolom atau baseline judul, tidak di koordinat sembarang.
5. **Tidak menyilang huruf.** Boleh lewat di antara elemen (melalui titik penanda), tidak menembus teks.

**Peta (revisi 17 Des — `percikan-energi` menggantikan sebagian vektor garis kaku):**
| Halaman | Aksen | Penempatan & makna |
|---|---|---|
| Landing, hero | `percikan-energi` (`segar`) | Di luar panggung, ruang kosong kanan atas (bebas dari teks). Makna: percikan air energi dari baterai Betra saat hari dimulai. |
| Landing, bagian fitur (`#dapat`, `band`) | `percikan-energi` (`cukup`) | Margin kiri bawah di luar panggung (`≥ 768px` saja agar mobile maks 1). Makna: kesinambungan energi sepanjang aktivitas. |
| `/history` kosong | `percikan-energi` (`lelah`) | Ruang kosong di belakang ilustrasi kosong (di luar Panggung). |
| `404` / error | `percikan-energi` (`habis`) | Di belakang tokoh Malu, bebas dari judul dan tombol. |
| `/recovery` layar selesai | `percikan-energi` (sesuai zona energi baru) | Muncul sekali (`scale 0.9 → 1`, 400ms) lalu bergerak pelan di ruang kosong luar Panggung. |
| `/auth` | `sel-terurai` | Sel-sel berserakan di puncak bukit lanskap, bebas dari teks. |
| Halaman lain | **tidak ada** | `/hari-ini`, `/recovery` (awal), `/history` (terisi), `/settings`, `/privacy`, `/admin`. |

**Aturan khusus `percikan-energi` (`EnergySplash`):**
- **Asal-usul:** bentuk cair berasal dari air di dalam baterai Betra (bukan blob generik atau gradasi pelangi).
- **Warna & opasitas:** isi memakai token zona (`--cell-segar`, `--cell-cukup`, `--cell-lelah`, `--cell-habis`) tanpa hex; opasitas `--splash-opacity` **0,08–0,14** (Siang, baku 0,12) dan **0,10–0,18** (Malam, baku 0,15); **tanpa blur** (`filter: none` — lembut lewat opasitas, bentuk tetap tegas).
- **Gerak (9.5):** gerak GPU sangat pelan **12–18 detik** per siklus (rotasi/skala ±2–3°, tetes melayang 4–8px); berhenti otomatis di luar viewport (`IntersectionObserver`), saat tab tersembunyi, dan saat `prefers-reduced-motion` (tampil diam).
- **Batas jumlah & mobile:** total aksen (`AccentVector` + `EnergySplash`) **maks 2 per halaman** desktop; di `< 768px` **maks 1 per halaman**, lebar **≤ 60% lebar layar**, di dalam wadah ber-`overflow-hidden` (0 scroll horizontal). Dilarang di dalam/sudut kartu, Panel, Panggung, sheet, toast, di belakang teks/data, `/admin`, dan zona padat `/hari-ini`.

Varian `skala-jam`, `orbit`, `jejak-bit`, `rasi-wajah` **tidak dipakai** sampai ada jangkar yang bermakna
(usulkan dulu di docs/epics/usulan.md). `rasi-wajah` tidak dipakai di landing karena animasi peraga sensor sudah
menampilkan titik wajah.

**Warna & bobot:** garis `border` (di `bg`/`band`) atau `stage-line` (di `stage`); aksen titik kecil boleh
`cell-segar`/`accent` maks 2 titik. Tidak boleh lebih menonjol dari panggung: uji picingkan mata, vektor harus
"hilang" lebih dulu.

**Gerak (tetap tidak kaku):** tergambar sekali saat pertama tampil (`stroke-dashoffset`, 900–1200ms), lalu bergerak
sangat pelan berulang (siklus ≥ 8 detik, geser/denyut ≤ 8px atau opacity ±10%). Berhenti di luar viewport, saat tab
tersembunyi, dan saat reduced motion (tampil statis). Tanpa parallax scroll.

**Teknis:** satu komponen `AccentVector variant=...`, SVG inline `aria-hidden`, `pointer-events-none`, posisi
absolut di dalam bagian ber-`overflow-hidden` (tidak boleh membuat scroll horizontal). Di < 768px disembunyikan bila
menabrak konten.

### 4.10 Lapisan Bit (ambient turunan matriks LED baterai, revisi 18 Des)
Satu bahasa visual ambient yang diturunkan langsung dari matriks bit LED baterai 24 sel agar seluruh aplikasi terasa seperti satu perangkat hidup, bukan kartu datar yang terpisah-pisah. Sebagian lapisan **membawa data nyata** dari mesin energi.

**Sumber tunggal:** `src/components/ambient/` (`BitField`, `BitDivider`, `ScanSweep`, `BitConstellation`) dan utilitas murni `src/lib/ambient.ts`. Warna hanya dari token zona (`--cell-segar`, `--cell-cukup`, `--cell-lelah`, `--cell-habis`) yang diambil dari satu sumber energi SEKARANG (`useLiveAmbientZone`), serta `--ink-3` untuk bit redup. Tanpa hex dan tanpa dependensi tambahan.

| Komponen | Peran & wujud | Aturan opasitas & gerak | Tempat boleh |
|---|---|---|---|
| **`BitField`** | Latar kartu bernapas di `Panel` (opt-in lewat prop `ambient`, bawaan mati). Dasar: grid titik 2px CSS `radial-gradient` (jarak 12px desktop / 14px mobile) yang di-mask agar memudar di belakang area teks. 4 varian: `idle` (5–8 bit deterministik menyala-padam 3–6 detik), `decay` (12 kolom kurva sisa kafein dari `caffeineAt`), `ticks` (kolom jam pengingat aktif & jadwal tugas, tugas berat lebih terang), `progress` (satu baris bit tepi bawah bangun→sekarang dengan ujung berkedip). | Titik dasar `--bit-grid-opacity` **0,055** (Siang) / **0,075** (Malam); bit menyala puncak `--bit-glow-opacity` **0,28–0,36**. Sentuhan kursor desktop (`pointer: fine` saja, radius ±80px via rAF-throttled `--mx/--my`). GPU `opacity`/`transform` saja. | Kartu di `/hari-ini`, `/recovery`, `/history`, `/settings`. |
| **`BitDivider`** | Pemisah antar bagian: 24 sel mini `6×10px`, radius `1px`, celah `3px`, diapit garis rambut selebar wadah 1200px. | Saat masuk viewport: menyala kiri→kanan sekali (stagger 25ms, ±600ms) memakai warna zona sekarang, lalu turun ke kecerahan 40% dan diam (tidak berulang saat scroll naik-turun). Maks **3** per halaman. | Landing `/`, `/history`, `/settings`. |
| **`ScanSweep`** | Satu garis cahaya horizontal 1px + pendar tipis di dalam lapisan latar Panggung gelap (`Stage`). | Menyapu atas→bawah 1,2 detik setiap ±9 detik (jitter ±2 detik), puncak opasitas **0,12**, di-mask agar tidak melintasi angka utama. | Hanya di `Stage` gelap. |
| **`BitConstellation`** | 20–30 bit jarang membentuk kurva sirkadian 24 jam samar, berkelip pelan acak. | Mengambang di atas `EnergySplash` sebagai partikel energi; total aksen ruang-kosong tetap ≤ 2 per halaman. | Hero landing (luar panggung), `/history` kosong, `404`. |

**Aturan keras:**
- **Dilarang** di `/admin`, sheet/modal, toast, popover, dan input form.
- **Kinerja:** titik dasar memakai CSS `radial-gradient` (bukan ribuan elemen DOM); varian `idle` maks 8 elemen absolut per kartu; tanpa `canvas` rAF per kartu; semua animasi berhenti di luar viewport (`IntersectionObserver`), saat tab tersembunyi, dan saat `prefers-reduced-motion` (tampil diam).
- **Aksesibilitas & kestabilan:** semua elemen `aria-hidden="true"` dan `pointer-events-none`, posisi absolut tidak menggeser layout (0 CLS), seed deterministik + render klien setelah mount untuk menghindari hydration mismatch.

---

## 5. Grid, tata letak, dan kerapian

### 5.1 Grid
| Breakpoint | Lebar | Kolom | Gutter | Margin samping | Lebar konten maks |
|---|---|---|---|---|---|
| Mobile | 360–767 | 4 | 16 | 16 | penuh |
| Tablet | 768–1023 | 8 | 20 | 24 | penuh |
| Desktop | 1024–1439 | 12 | 24 | 32 | 1200px, di tengah |
| Lebar | ≥ 1440 | 12 | 24 | auto | 1200px, di tengah |

Tata letak memakai **CSS grid 12 kolom** yang sama di semua halaman (`grid-template-columns: repeat(12, minmax(0,1fr))`), bukan flex dengan lebar acak.
Navigasi: desktop bar atas 64px; mobile bar bawah 64px + safe area, 4 item (Hari ini, Pemulihan, Riwayat, Pengaturan).

### 5.2 Pembagian kolom yang boleh dipakai (desktop)
Hanya: **12** · **8 + 4** · **7 + 5** · **6 + 6** · **5 + 7** · **4 + 8** · **4 + 4 + 4** · **3 + 9** (rail admin/pengaturan).
Kolom sempit 8 di tengah (kolom 3–10) untuk teks panjang (`/privacy`). Pembagian lain = gagal review.

### 5.3 Aturan kerapian (A1–A12)
| # | Aturan |
|---|---|
| A1 | Setiap blok mulai dan berakhir tepat di garis kolom. Tidak ada `max-width` acak di dalam grid (kecuali `64ch` untuk paragraf). |
| A2 | Maks **3 tepi kiri** berbeda per lipatan pertama. Judul, lead, dan tombol di satu bagian berbagi satu tepi kiri. |
| A3 | Elemen bersebelahan sejajar di **garis dasar** atau **tepi atas**, dipilih sekali per baris dan konsisten. |
| A4 | Tinggi elemen sejajar dalam satu baris sama (tombol 48, input 48, chip 40). |
| A5 | Jarak hanya dari skala 4.6. Nilai seperti 10px, 14px, 20px, 30px dilarang untuk jarak tata letak. |
| A6 | **Pola kepala halaman sama di semua halaman kerja:** judul + lead di kolom 1–8, aksi sekunder/status di kolom 9–12 rata kanan, garis dasar sejajar. |
| A7 | Batas elemen per area: maks **1 tombol utama**, maks 2 tombol sekunder, maks 5 blok teks, maks 1 panggung. |
| A8 | Tidak ada setengah layar kosong di lipatan pertama (K2 FRONTEND). Ruang kosong disengaja dan seimbang, bukan sisa. |
| A9 | Komponen yang sama tampil di posisi yang sama di setiap halaman (status sistem selalu di footer, aksi utama selalu kanan bawah sheet). |
| A10 | Daftar dan tabel: angka rata kanan, teks rata kiri, ikon dalam kolom 20px tetap sehingga teks di sebelahnya sejajar. |
| A11 | Di mobile semua blok satu kolom lebar penuh; tidak ada dua tombol sejajar yang masing-masing lebih sempit dari 140px. |
| A12 | Diuji di 360, 375, 768, 1024, 1280, 1440. Tidak ada scroll horizontal kecuali tabel admin (scroll di dalam wadahnya sendiri). |

### 5.4 Tata letak bersama
- Urutan halaman kerja: **kepala halaman** (A6) → **panggung** (bintang) → **area kerja** 7+5 atau 8+4 → footer status.
- Panggung di halaman kerja selalu **12 kolom** penuh, dengan grid 12 kolom di dalamnya juga, sehingga konten panggung sejajar dengan konten di luar panggung.
- Kolom kanan sticky (`top: 88px`) hanya untuk ringkasan yang membantu saat menggulir (pengaturan, privasi).

---

## 6. Ikon

- **Lucide** (`lucide-react`), outline, **20px, stroke 1,75**, warna `ink` / `ink-2` (di panggung `on-stage` / `on-stage-2`).
- Di 16px (dalam chip/penanda) pakai `absoluteStrokeWidth` agar ketebalan sama secara optik.
- Tidak ada ikon terisi, emoji, atau sparkle (✨) untuk AI. Ikon selalu berlabel, kecuali tombol ikon standar dengan `aria-label`.
- Area sentuh minimal 44px. Lucide berlisensi ISC. Tokoh dan logo digambar sendiri (rulebook: aset buatan peserta).

Acuan: `coffee`, `moon`, `smartphone-off`, `battery`, `scan-face`, `audio-lines`, `user-round`, `eye`, `wind`,
`calendar-clock`, `plus`, `check`, `chevron-down`, `x`, `arrow-up`, `timer`, `camera-off`, `mic-off`, `download`,
`trash-2`, `bed`, `grip-vertical` (pegangan seret), `rotate-ccw` (kembalikan).

---

## 7. Instrumen baterai (anatomi)

Instrumen adalah **bintang produk**. Ia terdiri dari bagian berikut, dari atas ke bawah, semuanya di dalam panggung.

```
┌ PANGGUNG ───────────────────────────────────────────────────────────────┐
│ ① Label instrumen  "Energimu saat tidur 23.00"                ⑧ Tokoh   │
│ ② ANGKA PANGGUNG 4%   ③ "Kehabisan"                          Kesiapan   │
│                                                                          │
│        ④ ▼ Sekarang 14.20                                                │
│ ⑤ ╭──────────────────────────────────────────────────────────────╮▐ ⑥   │
│   │▓▓│▓▓│▓▓│▒▒│▒▒│▒▒│░░│░░│██│██│ ... │//│//│//│                 │▐    │
│   ╰──────────────────────────────────────────────────────────────╯      │
│ ⑦ ┊06   ╷   ╷   ┊09   ╷   ╷   ┊12 ...       (skala jam bertingkat)      │
│ ⑨ [kopi 13.00]        [HP off 22.00]   [tidur 23.00]  (bisa diseret)     │
│ ⑩ legenda · ⑪ kalimat ringkasan                                          │
└──────────────────────────────────────────────────────────────────────────┘
```
Sketsa hanya menunjukkan **urutan dan hubungan**, bukan tata letak piksel. Jangan menyalin bentuk ASCII ke UI.

| # | Bagian | Spesifikasi |
|---|---|---|
| ① | Label instrumen | 15px/500 `on-stage-2`, satu baris. |
| ② | Angka panggung | Tipografi bagian 3. Warna `on-stage` untuk Segar/Cukup; `accent` untuk Mulai lelah/Kehabisan. Bergulir saat berubah (M5), melonjak saat melewati batas zona (M6). |
| ③ | Kata zona | 19px/500 di samping angka, sejajar garis dasar angka. Teks, bukan pil. |
| ④ | Penunjuk "Sekarang" | Segitiga 8px + garis 2px `on-stage` menembus tepi atas bodi. Label 14px `on-stage-2`. Hanya untuk tanggal hari ini. |
| ⑤ | Bodi baterai | Tinggi **112px desktop / 80px mobile**. Garis 2px `on-stage-2`, radius 18px, padding 6px, isi `stage-well`. |
| ⑥ | Tutup | 10×40px di kanan, `on-stage-2`, radius 0 6 6 0. |
| — | Sel | 24 sel, `flex-1`, radius 6px, jarak 4px (mobile 2px). Warna ramp panggung penuh *edge-to-edge*. **Matriks bit LED hidup (GPU CSS)**: kisi 5px (`::after`) + gelombang gradasi cahaya berjalan naik via `translate3d` (`::before`, jeda berantai antar sel, kecepatan mengikuti zona) + pendar *backlit* `color-mix()` dari token panggung (bukan blok datar kaku seperti batu bata; mati otomatis saat `prefers-reduced-motion`). **Sel tidur**: `stage-tidur` + arsir 45° 1px tiap 6px `stage-line` (tetap tenang). **Sel terpilih**: outline 2px `focus-stage` offset 2px. |
| ⑦ | Skala jam | Tick mayor tiap 3 jam (8px, `on-stage-2`), minor tiap jam (4px, `stage-line`). Label tiap 3 jam desktop / 6 jam mobile, 14px tabular. Dimulai dari jam bangun. |
| ⑧ | Tokoh + angka sedang | Kolom 10–12 panggung. Tokoh bagian 8; di bawahnya "Kesiapan tidur" angka sedang + label. |
| ⑨ | Penanda | Pegangan pil tinggi 36px, `surface` dengan teks `ink`, ikon 16px + jam. Garis putus-putus naik menembus bodi. Bisa diseret (M7), snap 15 menit, `role="slider"`. Penanda yang bertabrakan pindah ke baris kedua. |
| ⑩ | Legenda | Kotak 12px radius 3px + label 14px `on-stage-2`, satu baris, jarak 16px. |
| ⑪ | Ringkasan | Satu kalimat 15px `on-stage-2` (wajib aksesibilitas). Tabel `sr-only` 24 baris. |

**Varian**
| Varian | Pakai | Beda |
|---|---|---|
| `stage-full` | `/hari-ini` | Semua bagian, interaktif penuh |
| `stage-hero` | Landing hero | ①②④⑤⑥⑦ + satu penanda kopi bisa diseret; data preset |
| `stage-annotated` | Landing bagian 2 | Bodi besar + garis anotasi rambut ke 4 bagian (sel, tidur, sekarang, penanda) |
| `stage-compare` | Landing bagian 4, mode Gimana kalau | Keadaan sebelum sebagai sel "hantu" (outline 1px `stage-line`, tanpa isi) di belakang, sesudah di depan |
| `mini` | Daftar riwayat, admin | Permukaan terang, ramp terang, tinggi 24px, garis 1,5px `ink`, sel radius 2px jarak 1px, tanpa interaksi |

---

## 8. Tokoh baterai

Tokoh adalah **identitas dan suasana hati** CircaDay: logo, favicon, ikon PWA, OG image, keadaan kosong, dan "wajah" setiap perubahan energi. Digambar sendiri sebagai SVG.

### 8.1 Bentuk & isi bit menyala
- Badan 92 × 128, `surface`, garis 2,5px `ink` (saat duduk di panggung gelap `onStage`, tutup atas & garis badan memakai `on-stage-2` agar kontras tegas), radius 16px. Tutup di atas, lebar 35%.
- **Isi energi 100% kumpulan bit menyala (`20×30` = 600 bit)** di dalam satu `<canvas>` DPR-tajam penuh *edge-to-edge* (tanpa celah pinggir, 0 beban 600 node DOM SVG; ikon mini `< 48px` tetap memakai blok SVG sederhana):
  - Digerakkan fisika air dangkal 1D (20 kolom, pantul dinding kaca, konservasi volume) + gradasi dither Bayer 4×4 di puncak ombak + gelombang gradasi diagonal yang mengalir naik + spark bit mikro + pendar *glow* terkendali di puncak ombak.
  - Reaktif terhadap kursor (aduk air tepat di kolom X kursor, tatapan mata ±5px & paralaks mulut 60fps, badan condong lembut).
- Wajah: garis dan titik `ink` saja di lapisan atas kanvas (selalu tajam). Tanpa pipi, tangan, kaki, alis, stiker 3D.
- **Saat dipencet/diklik**: tokoh tetap **diam di tempat** (tidak meloncat naik & tidak me-remount SVG; hanya tekan pegas mikro di tempat + percikan air lokal + morf mata/mulut `initial={false}` di posisinya).
- Di panggung, badan terang menjadi titik terang kedua setelah angka. Itu disengaja.

### 8.2 Ekspresi (8)
| Ekspresi | Kapan | Mata | Mulut |
|---|---|---|---|
| Segar | Zona Segar | Dua titik | Senyum lebar |
| Cukup | Zona Cukup | Dua titik | Senyum kecil |
| Lelah | Zona Mulai lelah | Garis datar | Garis datar pendek |
| Habis | Zona Kehabisan | Lengkung terpejam ke bawah + dua "z" kecil | Garis datar pendek |
| Lega | Energi tidur naik ≥ 5 poin (sesaat, 1,2s) | Lengkung ke atas (^ ^) | Senyum lebar |
| Kaget | Energi tidur turun ≥ 5 poin (sesaat, 0,9s) | Titik membesar 1,3× | "o" kecil |
| Berpikir | Saran AI sedang dimuat | Titik melirik kiri atas | Garis miring |
| Malu | Keadaan kosong, error, 404 | Dua garis terpejam | Senyum kecil |

Pergantian ekspresi memakai morf path 240ms `ease-in-out` (M12), bukan potong langsung.

### 8.3 Ukuran
| Tempat | Tinggi |
|---|---|
| Hero landing | 200px desktop, 120px mobile |
| Panggung `/hari-ini` | 144px desktop, 88px mobile |
| Akhir sesi pemulihan | 144px |
| Keadaan kosong, 404 | 112px |
| Logo / favicon | 20–32px (wajah hilang di ≤ 24px) |

Tidak ada ilustrasi lain selain tokoh dan lanskap.

### 8.4 Di mana tokoh boleh muncul (revisi 14 Des: hemat)
Tokoh terasa spesial karena jarang. **Maks satu tokoh besar per halaman**; tidak boleh ada dua tokoh di satu layar
(kecuali baris 8 ekspresi di momen "Kenalan"). Logo di header statis, bukan tokoh hidup.

| Boleh | Lokasi |
|---|---|
| Landing | Panggung hero, dan satu momen "Kenalan dengan tokohmu" (8 ekspresi yang bisa diketuk + slider energi). Penutup landing **tanpa** tokoh. |
| `/hari-ini` | Satu tokoh di panggung, bereaksi pada energi (8.2). |
| `/recovery` | Satu tokoh yang terisi selama sesi, Lega saat selesai. |
| Keadaan kosong, error, 404 | Tokoh Malu, 112px. |

**Tidak boleh**: `/history` (kecuali kosong), `/settings` (pakai baterai mini), `/auth`, `/privacy`, `/admin`, toast,
sheet, kartu tindakan, tombol, daftar. Ekspresi Malu dipakai untuk keadaan kosong/error, bukan kolom kata sandi.

---

## 9. Gerak hidup (kepribadian gerak)

Gerak di CircaDay punya **kepribadian**, bukan sekadar transisi. Empat sifat:
1. **Sigap** — setiap input dijawab dalam < 100ms (umpan balik pertama selalu instan).
2. **Berpegas** — perubahan energi dan benda yang dilepas memakai pegas dengan lonjakan kecil (overshoot ≤ 6%).
3. **Bernyawa** — tokoh berkedip, bernapas, melirik, dan bereaksi. Hanya tokoh yang boleh bergerak saat pengguna diam.
4. **Bercerita** — rangkaian gerak menunjukkan sebab → akibat, berurutan, tidak semuanya serentak.

### 9.1 Token gerak
```
--dur-instant: 80ms;   --dur-fast: 120ms;   --dur-select: 180ms;
--dur-base: 240ms;     --dur-move: 320ms;   --dur-story: 480ms;
--ease-out: cubic-bezier(0.22, 1, 0.36, 1);
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
```
Pegas Motion (`motion/react`, simpan sebagai konstanta di `src/lib/motion.ts`):
| Nama | Nilai | Untuk |
|---|---|---|
| `snap` | `{ type: "spring", stiffness: 520, damping: 36 }` | Tekan, toggle, popover, indikator tab |
| `bouncy` | `{ type: "spring", stiffness: 380, damping: 20 }` | Penanda dilepas, tokoh melompat, angka melewati batas zona |
| `soft` | `{ type: "spring", stiffness: 200, damping: 28 }` | Angka bergulir, panel masuk, isi tokoh naik/turun |

### 9.2 Katalog momen (wajib diterapkan di tempat yang disebut)
| # | Momen | Pemicu | Gerak | Durasi | Reduced motion |
|---|---|---|---|---|---|
| M1 | Tekan | `:active` tombol, toggle, chip, token | `scale(.97)` | `snap` | tetap |
| M2 | Angkat | Hover permukaan yang bisa diklik (preset, baris arsip, token nilai) | Latar berganti + isi `translateY(-1px)` | 120ms | latar saja |
| M3 | **Sel mengisi daya** | Sel membaik setelah input | Mulai dari jam yang berubah, sel berganti warna berurutan ke kanan (jeda 16ms/sel), kilau `sheen` menyapu sekali | ≤ 450ms total | warna langsung |
| M4 | Sel meredup | Sel memburuk | Transisi warna saja, tanpa sapuan (kabar buruk tidak dirayakan) | 180ms | langsung |
| M5 | Angka bergulir | Angka panggung / sedang berubah | Tiap digit kolom sendiri, arah gulir sesuai naik/turun | `soft` ±400ms | langsung |
| M6 | Angka melonjak | Angka melewati batas zona | Setelah M5: `scale 1 → 1.04 → 1` + warna berganti | `bouncy` | warna saja |
| M7 | **Penanda diseret** | Pointer turun di pegangan | Pegangan `scale(1.06)` + bayangan L4 + garis jadi penuh; mengikuti pointer **tanpa jeda**; setiap snap 15 menit tick skala terdekat menyala 120ms; dilepas → mendarat dengan `bouncy` | — | tanpa skala/pegas |
| M8 | Kopi jatuh | Kopi ditambah | Titik kopi menempuh **lengkung** dari tombol ke sel jamnya, `scale 1.3` di puncak, lalu M3/M4 dari sel itu | 480ms | tanpa lengkung |
| M9 | Bonus terbang | Sesi pemulihan selesai | "+8%" melengkung ke tokoh, lalu tokoh Lega (M12) | 480ms | fade |
| M10 | Tokoh berkedip | Acak tiap 4–7 detik | Mata menutup–membuka; 15% kemungkinan kedip ganda | 140ms | **mati** |
| M11 | Tokoh bernapas | Terus-menerus, hanya hero landing & panggung `/hari-ini` | Badan `scaleY 1 → 1.015`, origin bawah | 4s per siklus | **mati** |
| M12 | Tokoh bereaksi | Energi tidur naik/turun ≥ 5 poin, goyangan kursor, atau ketukan | Diam di tempat (tanpa remount SVG & tanpa loncat keluar sumbu): tekan pegas mikro `scale 1 → 1.03 → 1` + ekspresi Lega 1,2s (atau getar horizontal 2px + Kaget 0,9s) + percikan bit air lokal. Lalu morf diam di tempat (`initial={false}`) ke ekspresi zona baru. | 220–1200ms | ekspresi langsung |
| M13 | Mata & badan mengikuti | Pointer halus bergerak | Mata (±5px) & mulut paralaks (0,52×) + badan condong lembut via pegas 60fps di rAF (0 re-render React), terkopel dengan slosh air 20 kolom | 60fps | mati |
| M14 | Masuk halaman | Muat pertama halaman (bukan saat scroll) | Kepala → panggung → area kerja, `translateY(8px)` + opacity, jeda 60ms antar kelompok | ≤ 400ms | fade 120ms |
| M15 | Tukar isi | Headline biasa ↔ Gimana kalau, saran baru | Crossfade dengan `blur(2px)` di tengah, `AnimatePresence mode="popLayout"` | 240ms | fade |
| M16 | Centang | Tugas dicentang | Path centang tergambar 180ms, garis coret judul tergambar kiri → kanan 200ms | 380ms | langsung |
| M17 | Salah isi | Validasi gagal setelah mencoba kirim | Input geser `±4px` dua kali | 240ms | tanpa geser, pesan saja |
| M18 | Mode Gimana kalau | Toggle aktif | Sel "hantu" muncul di belakang (fade 240ms), pegangan penanda menampilkan `grip-vertical` dari `scale(.8)` | 240ms | fade |
| M19 | Zoom arsip | Klik baris riwayat | Mini baterai membesar menjadi panggung detail (`layoutId`) | 320ms `ease-in-out` | fade |
| M20 | Sapuan peta | Muat pertama `/history` | Kolom peta energi muncul kiri → kanan, jeda 12ms/kolom | ≤ 400ms | langsung |

### 9.3 Rangkaian pembuka (momen khas) per halaman
| Halaman | Rangkaian | Total |
|---|---|---|
| `/` | Sel terisi kiri → kanan (M3) → kopi jatuh di 13.00 (M8) → angka bergulir ke 4% (M5) → tokoh Kaget lalu Habis (M12) → pegangan kopi bergoyang sekali sebagai ajakan seret | ≤ 1,6s; berhenti seketika jika pengguna menyentuh apa pun |
| `/hari-ini` | M14 + sel terisi (M3) + angka bergulir dari 0 (M5) | ≤ 0,8s; hanya kunjungan pertama per sesi |
| `/recovery` | Meter bonus terisi + tokoh melirik ke daftar sesi | ≤ 0,6s |
| `/history` | M20 | ≤ 0,4s |

### 9.4 Aturan gerak
- Maks **satu** gerak yang menarik perhatian pada satu waktu. Gerak lain menunggu atau ditiadakan.
- Semua gerak bisa disela: input baru membatalkan rangkaian yang berjalan dan langsung menampilkan keadaan akhir.
- Yang boleh berulang terus hanya M10, M11, aliran gelombang gradasi bit baterai/tokoh (GPU `translate3d` / kanvas 60fps), lingkaran napas saat sesi pemulihan, dan **animasi peraga di landing** (scan wajah titik LED yang terus memindai, bar bising yang terus bergerak, aliran "angka saja"; revisi 14 Des: **tidak boleh berhenti** setelah sekali putar). Semuanya berhenti saat keluar viewport (IntersectionObserver), saat tab tersembunyi (`visibilitychange`), dan saat `prefers-reduced-motion`.
- **Tanpa elemen muncul mendadak saat klik tombol**: semua elemen kondisional yang muncul/hilang akibat aksi pengguna (tombol `Kembalikan`, pil `Tidur siang`, tooltip sel/penanda, label delta, ganti judul) wajib memakai `AnimatePresence` + transisi tinggi/posisi halus.
- **Kartu berdampingan wajib sejajar & impas**: grid multi-kolom seperti `6+6` memakai `items-stretch` dan `flex-1` agar ujung atas dan bawah rata sejajar.
- Tidak ada gerak yang dipicu scroll, parallax, marquee, atau animasi dekoratif di latar.
- Animasi hanya `transform`, `opacity`, `clip-path`, `background-color`, `stroke-dashoffset`. Tidak menganimasikan `width/height/top/left`.
- `will-change` hanya selama elemen bergerak, dilepas setelahnya.
- Setiap momen M1–M20 yang dipakai di suatu halaman wajib **direkam** (video/GIF pendek) di gerbang G2 FRONTEND.

### 9.5 Tidak ada yang kaku (revisi 14 Des, aturan keras)
Setiap perubahan keadaan yang terlihat **wajib bergerak**, tidak boleh berganti seketika. Uji: rekam layar, putar
lambat 0,25×. Kalau ada satu frame yang "lompat", itu gagal.
- **Pilihan/indikator** (kontrol bersegmen, tab, pemilih ekspresi tokoh, radio, nav aktif): indikator **meluncur**
  ke pilihan baru (`layoutId` + pegas `snap`), bukan pindah warna seketika. Label lama → baru memudar silang.
- **Ganti ekspresi tokoh**: mata/mulut morf (M12), isi air naik/turun dengan fisika air, warna bit bertransisi;
  ketiganya bersamaan. Slider energi menggerakkan air secara kontinu saat digeser.
- **Angka**: selalu RollingNumber. **Warna/ukuran**: transisi token 180–240ms. **Tinggi konten**: animasi tinggi
  halus (`AnimatePresence` + `layout`), tanpa lompatan.
- **Hover/tekan**: setiap elemen interaktif punya transisi 120–180ms, termasuk kartu dan baris.
- Pengecualian satu-satunya: saat pengguna sedang menyeret/menggeser (mengikuti pointer tanpa jeda, < 16ms),
  dan `prefers-reduced-motion` (fade 120ms).

### 9.6 Transisi antar halaman (aturan keras)
Pindah halaman tidak boleh "potong". Pakai `<ViewTransition>` dari `react` (bawaan Next 16 / React 19.3; panduan di
`node_modules/next/dist/docs/app/guides/view-transitions.md`), tanpa library tambahan.
- Elemen bersama berpindah utuh: tokoh hero landing ↔ panggung `/hari-ini` (`name="tokoh"`), panggung hero →
  panggung `/hari-ini` (`name="panggung"`), indikator tab aktif (`name="nav-aktif"`).
- Arah: Hari ini → Pemulihan → Riwayat → Pengaturan; ke kanan geser dari kanan, ke kiri dari kiri
  (`addTransitionType`). Lainnya crossfade + naik 8px. Header & nav diam. Skeleton berubah mulus ke isi.
- 280–360ms, easing token 9.1. Reduced motion: crossfade 120ms. Tidak boleh bentrok dengan transisi tema
  (`applyThemeToDocument`); nama view-transition tidak boleh dobel di satu halaman.

---

## 10. Interaksi & keadaan elemen

Setiap elemen interaktif punya **keadaan yang dirancang**: diam, hover, tekan, fokus, memuat/nonaktif, terpilih.
Keadaan yang tidak dirancang = gagal review.

| Elemen | Hover (pointer halus) | Tekan | Fokus (keyboard) | Memuat / nonaktif | Terpilih |
|---|---|---|---|---|---|
| Tombol utama | Latar sedikit lebih terang | M1 | Cincin 2px offset 2px | Label tetap + tiga titik statis; lebar tidak berubah | — |
| Tombol sekunder | Garis `ink-2` | M1 | Cincin | Sama | — |
| Tombol teks | Garis bawah muncul, chevron geser 2px (anaknya, bukan tombolnya) | M1 | Cincin | — | — |
| **Token nilai** (Kalimat hari ini) | Latar `band`, garis bawah putus-putus jadi penuh | M1 | Cincin | — | Latar `ink`, teks `on-ink`, popover terbuka |
| Sel baterai | Outline 1px `on-stage-2` + tooltip | — (sel tidak menyusut) | Outline 2px `focus-stage` | — | Outline 2px + tooltip tetap |
| Penanda | Pegangan `scale(1.03)`, kursor `grab` | M7 | Cincin `focus-stage`; `←/→` 15 menit, `Shift+←/→` 60 menit | — | Selama diseret: `grabbing` |
| Baris daftar | Latar `bg` instan | — | Cincin di dalam baris | — | Latar `band` |
| Kartu preset / skenario | M2 + garis `ink-2` | M1 | Cincin | — | Garis 2px `ink` + centang |
| Input | Garis `ink-2` | — | Garis `ink` + cincin | Latar `bg` | — |
| Toggle / tab / segmen | Latar `band` | M1 | Cincin | — | Indikator meluncur (`layoutId`, `snap`) |
| Slider | Thumb `scale(1.1)` | Thumb `scale(1.15)` | Cincin di thumb | — | Nilai tampil di atas thumb |

Prinsip:
- **Manipulasi langsung lebih dulu**: seret penanda, ketuk kata, ketuk sel. Form hanya untuk mengetik teks (judul tugas, nama, kata sandi).
- Umpan balik pertama < 100ms; hitung mesin lokal < 16ms saat menyeret (tanpa debounce untuk hitung lokal).
- Tidak ada tombol utama nonaktif saat diam (K7). Validasi muncul setelah pengguna mencoba.
- Aksi yang mengubah data bisa dibatalkan: toast "Kopi 13.00 dihapus · Urungkan" selama 5 detik.
- Kursor `pointer` hanya untuk yang bisa diklik, `grab/grabbing` untuk penanda.
- Hover hanya di `@media (hover: hover) and (pointer: fine)`.

---

## 11. Komponen visual

Komponen shadcn/Radix boleh dipakai untuk perilaku dan aksesibilitas; **tampilannya wajib dari token dokumen ini**.

| Komponen | Tampilan |
|---|---|
| **Panggung** | `stage`, radius 4px + sudut terpotong kanan atas (4.7), padding 32/20, `stage-edge`, grid 12 kolom di dalam. Kutub baterai dan blok offset mengikuti batas di 4.7. **Tanpa motif vektor.** Tanpa bayangan. |
| **Pemisah antar bagian** | Bagian 4.8: pergantian latar lebar penuh, ruang, atau garis rambut polos. `SectionDivider` bervektor tidak dipakai. |
| **Instrumen baterai** | Bagian 7. |
| **Tombol utama** | Pil 48px, latar `ink`, teks `on-ink` 15/500, padding samping 24px. Di panggung: latar `on-stage`, teks `stage`. Maks satu per area. |
| **Tombol sekunder** | Pil 48px, `surface`, garis 1px `border`, teks `ink`. Di panggung: transparan, garis `stage-line`, teks `on-stage`. |
| **Tombol teks** | Tanpa latar, 15/500, chevron opsional. Untuk "Lihat detail", "Ubah semua". |
| **Token nilai** | Teks yang bisa diketuk di dalam kalimat: 500, garis bawah putus-putus 1,5px offset 4px, padding 2px 6px, radius 4px. Membuka popover berisi **satu** kontrol. |
| **Toggle "Gimana kalau"** | Pil 48px; mati: garis; aktif: latar `ink` (di panggung `on-stage`). "Kembalikan" memakai ikon `rotate-ccw`. |
| **Kontrol bersegmen** | Wadah `band` radius pil, indikator `surface` meluncur (`layoutId`, `snap`). |
| **Baris daftar** | Min 56px, garis 1px `border` di antaranya, kolom ikon tetap 20px. Tanpa kartu. |
| **Checkbox** | 22px radius 3px garis 1,5px `ink`; tercentang M16. |
| **Input & Select** | 48px, radius 4px, label di atas (bukan placeholder), pesan error di bawah `accent-text` + M17. Semua `<select>` wajib `appearance-none pl-3.5 pr-10` + ikon `ChevronDown` Lucide 16px di `right-3.5` (simetris, tidak mepet ujung kanan). |
| **Slider** | Track 4px `border`, isi `ink`, thumb 24px putih garis 2px `ink`, nilai di kanan atas tabular. |
| **Tooltip / popover** | L4, radius 4px, panah 8px, muncul dari `scale(.96)` + opacity, origin = pemicu. Tooltip berikutnya tanpa jeda. |
| **Sheet / modal** | L4, radius 6px, latar belakang `rgba(31,46,41,.45)`. Sheet mobile bisa ditarik turun untuk menutup. |
| **Toast** | Latar `ink`, teks `on-ink`, radius 4px, maks satu aksi teks ("Urungkan"). |
| **Label sumber AI** | 14px `ink-2` "Dari AI" / "Saran lokal" di samping judul panel. Bukan pil berwarna. |
| **Status sistem (FR-41)** | 14px `ink-2` di footer, tanpa titik berkedip. |
| **Panel** | `surface`, garis 1px `border`, radius 4px, padding 24/16, tanpa bayangan, judul di dalam kiri atas. **Tanpa motif vektor.** Maks satu Panel utama per halaman boleh bersudut terpotong (4.7). |
| **Legenda** | Kotak 12px radius 3px + label 14px, satu baris, jarak 16px, di permukaan yang sama dengan baterainya. |
| **Skeleton** | Bentuk sama dengan isi akhir, `band` polos, **tanpa shimmer**. Saran AI memuat → tokoh ekspresi Berpikir + "Menyusun saran…". |

---

## 12. Maksimal tiap halaman

Daftar **wajib ada** agar setiap halaman terasa selesai dan kaya, bukan sekadar berfungsi. Komposisi detail tetap di FRONTEND 8.x dan K1–K10.

| Halaman | Bintang | Interaksi wajib | Momen khas | Detail yang wajib ada |
|---|---|---|---|---|
| **`/` Landing** | Instrumen `stage-hero` di kolom 6–12 | Seret kopi di hero; hover sel = tooltip; toggle sebelum/sesudah di bagian 4 | Rangkaian pembuka 9.3 | Bagian 2 `stage-annotated` dengan garis anotasi rambut; bagian 3 neraca energi batang divergen dari garis nol; bagian berselang `bg`/`band` lebar penuh (4.8); penutup lanskap **tanpa tokoh** (8.4) |
| **`/hari-ini`** | `stage-full` 12 kolom | Seret penanda kopi/HP off/tidur; ketuk token Kalimat hari ini; tambah kopi 1 ketukan; centang tugas; Gimana kalau | M3 + M5 + M12 di setiap perubahan | Sel hantu di Gimana kalau; tick skala menyala saat snap; tugas tampil sebagai garis kecil di bawah skala jam |
| **`/recovery`** | Panggung 7 kolom: timer + lingkaran napas (5+7) | Pilih sesi, mulai/jeda, panduan gerak | M9 bonus terbang ke tokoh | Meter bonus berupa deretan sel kecil yang terisi; lingkaran napas mengikuti ritme dengan label fase "Tarik", "Tahan", "Buang" |
| **Scan / bising** (dialog) | Dialog bergaya panggung (pengecualian 2.4) | Mulai, ulang, batal | Meter hidup mengikuti sinyal | Bingkai kamera dengan penanda sudut; `camera-off` + "Kamera mati" saat selesai |
| **`/history`** | Panggung peta energi 7×24 | Hover sel peta; klik baris arsip | M20 + M19 | Arsip dengan mini baterai; ringkasan "Hari terbaikmu: Selasa" |
| **`/settings`** | Pratinjau panggung kecil sticky (8+4: form kiri, pratinjau kanan) | Ubah jam bangun/tidur → pratinjau langsung berubah | M3 di pratinjau | Kalimat profil "Kamu biasa bangun 06.00 dan tidur 23.00"; daftar lompat sticky |
| **`/privacy`** | Diagram "perangkat ↔ server" (bukan panggung) | Daftar isi sticky | Garis diagram tergambar sekali saat muat (`stroke-dashoffset`) | Kolom 8 di tengah, panjang baris 64ch |
| **`/auth`** | Panel kiri lanskap, tanpa tokoh (6+6) | Masuk, daftar, masuk sebagai juri 1 klik | Lanskap tergambar sekali saat muat | Tombol "Tampilkan kata sandi" dengan ikon `eye`; pesan error di bawah kolom |
| **`/admin`** | Rail 3 kolom + isi 9 kolom, tanpa panggung | Tab, filter log, simpan konstanta | Indikator tab meluncur | Baris ringkasan "3 log FALLBACK_LOCAL hari ini"; angka rata kanan tabular |
| **404 / error** | Lanskap + tokoh 112px | Kembali ke hari ini | Tokoh melirik kiri–kanan sekali | Kalimat ramah tanpa tanda seru |

---

## 13. Polesan tingkat desainer

Detail yang membedakan karya profesional dari hasil template. Semua dicek di G3.

1. **Penjajaran optik**: ikon segitiga/play digeser 1–2px agar terlihat di tengah; angka panggung dan tokoh sejajar secara optik, bukan menurut kotak pembatasnya.
2. **Tanda baca menggantung**: kutipan di landing memakai `hanging-punctuation` atau indentasi negatif kecil.
3. **Satuan kecil**: `%`, `jam`, `mnt` lebih kecil dari angkanya (bagian 3).
4. **Angka tabular** di mana pun angka bisa berubah.
5. **Radius bersarang** benar (4.2); tidak ada wadah dengan radius > 6px.
6. **Garis rambut 1px** tajam: di piksel utuh, tanpa `0.5px` atau transform yang membuat buram.
7. **Tinggi sejajar** dalam satu baris (A4).
8. **Tidak ada satu kata sendirian** di baris terakhir judul (`text-wrap: balance`).
9. **Fokus terlihat rapi**: cincin konsisten, tidak terpotong `overflow: hidden`.
10. **Keadaan kosong** punya tokoh dan satu ajakan.
11. **Pemilihan teks** memakai warna `band` (`::selection`), bukan biru bawaan.
12. **Scrollbar** tipis di wadah scroll dalam (admin), warna `border`.
13. **Favicon, ikon PWA, OG image, `theme-color`** dari tokoh dan token (theme-color dibaca dari token, bukan hex di komponen).
14. **Tanpa lompatan tata letak** (CLS 0): ruang untuk angka, gambar, dan saran AI dipesan sebelum data datang.
15. **Kursor tepat** (bagian 10).
16. **Konsistensi ikon**: satu ukuran per konteks, stroke sama secara optik.
17. **Bahasa mikro rapi**: label tombol menyebut hasil, tidak ada "Submit/OK".
18. **SVG tajam** di layar retina; tokoh memakai `shape-rendering: geometricPrecision`.
19. **Tema malam tanpa kedip putih**: warna latar diset di `<html>` sebelum hidrasi.
20. **Tes picingkan mata**: lihat screenshot dengan mata dipicingkan. Yang terlihat pertama harus panggung, lalu satu tombol utama. Jika ada hal lain yang menonjol, kurangi.

---

## 14. Bahasa & teks

### Suara
Santai dan sopan seperti teman yang paham kesehatan, tanpa menggurui. Pakai **"kamu"**. "Yuk"/"coba" maks satu per layar. Kalimat pendek dan lengkap.

### Larangan
- Tanda seru, sapaan ("Halo", "Selamat datang"), kata hiperbolis ("luar biasa", "revolusioner", "optimal", "maksimalkan").
- Kata hiasan ("nyata", "sesungguhnya", "seamless"). Kalimat dramatis dua kata ("Tidur. Lebih baik.").
- Statistik/testimoni karangan. Data Mode Demo selalu berlabel "Data contoh".
- Klaim medis. Selalu ada "Bukan alat medis".

### Kamus istilah (PRD → UI)
| PRD / kode | Di UI |
|---|---|
| What-If | Gimana kalau |
| Jam lepas layar | HP off |
| Skor Kesiapan Tidur | Kesiapan tidur |
| Indeks Kelelahan | Tingkat lelah |
| Drain / pengurasan | Yang menguras energimu |
| Boost kafein | Dorongan kafein |
| Protokol pemulihan | Isi ulang energi |
| Batas kopi (t_cut) | Batas kopi |
| Check-in rutinitas | Kalimat hari ini |
| Auto-Scheduler | Atur jadwal otomatis |
| Fallback | Saran lokal |
| Mode Tamu | Tanpa akun |

### Pola teks
- **Tombol:** kata kerja di depan, 1–3 kata, menyebut hasil ("Atur jadwal otomatis", "Mulai sesi").
- **Error:** apa yang terjadi + apa yang bisa dilakukan, plus tombol "Coba lagi".
- **Kosong:** ajakan + satu tombol.
- **Angka selalu dijelaskan kata-kata** di dekatnya ("18%" + "naik 14 poin dari 4%").

---

## 15. Tema malam (FR-35, P2)

Aktif otomatis setelah jam HP off atau dipilih manual. Gelap hangat, rendah cahaya biru. Pergantian tema memakai **GPU Radial Clip-Path View Transition** (`document.startViewTransition()` + `clip-path: circle(...)` 520ms `cubic-bezier(0.22, 1, 0.36, 1)` dari tombol aktif + `flushSync` atomik di kompositor GPU — bebas lag, **dilarang** memakai `html * { transition }` massal; instan saat `prefers-reduced-motion`).

| Token | Hex | Catatan |
|---|---|---|
| `bg` | `#141A1C` | — |
| `surface` | `#1B2326` | — |
| `border` | `#2A3438` | — |
| `band` | `#182023` | ink 13,9:1 · ink-2 6,8:1 |
| `ink` | `#E6EDEA` | 14,8:1 |
| `ink-2` | `#9AA9A4` | 7,2:1 |
| `on-ink` | `#141A1C` | — |
| `accent` | `#DC3C44` | Merah pekat malam |
| `accent-text` | `#F27278` | 6,1:1 |
| ramp terang `cell-*` | `#4E9C7C` · `#3B6E5A` · `#2D4A40` · `#B82B33` · `#232E3A` | segar → tidur |
| `stage` | `#0D1311` | Hampir sama gelap dengan `bg` (1,1:1), jadi panggung malam **wajib** garis 1px `stage-line` |
| `stage-well` | `#090E0C` | — |
| `stage-line` | `#2C3A35` | — |
| `on-stage` / `on-stage-2` | `#EEF4F1` / `#A9BAB3` | 16,9:1 / 9,3:1 |
| ramp panggung | sama dengan siang | Kehabisan memakai `accent` malam |

Tokoh malam: badan `surface` malam, garis `ink` malam. Gerak tetap sama.

---

## 16. Checklist review desain

Sebelum halaman dianggap selesai (bukti di tabel G3 FRONTEND):
- [ ] Hanya token dokumen ini; tidak ada hex di komponen.
- [ ] Lolos 20 indikator slop (FRONTEND 3) dan audit skill desain.
- [ ] Satu bintang per lipatan; tes picingkan mata lolos (13.20).
- [ ] Grid 12 kolom; pembagian kolom hanya dari 5.2; A1–A12 lolos.
- [ ] Lapisan benar: maks 1 panggung per lipatan, tidak ada panel di dalam panel, bayangan hanya L4.
- [ ] Bentuk tegas: radius wadah ≤ 6px; tanpa motif vektor di kartu dan tanpa `SectionDivider`; vektor kreatif hanya sesuai peta 4.9, berjangkar, tidak melayang di pojok; maks 3 tanda khas 4.7; pemisah sesuai 4.8.
- [ ] Tokoh hanya di lokasi 8.4; maks satu tokoh besar per halaman.
- [ ] Tidak ada yang kaku (9.5): rekaman 0,25× tanpa frame lompat; transisi antar halaman sesuai 9.6; tanpa nomor indeks bagian.
- [ ] Instrumen baterai memakai anatomi bagian 7 lengkap (kilau, arsir tidur, penunjuk sekarang, skala bertingkat).
- [ ] Ramp zona sesuai permukaan; legenda di permukaan yang sama; zona tidak bergantung warna.
- [ ] Momen gerak halaman ini sesuai 9.2 dan **direkam** (video/GIF); rangkaian pembuka ≤ batas 9.3 dan bisa disela.
- [ ] `prefers-reduced-motion` diuji; tab tersembunyi menghentikan gerak berulang.
- [ ] Setiap elemen interaktif punya keadaan lengkap (bagian 10).
- [ ] Daftar "maksimal tiap halaman" (bagian 12) untuk halaman ini lengkap.
- [ ] 20 polesan bagian 13 dicek.
- [ ] Tidak ada teks < 14px; angka tabular; bahasa sesuai bagian 14.
- [ ] Rapi di 360, 375, 768, 1024, 1280, 1440; tema malam tidak rusak.
- [ ] Keadaan kosong, memuat, error, dan saran lokal sudah dirancang.
