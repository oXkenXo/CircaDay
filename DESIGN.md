# DESIGN.md — Sistem Visual CircaDay

Sumber tunggal untuk tampilan CircaDay: warna, tipografi, bentuk, tokoh baterai, komponen, dan bahasa.
Aturan perilaku, animasi, dan desain per halaman ada di [FRONTEND.md](FRONTEND.md).

> **Status:** dikunci 14 Des 2026 setelah 3 putaran eksplorasi Stitch. Arah visual = hasil Stitch terakhir
> ("Gimana kalau aktif") dengan koreksi di dokumen ini.
> **Urutan otoritas:** README (PRD) > DESIGN.md / FRONTEND.md > skill desain > hasil Stitch > selera AI.
> Hasil Stitch hanya **acuan visual**. Rulebook melarang template, jadi kodenya tidak boleh ditempel.

---

## Daftar isi
1. [Konsep](#1-konsep)
2. [Warna](#2-warna)
3. [Tipografi](#3-tipografi)
4. [Bentuk, garis, bayangan, jarak](#4-bentuk-garis-bayangan-jarak)
5. [Grid & breakpoint](#5-grid--breakpoint)
6. [Ikon](#6-ikon)
7. [Tokoh baterai](#7-tokoh-baterai)
8. [Komponen visual](#8-komponen-visual)
9. [Bahasa & teks](#9-bahasa--teks)
10. [Tema malam (FR-35)](#10-tema-malam-fr-35)
11. [Checklist review desain](#11-checklist-review-desain)

---

## 1. Konsep

**Satu ide:** seluruh hari pengguna digambar sebagai **satu baterai mendatar berisi 24 sel**, satu sel per jam,
dari bangun sampai bangun lagi. Warna sel = energi pada jam itu. Semua elemen lain di layar melayani baterai ini.

**Nuansa:** ramah dan sedikit playful, mudah dipahami semua umur, tapi tidak kekanak-kanakan dan tidak kaku seperti
dashboard kantor. Tenang secara visual; ceria lewat bahasa, tokoh baterai, dan interaksi — bukan lewat dekorasi.

**Tiga prinsip:**
1. **Warna = perhatian.** Warna hanya muncul di sel baterai, legenda, tokoh, dan angka yang mendesak. Sisanya tinta di atas latar terang.
2. **Kalimat dulu, angka kemudian.** Tampilan pertama berisi satu kalimat yang langsung dipahami. Detail angka ada di balik "Lihat detail".
3. **Sebab-akibat terlihat.** Setiap perubahan input langsung terlihat di baterai yang sama, bukan di grafik terpisah.

---

## 2. Warna

### 2.1 Token tema siang (bawaan)
| Token | Hex | Dipakai untuk | Kontras |
|---|---|---|---|
| `bg` | `#F3F7F5` | Latar halaman | — |
| `surface` | `#FFFFFF` | Isi baterai, tooltip, sheet, modal, tombol sekunder | — |
| `border` | `#DDE5E1` | Garis pemisah 1px, garis input | — |
| `ink` | `#1F2E29` | Teks utama, ikon, garis baterai, tombol utama | 13,1:1 di `bg` · 14,2:1 di putih |
| `ink-2` | `#546962` | Teks sekunder, label, metadata | 5,4:1 di `bg` · 5,9:1 di putih |
| `on-ink` | `#FFFFFF` | Teks di atas tombol `ink` | 14,7:1 |
| `cell-segar` | `#3E9A74` | Sel energi 70–100 (Puncak) | — |
| `cell-cukup` | `#7CC0A0` | Sel energi 40–69 (Stabil) | — |
| `cell-lelah` | `#C4E3D3` | Sel energi 25–39 (Rendah) | — |
| `cell-habis` | `#F6C9BC` | Sel energi < 25 (Kritis) | — |
| `cell-tidur` | `#E3EAF3` | Sel fase tidur | — |
| `accent` | `#EE7F62` | Tanda kecil yang mendesak: titik penanda jam tidur, isi tokoh saat Kritis, garis sel terpilih saat Kritis | — |
| `accent-text` | `#B34A30` | Teks/angka mendesak (mis. "4%") | 4,9:1 di `bg` |
| `focus` | `#1F2E29` | Cincin fokus 2px + offset 2px | — |
| `band` | `#E7F0EC` | Pita hero di belakang judul + baterai (bagian 4.1) | ink 12,2:1 · ink-2 5,1:1 · accent-text 4,6:1 |

Catatan:
- `accent-text` sengaja `#B34A30`, bukan `#C4553A` dari Stitch, karena `#C4553A` hanya 4,1:1 (gagal AA untuk teks biasa).
- Sel pucat (`cell-lelah`, `cell-habis`, `cell-tidur`) kontrasnya rendah terhadap putih. Karena itu **zona tidak boleh
  disampaikan lewat warna saja**: selalu ada legenda berlabel, tooltip, dan ringkasan teks di bawah baterai.
- Tidak ada warna lain. Ungu, biru-ungu, gradasi, dan warna "brand" tambahan dilarang.

### 2.2 Pemetaan zona
| Zona (PRD/kode) | Label di UI | Rentang | Token |
|---|---|---|---|
| Puncak | **Segar** | 70–100 | `cell-segar` |
| Stabil | **Cukup** | 40–69 | `cell-cukup` |
| Rendah | **Mulai lelah** | 25–39 | `cell-lelah` |
| Kritis | **Kehabisan** | < 25 | `cell-habis` |
| (fase tidur) | **Tidur** | — | `cell-tidur` |

Kode dan API tetap memakai istilah PRD (`Puncak`, `Stabil`, `Rendah`, `Kritis`). Label ramah hanya untuk UI.

---

## 3. Tipografi

Font dimuat lewat `next/font/google` (di-host sendiri saat build, sesuai CSP `font-src 'self'`).

| Peran | Font | Desktop | Mobile | Bobot | Line-height | Letter-spacing |
|---|---|---|---|---|---|---|
| Judul landing (hanya `/`) | Gabarito | 72px | 40px | 700 | 1.05 | -0.025em |
| Angka besar | Gabarito | 48px | 32px | 700 | 1.08 | -0.02em |
| Judul halaman | Gabarito | 40px | 28px | 700 | 1.1 | -0.02em |
| Judul bagian | Gabarito | 22px | 20px | 700 | 1.27 | -0.01em |
| Wordmark | Gabarito | 22px | 20px | 700 | 1 | -0.01em |
| Teks utama | Lexend | 17px | 16px | 400 | 1.6 | 0 |
| Teks pendukung | Lexend | 15px | 15px | 400 | 1.6 | 0 |
| Tombol & label | Lexend | 15px | 15px | 500 | 1.33 | 0 |
| Label terkecil | Lexend | 14px | 14px | 400 | 1.43 | 0 |

Aturan:
- **Tidak ada teks di bawah 14px.** Teks utama tidak pernah tebal (selalu 400).
- **Sentence case** di semua tempat. Tidak ada huruf kapital semua, tidak ada italic.
- Semua angka `tabular-nums`. Angka di kolom rata kanan.
- Format Indonesia: desimal pakai koma (`4,3%`), jam pakai titik (`16.00`), rentang pakai "–" (`40–69`).
- Judul: line-height rapat. Jarak di atas judul bagian lebih besar daripada di bawahnya.
- Teks panjang selalu rata kiri.
- Ukuran judul & angka besar mengalir dengan `clamp()` di antara nilai mobile dan desktop tabel di atas (FRONTEND.md 5.2).
- Tanda kutip melengkung (“ ” ’), akronim small caps, tautan bergaris bawah dengan offset 0.2em (FRONTEND.md 5.2).

---

## 4. Bentuk, garis, bayangan, jarak

### Radius
| Elemen | Radius |
|---|---|
| Baterai utama, sheet, modal, bagian berlatar | 16px |
| Tokoh baterai | 14px |
| Tooltip, input, dropdown | 10px |
| Sel baterai, checkbox | 6px |
| Kotak legenda | 3px |
| Tombol (semua jenis) | penuh (pil) |

### Garis
- Pemisah dan input: 1px `border`.
- Garis luar baterai utama dan tokoh: 2,5px `ink`. Mini baterai (ikon, riwayat): 1,5px.
- Penanda jam di baterai (batas kopi, HP off): 1,5px putus-putus `ink` (6 on, 4 off).
- Sel yang membaik di mode "Gimana kalau": 2px putus-putus `ink`.
- **Tidak ada border kiri berwarna** di kotak mana pun.

### Bayangan
Tidak ada bayangan, **kecuali** elemen mengambang (tooltip, popover, dropdown, sheet, modal, toast).
Untuk itu pakai bayangan berlapis yang lembut:
`0 1px 2px rgba(31,46,41,.06), 0 8px 24px rgba(31,46,41,.10)`.

### 4.1 Pembatas antar bagian
Hasil Stitch terasa "tanpa batas" karena semua bagian melayang di latar yang sama. Pembatas dibuat dengan **warna latar**, bukan dekorasi:

1. **Pita hero** — area judul + tokoh + baterai + legenda memakai latar `band` `#E7F0EC` (hijau pucat, sedikit lebih gelap dari `bg`), selebar layar, padding atas-bawah 32–48px. Ini membedakan "ringkasan hari ini" dari isi di bawahnya.
2. **Panel** — setiap kelompok isi di bawah pita hero duduk di panel putih (`surface`, garis 1px `border`, radius 16px). Di desktop, dua panel bersebelahan dengan jarak 24px; di mobile ditumpuk dengan jarak 16px.
3. **Garis baris** — di dalam panel, baris daftar dipisah garis 1px `border`. Tidak ada kartu di dalam panel.

Batasan agar tidak jatuh ke "semua di dalam kartu" (indikator slop no. 7):
- Maksimal **satu tingkat** wadah. Panel tidak boleh berisi panel/kartu lagi.
- Panel hanya untuk kelompok isi, bukan untuk membungkus satu angka atau satu tombol.
- Tidak ada panel berwarna-warni; semua panel putih. Tidak ada border kiri berwarna.
- Footer status dan judul halaman tidak memakai panel.

| Token tambahan | Siang | Malam |
|---|---|---|
| `band` | `#E7F0EC` | `#182023` |
| `dot` | `#CFE0D7` | `#24322E` |

### 4.2 Tekstur latar (agar tidak datar)
Dari daftar "22 latar agar desain tidak datar", hanya dua yang dipakai. Keduanya dibuat dengan CSS/SVG, tanpa gambar raster dan tanpa noise.

1. **Grid titik persegi** di pita hero (simulator dan landing): titik 1,5px warna `dot` setiap 16px (`radial-gradient` di `background-image`).
   Grid disejajarkan dengan tepi konten sehingga terasa seperti kertas milimeter (bahasa "blueprint" ala moodboard NASA/Braun).
   Ditutup halus ke `band` polos di bawah teks judul (mask gradasi bertitik banyak, FRONTEND.md 5.1 no. 6) supaya tidak bersaing dengan huruf.
   Tidak ada titik di panel putih, di dalam baterai, atau di halaman bacaan (`/privacy`).
2. **Lanskap satu hue**: bukit bergelombang 3 lapis dalam token hijau (`cell-lelah` → `cell-cukup` → `cell-segar`), digambar sendiri sebagai SVG.
   Hanya dipakai di penutup landing `/`, dasar `/auth`, halaman 404, dan gambar OG 1200×630. Tidak di halaman kerja (`/hari-ini`, `/recovery`, `/history`, `/admin`).

Tidak dipakai (dan alasannya):
| Latar | Alasan |
|---|---|
| Grainy gradients, halftone, dithered images, stippled gradients, speckled graphite, ASCII & pixels, pixel mosaics | Termasuk noise/dithering (indikator slop no. 20) |
| Blurred photos, iridescent shapes, thermal gradients, lens distortion | Glow/gradasi berwarna-warni (slop no. 11), keluar dari palet satu hue |
| Fluted glass, water ripples, cloud sky, impressionist paintings, grass/felt/paper texture | Butuh gambar raster (berat untuk FCP < 2 detik), dekoratif, dan rulebook mewajibkan aset buatan sendiri |
| Blueprint grid garis, contour lines | Terlalu ramai di belakang baterai yang sudah bergaris-garis; grid titik sudah memberi rasa yang sama |

### Jarak (grid 4px)
`4 · 8 · 12 · 16 · 24 · 32 · 48 · 64`
- Antar bagian utama: 48px (mobile 32px).
- Judul bagian → isinya: 16px. Di atas judul bagian: 48px.
- Padding samping tombol lebih besar dari padding atas-bawah (tombol 48px tinggi, 20px samping).
- Jarak antar elemen kecil ≈ tinggi teks kecil (14px → 12–16px).

---

## 5. Grid & breakpoint

| Breakpoint | Lebar | Kolom konten | Padding samping |
|---|---|---|---|
| Mobile | 360–767px | 1 kolom | 16px |
| Tablet | 768–1023px | 1 kolom, area bawah boleh 2 kolom | 24px |
| Desktop | ≥ 1024px | Maks 1120px di tengah, isi rata kiri | 32px |

- Semua layout diuji dari **360px sampai 1440px** (NFR PRD).
- Tidak ada scroll horizontal di halaman mana pun, kecuali tabel admin di mobile (dibungkus scroll sendiri).
- Navigasi: desktop di bar atas; mobile di **bar bawah** 4 item (Hari ini, Pemulihan, Riwayat, Pengaturan), tinggi 64px + safe area.

---

## 6. Ikon

- Satu set: **Lucide** (`lucide-react`), outline, **20px, stroke 1,75**, warna `ink` (atau `ink-2` untuk metadata).
- Tidak ada ikon terisi (filled), tidak ada emoji, tidak ada ikon sparkle (✨) untuk AI.
- Ikon selalu disertai label teks, kecuali tombol ikon standar (tutup, akun, menu) yang wajib punya `aria-label`.
- Ikon kecil tetap punya area sentuh 44px (lihat FRONTEND.md, aturan UI).
- Lucide berlisensi ISC (bebas dipakai). Rulebook: aset disediakan peserta — tokoh baterai dan logo digambar sendiri.

Ikon yang dipakai (acuan): `coffee`, `moon`, `smartphone-off` (HP off), `battery`, `scan-face` (scan lelah),
`audio-lines` (cek bising), `user-round` (leher), `eye`, `wind` (napas), `calendar-clock` (atur jadwal),
`plus`, `check`, `chevron-down`, `x`, `arrow-up` (sel membaik), `timer`, `camera-off`, `mic-off`, `download`, `trash-2`.

---

## 7. Tokoh baterai

Tokoh adalah **identitas visual** CircaDay (logo, favicon, ikon PWA, OG image, keadaan kosong). Digambar sendiri sebagai SVG.

### Bentuk
- Rasio badan 92 × 128 (lebar × tinggi) di ukuran besar. Badan putih, garis 2,5px `ink`, radius 14px.
- Tutup kecil di atas (`ink`), lebar ±35% badan.
- Isi di bagian bawah badan mengikuti energi: tinggi isi = persen energi (minimal 8% agar terlihat), warna = token sel zonanya; saat Kritis memakai `accent`.
- Wajah hanya **garis dan titik** dengan stroke `ink` yang sama. Tanpa pipi, tangan, kaki, alis, gradasi, atau 3D.

### Ekspresi (mengikuti energi saat tidur)
| Zona | Mata | Mulut | Tambahan |
|---|---|---|---|
| Segar | Dua titik | Senyum lebar | — |
| Cukup | Dua titik | Senyum kecil | — |
| Mulai lelah | Dua garis datar | Garis datar pendek | — |
| Kehabisan | Dua lengkung terpejam ke bawah | Garis datar pendek | Dua huruf "z" kecil |

### Ukuran & tempat
| Tempat | Ukuran tinggi |
|---|---|
| Hero landing `/` | 160px desktop, 96px mobile |
| Baris judul halaman Hari ini | 128px desktop, 88px mobile |
| Keadaan kosong (riwayat kosong, tugas kosong) | 96px |
| Akhir sesi pemulihan (ekspresi naik satu tingkat) | 112px |
| Logo di top bar / favicon | 20–32px (wajah boleh dihilangkan di ≤ 24px) |

**Tidak dipakai di tempat lain.** Tidak ada ilustrasi tambahan selain tokoh ini.

---

## 8. Komponen visual

Komponen shadcn/ui boleh dipakai sebagai dasar perilaku (aksesibilitas Radix), tetapi **tampilannya wajib memakai token
di dokumen ini**. Tampilan bawaan shadcn tidak boleh lolos ke produksi.

| Komponen | Tampilan |
|---|---|
| **Baterai 24 sel** | Lihat FRONTEND.md bagian 9.1. Tinggi 96px desktop / 72px mobile, isi putih, garis 2,5px, radius 16px, tutup kanan 8×32px, sel radius 6px dengan jarak 4px (mobile 2px). |
| **Tombol utama** | Pil, tinggi 48px, latar `ink`, teks `on-ink` 15px/500, ikon 20px di kiri bila ada. Maks **satu** per area. |
| **Tombol sekunder** | Pil, tinggi 48px, latar `surface`, garis 1px `border`, teks `ink`. |
| **Tombol teks** | Tanpa latar, teks `ink` 15px/500, garis bawah saat hover (desktop). Untuk "Mulai", "Ubah", "Lihat detail". |
| **Toggle "Gimana kalau"** | Pil, tinggi 48px. Mati: `surface` + garis `border`. Aktif: latar `ink`, teks & ikon `on-ink`. |
| **Baris daftar** | Tinggi min 56px, dipisah garis 1px `border`. Tanpa kartu. |
| **Checkbox** | 22px, radius 6px, garis 1,5px `ink`. Tercentang: isi `ink`, centang putih; judul dicoret warna `ink-2`. |
| **Input** | Tinggi 48px, radius 10px, garis 1px `border`, label **di atas** (bukan placeholder), pesan error di bawah warna `accent-text`. |
| **Slider** | Track 4px `border`, isi `ink`, thumb 22px putih bergaris 2px `ink`, nilai ditampilkan di kanan atas. |
| **Tooltip** | `surface`, radius 10px, bayangan berlapis, panah kecil ke sel. Baris 1: 15px/500. Baris 2: 14px `ink-2`. |
| **Sheet / modal** | `surface`, radius 16px (sheet mobile: radius atas saja), bayangan berlapis, latar belakang `rgba(31,46,41,.4)`. |
| **Toast** | `ink` dengan teks `on-ink`, radius 10px, di bawah tengah (mobile) / bawah kiri (desktop). |
| **Label sumber AI** | Teks kecil 14px `ink-2` di samping judul kartu saran: "Dari AI" atau "Saran lokal". Bukan pil berwarna. |
| **Status sistem (FR-41)** | Teks 14px `ink-2` di footer: "Sensor: di perangkat · Saran: AI aktif / saran lokal · Data: tersimpan lokal / tersinkron". **Tanpa titik berkedip.** |
| **Legenda** | Kotak 12px radius 3px + label 14px `ink-2`, satu baris, jarak 16px. |
| **Panel** | Wadah satu kelompok isi (mis. "Jadwal hari ini", "Saran untukmu"). Latar `surface` putih di atas `bg`, garis 1px `border`, radius 16px, padding 24px (mobile 16px), **tanpa bayangan**. Judul bagian ada **di dalam** panel, di kiri atas. |
| **Pembatas** | Tiga lapis, lihat bagian 4.1: beda latar (`bg` vs panel `surface`), garis 1px `border` antar baris di dalam panel, dan pita hero `band`. |

---

## 9. Bahasa & teks

### Suara
Santai dan sopan, seperti teman yang paham kesehatan tapi tidak menggurui. Pakai **"kamu"**. Sesekali "yuk" atau
"coba" untuk ajakan, maksimal satu per layar. Kalimat pendek dan lengkap.

### Larangan
- Tanda seru, sapaan ("Halo", "Selamat datang"), kata hiperbolis ("luar biasa", "revolusioner", "optimal", "maksimalkan").
- Kata hiasan seperti "nyata", "sesungguhnya", "tenang", "seamless". Kalimat dramatis dua kata ("Tidur. Lebih baik.").
- Statistik atau testimoni karangan. Data Mode Demo selalu diberi label "Data contoh".
- Klaim medis. Selalu ada disclaimer "Bukan alat medis".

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
| Check-in rutinitas | Hari ini kamu |
| Auto-Scheduler | Atur jadwal otomatis |
| Fallback | Saran lokal |
| Mode Tamu | Tanpa akun |

### Pola teks
- **Tombol:** kata kerja di depan, 1–3 kata, menyebut hasilnya ("Atur jadwal otomatis", "Mulai sesi", "Hapus semua data"), bukan "OK"/"Submit".
- **Error:** apa yang terjadi + apa yang bisa dilakukan. "Saran belum bisa dimuat. Coba lagi." + tombol "Coba lagi".
- **Kosong:** ajakan + satu tombol. "Belum ada riwayat. Isi hari ini dulu, nanti trennya muncul di sini." + "Isi hari ini".
- **Angka selalu dijelaskan kata-kata** di dekatnya ("18%" + "naik 14 poin dari 4%").

---

## 10. Tema malam (FR-35, P2)

Aktif otomatis setelah jam HP off (atau dipilih manual di Pengaturan). Gelap hangat, rendah cahaya biru, warna diredam.
Nilai di bawah adalah draf — kontras teks utama sudah dicek, warna sel dicek saat implementasi.

| Token | Hex | Kontras |
|---|---|---|
| `bg` | `#141A1C` | — |
| `surface` | `#1B2326` | — |
| `border` | `#2A3438` | — |
| `band` | `#182023` | ink 13,9:1 · ink-2 6,8:1 |
| `ink` | `#E6EDEA` | 14,8:1 |
| `ink-2` | `#9AA9A4` | 7,2:1 |
| `cell-segar` | `#4E9C7C` | — |
| `cell-cukup` | `#3B6E5A` | — |
| `cell-lelah` | `#2D4A40` | — |
| `cell-habis` | `#6E4137` | — |
| `cell-tidur` | `#232E3A` | — |
| `accent` | `#E3876D` | — |
| `accent-text` | `#F09A80` | 8,1:1 |

---

## 11. Checklist review desain

Sebelum halaman dianggap selesai:
- [ ] Hanya token di dokumen ini yang dipakai (tidak ada hex lain di kode).
- [ ] Lolos daftar **20 indikator slop** (FRONTEND.md bagian 3) dan audit skill desain (AGENTS.md).
- [ ] Tidak ada teks < 14px; teks utama 17px desktop / 16px mobile.
- [ ] Zona selalu punya label teks, bukan warna saja.
- [ ] Setiap bagian jelas batasnya: pita hero, panel putih, garis baris (bagian 4.1); tidak ada panel di dalam panel.
- [ ] Tekstur hanya grid titik di pita hero dan lanskap satu hue di /auth, 404, OG (bagian 4.2).
- [ ] Maksimal satu tombol utama per area; setiap tombol menyebut hasilnya.
- [ ] Rapi di 360px, 768px, 1024px, 1440px.
- [ ] Bahasa sesuai bagian 9; tidak ada istilah teknis di tampilan utama.
- [ ] Keadaan kosong, memuat, error, dan saran lokal sudah dirancang (FRONTEND.md bagian 9).
