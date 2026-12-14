# Brief G0 — LANGKAH B: `/recovery` (Isi Ulang Energi)

Tanggal: 14 Desember 2026  
Branch: `fe/auto-malam`  
Cakupan: Pembaruan penuh `/recovery` sesuai revisi bentuk tegas (DESIGN 4.2, 4.7), vektor kreatif `orbit` (DESIGN 4.9), tokoh tunggal hemat (DESIGN 8.4), gerak tidak kaku (DESIGN 9.4–9.5), dan suara latar A7.

---

## 1. Bintang & Alur Utama
- **Keadaan awal (`idle`)**: Split `5+7` dalam grid 12 kolom `max-w-[1200px]`:
  - Kiri (5 kol): H1 dua bobot (`Isi ulang` bold + `energi` normal) + 1 subjudul ringkas (gabung tanpa dobel paragraf) + Panggung `Stage` bersudut terpotong (meter bonus 10 sel LED `1 sel = 4%` + 1 `Character` reaktif + ringkasan sesi hari ini).
  - Kanan (7 kol): Panel `Pilih sesi 30 detik` (radius tegas `4px`, tanpa nomor indeks `01`, 4 baris protokol dengan ikon `4px`, CTA utama pada sesi pertama yang belum selesai) + strip `AmbientPlayer` dari A7 (`Dengung hangat` / `Hujan lembut`, `Play`/`Pause`, bar suara hidup, ikon volume dinamis).
  - Vektor kreatif (DESIGN 4.9): tepat 1 `<AccentVector variant="orbit" />` di ruang sepi kiri bawah di luar Panggung/Panel (tidak di belakang teks).
- **Sesi berjalan (`running`, layar penuh `100svh`)**:
  - Header tipis atas: `Hentikan` (kiri), judul protokol + `Langkah X dari Y` (kanan — diperbolehkan sebagai progres fungsional).
  - Panggung `Stage` bersudut terpotong (`7+5`):
    - Kiri (7 kol): bingkai kamera `4px` (dengan 4 penanda sudut + tombol `Sembunyikan video`), ATAU **Napas kotak** (bentuk memuai-menyusut sinkron `Tarik` → `Tahan` → `Buang` → `Tahan` + `RollingNumber` detik + cincin progres), ATAU **hitung mundur besar** (`RollingNumber` 72px) untuk sesi timer.
    - Kanan (5 kol): **1 `Character` yang isinya naik pelan mengikuti progres sesi (`0 → 100%`)**, instruksi langkah besar (`AnimatePresence`), hitung mundur besar tabular (`RollingNumber`), dan garis progres halus.
- **Selesai (`done`)**:
  - Panggung `Stage` bersudut terpotong + kutub baterai (DESIGN 4.7, tanpa `Battery24`): animasi M9 `+{boost}%` melengkung masuk ke `Character` berekspresi **`Lega`**, `RollingNumber` angka energi naik secara live dari nilai sebelum → sesudah, konfirmasi `Kamera mati` / `Mikrofon mati` (FR-12), dan tombol `Kembali ke hari ini` + `Sesi lain`.

## 2. Komposisi per Breakpoint
| Breakpoint | Susunan |
|---|---|
| `1440px` / `1024px` | Split `5+7` (`items-stretch`), vektor `orbit` di ruang sepi kiri bawah (di luar panggung), seluruh meter bonus + 4 sesi + suara latar muat rapi di lipatan pertama |
| `768px` | Bertumpuk rapi 8 kol, nol overflow |
| `375px` / `360px` | Header 2 baris di atas (tanpa bottom nav), meter bonus & tokoh di atas → daftar sesi → suara latar; sesi berjalan muat 1 layar `100svh` |

## 3. Momen Gerak yang Dibangun & Direkam (G2)
1. **Napas kotak (`gif-recovery-napas.gif`)**: bentuk memuai pada `Tarik`, menahan pada `Tahan`, menyusut pada `Buang`, angka detik `RollingNumber`, dan `Character` terisi pelan seiring progres sesi.
2. **Akhir sesi (`gif-recovery-selesai.gif`)**: transisi selesai → `+{boost}%` melengkung (M9), `Character` berubah ke `Lega`, dan `RollingNumber` energi naik live.
3. **Vektor `orbit` & Suara latar**: `orbit` tergambar sekali lalu mengambang sangat pelan; `AmbientPlayer` `Mulai → Jeda → Lanjut` sudah terverifikasi di A7.

## 4. Aturan Berisiko & Mitigasi
- **Nomor indeks `01` dan radius > 4px**: hapus `01` dari judul `Pilih sesi 30 detik` & `01/02` dari langkah; ubah seluruh `rounded-[12/14/16px]` wadah/ikon/video ke `rounded-[4px]`.
- **Tokoh maksimal 1 per layar (DESIGN 8.4)**: pastikan hanya 1 `Character` tampil di setiap fase (`idle`, `running`, `done`).
- **Kamera/mikrofon auto-off (FR-12)**: `cleanupSensors()` dipanggil di `Hentikan`, `finishSession`, `visibilitychange`, dan `unmount`.
