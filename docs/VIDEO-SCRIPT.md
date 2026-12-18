# Naskah Video Demo — CircaDay (Techcomfest 2027)

- **Durasi target**: `<ISI DARI GUIDEBOOK, default 3–4 menit>` (naskah di bawah dirancang **3 menit 45 detik**, fleksibel dipadatkan ke 3:15 atau diperpanjang ke 4:00)
- **Kategori**: Web Application — *Smart Lifestyle & Digital Wellbeing* (SDG 3)
- **Gaya bicara**: santai, yakin, percakapan natural (bukan membaca brosur, tanpa klaim berlebihan)
- **Fokus bobot penilaian**: Tema SDG 3 (25%), Fungsionalitas (30%), UI/UX (25%), Video & Presentasi (20%)

---

## 1. Naskah Per Adegan

| Waktu | Adegan & Layar yang Direkam | Narasi (Voice Over) | Teks di Layar | Catatan Rekam |
|---|---|---|---|---|
| **0:00–0:15** | **Hook (Landing `/` desktop, tema Malam)**. Mulai dengan close-up baterai 24 sel yang sel sorenya menyala merah crimson, lalu kursor menggeser penanda kopi dari `16.00` ke `13.00` dan sel baterai langsung berubah lebih lega. | “Pernah nggak, jam tiga sore padahal tugas masih banyak, tapi rasanya baterai badan udah benar-benar habis? Biasanya kita nebak-nebak salahnya di mana—kurang tidur, kebanyakan layar, atau kopi yang telat diminum.” | `Kenapa sore terasa kehabisan energi?` | Rekam 60fps, zoom browser 115%. Gerakkan penanda kopi pelan dan mantap agar RollingNumber & Betra terlihat jelas. |
| **0:15–0:35** | **Masalah (B-roll + transisi halus ke bagian `Satu hari, satu scroll` di `/`)**. Scroll pelan melewati fase `06.00 Bangun` → `14.00 Habis makan siang` → `22.00 HP sampai larut`. | “Buat mahasiswa dan pekerja digital, kelelahan itu datangnya kumulatif. Penelitian menunjukkan kurang tidur menumpuk dari hari ke hari, kopi yang diminum enam jam sebelum tidur masih memangkas durasi tidur, dan layar terang malam hari ikut menunda rasa kantuk. Masalahnya, aplikasi pencatat biasa cuma nyimpan angka—kita tetap nggak kebayang kapan energi kita sebenarnya jatuh.” | `Kurang tidur menumpuk (Van Dongen dkk., 2003)` · `Kafein 6 jam sebelum tidur ganggu tidur (Drake dkk., 2013)` · `Layar malam tunda kantuk (Chang dkk., 2015)` | Scroll halus pakai trackpad/mouse wheel tanpa sentakan; biarkan 1–2 detik di tiap titik kunci. |
| **0:35–0:50** | **Perkenalan CircaDay & Betra (`/`)**. Kembali ke Hero landing, tampilkan tokoh baterai **Betra**, lalu klik tombol **Coba simulatornya** menuju `/hari-ini`. | “Karena itu kami membuat CircaDay—simulator baterai energi dua puluh empat jam. Semua rutinitas harianmu, dari tidur, kopi, layar, tugas, sampai sensor kamera dan mikrofon, dirangkum jadi satu baterai hidup ditemani Betra. Dan semuanya bisa langsung dipakai tanpa bikin akun.” | `CircaDay · Simulator Baterai Energi 24 Jam` · `Tanpa akun · 100% di browser` | Tampilkan transisi halaman halus (ViewTransition desktop) dari hero ke `/hari-ini`. |
| **0:50–1:15** | **Demo Inti 1 — Onboarding 30 Detik (`/hari-ini`, jendela bersih)**. Jawab 3 pertanyaan cepat: ketuk pil `07.00` (bangun), ketuk `5 jam` (tidur), ketuk `16.00` (kopi) → klik **Lihat baterai**. Baterai langsung terisi dengan angka utama **Sekarang** & angka sekunder **Saat tidur nanti**. | “Saat pertama kali masuk, cukup jawab tiga pertanyaan singkat—kapan bangun, semalam tidur berapa jam, dan udah ngopi atau belum. Dalam beberapa detik, CircaDay langsung membangun kurva energimu sepanjang hari. Di atas ada angka energimu sekarang yang ikut bergerak tiap menit, serta perkiraan sisa energi saat tidur nanti.” | `Onboarding 30 detik` · `Energi Sekarang vs Saat Tidur` | Pastikan tab bersih tanpa data lama agar onboarding tampil utuh. |
| **1:15–1:40** | **Demo Inti 2 — Zona Kehabisan, Batas Kopi, Utang Tidur & What-If (`/hari-ini`)**. Pilih preset **Begadang & Ngopi Sore** di menu **Contoh hari** (muncul zona merah **Kehabisan**, chip **Utang tidur**, dan batas kopi). Klik **Coba ubah kebiasaan**, geser kopi ke `13.00` dan majukan HP off ke `22.00`. | “Kita coba skenario hari yang berat—tidur lima jam, kopi sore, layar sampai larut. Langsung kelihatan: utang tidur tercatat, batas aman kopi muncul maksimal delapan jam sebelum tidur, dan energi masuk zona Kehabisan sejak sore. Nah, sebelum mengubah kebiasaan beneran, kita klik ‘Coba ubah kebiasaan’. Geser kopinya lebih pagi dan matikan layar lebih awal—kurva pembanding langsung naik tanpa menimpa data asli.” | `Coba ubah kebiasaan (What-If < 16 ms)` · `Batas kopi & utang tidur` | Hover 1 sel baterai merah agar tooltip rincian faktor terlihat singkat (~2 detik). |
| **1:40–2:05** | **Demo Inti 3 — Scan Wajah & Postur + Cek Bising (`/hari-ini`)**. Klik **Mulai scan** → tunjukkan modal izin privasi dulu → klik izinkan → tampilkan overlay titik wajah & pembacaan postur (10 detik, boleh dipercepat 2× di editing) → lampu/indikator kamera mati otomatis. Lanjut sekilas **Cek bising** 5 detik. | “Kalau malas menebak seberapa lelah badan kita, ada Scan wajah dan postur sepuluh detik. Sebelum kamera nyala, CircaDay selalu jelasin dulu: semua pemrosesan MediaPipe berjalan lokal di perangkat, video tidak pernah dikirim ke server. Begitu selesai, kamera mati otomatis dan skor kelelahan langsung masuk ke baterai.” | `Edge ML lokal (MediaPipe)` · `Video & audio tidak keluar perangkat` | Pastikan pencahayaan wajah merata. Di editing, percepat tengah hitung mundur 10 dtk jadi ~3–4 dtk sambil tetap menampakkan overlay & indikator kamera mati. |
| **2:05–2:25** | **Demo Inti 4 — Lakukan Ini, Tambah Aktivitas & Jadwal Otomatis AI (`/hari-ini`)**. Ketuk **+ Tidur siang** di Kalimat hari ini (pil `+8%` melayang di dekat Betra), lalu klik **Atur jadwal otomatis** di **Jadwal hari ini**. Tunjukkan label sumber **Dari AI** / **Saran lokal** dan tugas berat dipindah ke jam segar. | “Di kolom kanan, CircaDay nggak cuma menampilkan masalah, tapi ngasih langkah paling berdampak. Tambah tidur siang singkat, kurva langsung naik. Punya beberapa tugas berat? Klik ‘Atur jadwal otomatis’—AI menyusun ulang jadwal supaya tugas berat masuk ke jam paling segar dan tidak menumpuk di zona Kehabisan.” | `Atur jadwal otomatis (Hybrid AI)` · `Tugas berat di jam segar` | Tunggu respons AI selesai sebelum potong adegan agar alasan per tugas sempat terbaca. |
| **2:25–2:55** | **Demo Inti 5 — Pemulihan 30 Detik Terverifikasi (`/recovery`) + Layar HP (1 adegan)**. Buka tab **Pemulihan**, jalankan **Regangkan badan** (overlay kerangka bahu/tangan `PoseLandmarker` + Betra menyemangati live + hitungan hanya maju saat gerakan benar). Selesai → Betra melompat lega dengan percikan LED, energi naik, tampil **Kamera mati**. Sisipkan 4 detik rekaman HP (`390px`) membuka bar bawah & **Ingatkan aku**. | “Saat energi mulai turun, kita bisa ambil sesi pemulihan tiga puluh detik—mulai dari peregangan leher, senam mata, napas kotak pakai mikrofon, sampai regangkan badan dengan deteksi postur tubuh. Hitungan hanya berjalan kalau gerakannya benar, ditemani Betra. Selesai sesi, bonus masuk sesuai batas harian yang realistis dan kamera langsung mati. Di HP, navigasinya juga sudah di bawah biar nyaman satu tangan, lengkap dengan pengingat lokal.” | `Pemulihan terverifikasi kamera & mikrofon` · `Responsif HP (bar bawah)` | Rekam adegan **Regangkan badan** agak mundur supaya bahu dan tangan terlihat jelas di kamera. Percepat bagian tengah sesi di editing agar ringkas. |
| **2:55–3:05** | **Demo Inti 6 — Riwayat 7 Hari (`/history`)**. Buka `/history` (7 hari terisi): tampilkan streak berturut-turut, hover sel peta 7×24, gulir ke tren energi, akumulasi utang tidur 7 hari, dan pola mingguan AI. | “Semua catatan tersimpan rapi di halaman Riwayat. Kita bisa lihat peta energi tujuh hari kali dua puluh empat jam, pola pemicu kelelahan mingguan dari AI, hingga ekspor CSV kapan saja.” | `Peta energi 7×24 · Pola mingguan · Ekspor CSV` | Hover 2 sel di peta 7×24 supaya tooltip muncul jelas. |
| **3:05–3:30** | **Di Balik Layar — Hybrid AI, Mesin Teruji, Privasi & Admin (`/cara-kerja` → `/auth` → `/admin`)**. Tampilkan sekilas `/cara-kerja` (tabel literatur), lalu masuk `/auth` → klik **Masuk sebagai juri** → tunjukkan `/admin` tab **Konstanta mesin** & **Log AI** (`SUCCESS` & `FALLBACK_LOCAL`). | “Di balik layar, rumus energi CircaDay ditulis konsisten antara referensi Python dan TypeScript dengan lebih dari dua ratus empat puluh tes otomatis, dan seluruh dasar ilmiahnya terbuka di halaman Cara kerja. Kalau Gemini sedang sibuk atau offline, Hybrid AI otomatis pindah ke algoritma fallback lokal tanpa error. Juri juga bisa langsung mencoba panel admin lewat tombol ‘Masuk sebagai juri’ untuk melihat log AI dan kalibrasi konstanta.” | `244 tes otomatis · Python ↔ TS` · `Hybrid AI + Fallback Lokal` · `RBAC demo_admin & RLS Supabase` | **PENTING**: jangan tampilkan file `.env`, email asli, atau kata sandi saat merekam `/auth` & `/admin`. Gunakan tombol **Masuk sebagai juri**. |
| **3:30–3:45** | **Dampak SDG 3 & Penutup**. Transisi tema Malam ↔ Siang di header (radial clip-path), lalu tutup pada tampilan hero `/` dengan tagline, URL produksi, dan disclaimer. | “Lewat CircaDay, kami ingin membantu mahasiswa dan pekerja digital menjaga kesehatan mental dan fisik—mendukung SDG tiga—bukan lewat larangan kaku, tapi lewat kesadaran energi harian yang nyata. CircaDay adalah alat bantu refleksi diri, bukan alat medis. Silakan coba langsung di tautan berikut.” | `CircaDay — Atur jadwal sesuai energi` · `https://circaday-sand.vercel.app` · `Bukan alat medis · Techcomfest 2027` | Tahan frame penutup 3 detik penuh agar URL mudah dibaca juri. |

