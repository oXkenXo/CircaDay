# Brief G0 — Epic E4 (`/recovery` & Dialog Sensor)

## 1. Bintang halaman
- **`/recovery` (keadaan awal)**: 5/7 split — kiri = `Stage` meter bonus 10 sel LED (`4%`/sel) + angka `0 dari 40%` + `Character` 112px; kanan = 3 baris besar sesi (`min-h-[88px]`) dengan CTA utama pada sesi pertama belum selesai + strip tipis `Suara latar`.
- **`/recovery` (sesi berjalan)**: Layar penuh `100svh`, `Stage` terbelah 7/5 (video berbingkai sudut / lingkaran napas 240px `Tarik`–`Tahan`–`Buang` / timer besar di kiri; instruksi besar + garis progres di kanan).
- **Dialog Sensor (`FatigueScanDialog` & `NoiseCheckDialog`)**: Bingkai instrumen bergaya panggung gelap (pengecualian DESIGN 2.4) dengan transisi `popLayout` saat hasil menggantikan meter/video di tempat yang sama, serta konfirmasi `Kamera mati` / `Mikrofon mati`.

## 2. Komposisi per breakpoint
- **1440×900 & 1024×768**: Split 5/7 sejajar impas (`items-stretch` / rapat atas); meter bonus + ketiga sesi + strip suara latar muat utuh di lipatan pertama.
- **768×1024**: Bertumpuk rapi 1 kolom dengan `Stage` bonus di atas dan daftar sesi + strip suara latar di bawah.
- **375×812 & 360×800**: Meter bonus 10 sel penuh lebar, 3 baris sesi dengan tombol `Mulai` 44px rapi tanpa bungkus kata aneh, strip suara latar 2 baris rapat, `scrollWidth === innerWidth`.

## 3. Momen gerak (DESIGN 9.2 & 12)
- Meter bonus 10 sel terisi dengan pendar backlit + `RollingNumber`.
- Lingkaran napas 240px mengembang 4 dtk / mengempis 6 dtk (`ease-in-out`) dengan label fase `Tarik` / `Tahan` / `Buang`.
- `M9`: lencana `+8%` melengkung masuk ke `Character` (`Lega`) di layar selesai sesi (mati saat `prefers-reduced-motion`).
- Transisi `popLayout` pada dialog scan & cek bising saat berpindah fase (`consent` → `scanning`/`measuring`/`manual` → `result`).

## 4. Aturan paling berisiko dilanggar
1. Privasi sensor: `track.stop()` wajib tetap berjalan di semua jalur keluar (selesai, batal, tutup dialog, pindah tab, unmount).
2. Tidak ada teks `< 14px`, tidak ada hex di komponen, tidak ada `dangerouslySetInnerHTML`, tidak ada tanda seru.
3. `Suara latar` harus berupa strip tipis, bukan panel kedua setara yang menyaingi daftar sesi.

## 5. Skenario uji UX (G2 & G3)
1. Buka `/recovery` di 1440/1024/768/375/360 + malam + reduced motion: meter 10 sel + 3 sesi + strip suara latar muat rapi tanpa overflow.
2. Klik `"Mulai"` pada protokol → muncul modal privasi FR-10 → klik `"Pakai tanpa kamera"` → masuk layar penuh `100svh` sesi berjalan → selesaikan / lihat layar akhir `M9`.
3. Di `/hari-ini`, buka `"Scan lelah"` dan `"Cek bising"` → cek modal privasi + mode manual + transisi halus tanpa error konsol.