---

## 2. Daftar Persiapan Rekam

- **Data & profil sebelum mulai**:
  - Siapkan **1 jendela penyamaran bersih** untuk merekam Landing `/` dan Onboarding 30 detik `/hari-ini`.
  - Siapkan **1 profil browser terisi 7 hari riwayat + 3 tugas** (atau klik *Pakai data contoh 7 hari* di `/history`) agar adegan Riwayat dan Jadwal AI langsung padat dan realistis.
  - Gunakan nama umum seperti `Raka` di pengaturan profil (jangan nama/email pribadi yang sensitif).
- **Waktu perangkat & tampilan**:
  - Rekam di **pagi/siang hari (09.00–15.00 WIB)** agar angka **Sekarang** berada di fase terjaga dan perbandingan dengan **Saat tidur nanti** kontras.
  - Gunakan **tema Malam** sebagai tampilan utama (bawaan aplikasi, panggung LED paling kuat), lalu tunjukkan **tema Siang** 1× saat penutup lewat tombol matahari/bulan.
- **Pengaturan layar & rekaman**:
  - Resolusi layar **1920×1080**, frame rate **60fps** (OBS Studio / Screen Studio).
  - Zoom browser **110%–125%** agar teks dan baterai mudah dibaca di video 1080p.
  - Sembunyikan *bookmarks bar*, ekstensi browser, notifikasi OS (*Do Not Disturb*), dan tab lain yang tidak relevan.
  - Rekam **1–2 adegan di layar HP asli** (portrait, 1080p) untuk menunjukkan bar navigasi bawah & responsif mobile.
- **Kamera & audio**:
  - Pastikan cahaya ruangan menghadap wajah (tidak *backlight*) agar **Scan wajah** & **Regangkan badan** terdeteksi mulus di percobaan pertama.
  - Rekam *voice over* dengan mikrofon eksternal atau ruangan tenang (hindari gema), lalu normalisasi volume ke `-14 LUFS`.

---

## 3. Shot List B-Roll (Opsional untuk Pemanis 2–3 Detik)

1. **Close-up sel baterai 24 sel** (zoom 150%) saat penanda kopi digeser: transisi warna crimson → hijau segar + gelombang LED.
2. **Close-up Betra** berubah ekspresi (`Habis` → `Lega` saat kopi dihapus; `Lega` + 6 micro-sparks LED saat sesi pemulihan selesai).
3. **Close-up overlay landmark MediaPipe**: titik wajah saat scan 10 detik dan kerangka bahu–siku–pergelangan saat *Regangkan badan*.
4. **Transisi tema radial clip-path** (Malam → Siang → Malam) dari tombol pojok kanan atas.
5. **Satu klip HP di tangan** (atau rekaman layar HP): pindah tab lewat bar bawah (`Hari ini` → `Pemulihan` → `Riwayat`) dengan garis bawah yang meluncur halus.

---

## 4. Musik Latar, Subtitle & Gaya Teks Layar

- **Musik latar**: instrumental *lo-fi / minimal ambient electronic* bertempo tenang (85–100 BPM) bebas royalti (mis. YouTube Audio Library / Pixabay Music berlisensi komersial bebas atribusi). Atur volume musik di `-24 dB` hingga `-28 dB` saat narasi bicara, naik tipis di jeda hook/penutup.
- **Subtitle (wajib)**: Bahasa Indonesia penuh, sinkron dengan narasi, maksimal 2 baris per tampilan, posisi bawah-tengah dengan latar gelap transparan tipis agar tetap terbaca di layar kecil.
- **Gaya teks di layar (selaras `DESIGN.md`)**:
  - Font judul/callout: **Gabarito Bold** (`700`), teks pendukung: **Lexend Regular/Medium** (`400`/`500`).
  - Palet warna: latar gelap `#0D1311`, teks utama `#EEF4F1`, teks sekunder `#B2C2BC`, sorot positif `#68DCA6`, sorot peringatan/habis `#E03E46`.
  - Sudut kotak teks `4px` (tegas), tanpa efek glow berlebihan atau teks berkedip.

---

## 5. Checklist Akhir Sebelum Unggah

- [ ] Durasi total sesuai batas guidebook (`<ISI BATAS DURASI>`).
- [ ] Suara narasi jernih, tidak tertutup musik latar, dan subtitle Bahasa Indonesia sudah terpasang serta dicek ejaannya.
- [ ] Tidak ada rahasia/data sensitif yang terekam (`.env`, API key, email pribadi, kata sandi admin, tab browser lain).
- [ ] Semua fitur yang ditampilkan benar-benar ada di aplikasi produksi saat ini (tidak menyebut fitur yang dicabut).
- [ ] Disclaimer **“Bukan alat medis”** disebut dan terlihat di akhir video.
- [ ] URL demo produksi yang tertulis di layar penutup sudah diuji bisa dibuka.
- [ ] Video diunggah (YouTube *Unlisted* / Google Drive akses *Anyone with the link*), dicek bisa diputar di jendela penyamaran, dan tautannya dimasukkan ke `README.md`.
