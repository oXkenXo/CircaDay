# Brief G0 — LANGKAH A: Feedback Uji Pengguna (Global, Landing, `/hari-ini`, Suara Latar)

Tanggal: 14 Desember 2026  
Branch: `fe/auto-malam`  
Cakupan: A1 (audit label), A2 (penanda jam baterai), A3 (kunjungan pertama kosong `/hari-ini`), A4 (navigasi selalu di atas + `<ViewTransition name="header">`), A5 (`/hari-ini` tiga zona + instrumen ringkas sticky + segmen mobile), A6 (hero landing 1 kalimat + CTA jelas), A7 (suara latar manusiawi `/recovery`), plus perbaikan temuan screenshot pengguna (task ticks `⊥` dan sisa radius > 4px).

---

## 1. Bintang & Alur Utama
- **Landing (`/`)**: Panggung instrumen contoh 24 sel + tokoh reaktif (`stage-hero`), judul 1 kalimat (untuk siapa + manfaat), subjudul 1 kalimat (input + scan wajah 10 detik + hasil), CTA `"Coba simulatornya"` & `"Lihat contoh hari"`.
- **`/hari-ini`**: Alur sebab-akibat **KONDISIMU → ENERGIMU → LAKUKAN INI**:
  - Atas: Panggung **ENERGIMU** (`Stage` sudut terpotong, tokoh tunggal, baterai 24 sel). Saat kosong (kunjungan pertama), tampil kerangka baterai redup + tokoh `Cukup` + 2 tombol (`"Isi hariku"` & `"Pakai contoh hari"`). Saat terisi dan di-scroll melewati panggung, muncul **INSTRUMEN RINGKAS** sticky `64px` (latar `stage`, tanpa tokoh).
  - Bawah: Dua zona `5+7` (`768px`: `6+6`): kiri **KONDISIMU** (sticky bila lebih pendek: Kalimat hari ini, Kopi hari ini, Cek kondisimu = Scan wajah & Cek bising) dan kanan **LAKUKAN INI** (Lakukan sekarang + pratinjau efek, Saran untukmu, Jadwal hari ini, Isi ulang energi 30 detik). Di mobile (`<768px`), segmen sticky `Kondisimu | Lakukan ini` bergeser horizontal + dukungan usap.
- **Navigasi global**: Selalu di atas (`AppShell` & `LandingTopBar`), bottom nav dihapus. Mobile memakai header dua baris (baris 1 `56px` menyusut halus saat scroll turun, baris 2 `48px` sticky 4 tab). Transisi landing → aplikasi lewat `<ViewTransition name="header">`.
- **Suara latar (`/recovery`)**: `Dengung hangat` (`brown noise`) dan `Hujan lembut` (`suara hujan`) dengan ikon `Play`/`Pause` mulus + `"Mulai"`/`"Jeda"`/`"Lanjut"`, bar suara hidup saat diputar, serta ikon `VolumeX`/`Volume1`/`Volume2` + persen tabular.

## 2. Komposisi per Breakpoint
| Breakpoint | Header & Nav | `/hari-ini` |
|---|---|---|
| `1440px` | Top bar `64px` sticky (`bg`, garis 1px), 4 tab meluncur, kanan Tema + Mode demo + Akun | Panggung 12 kol → Instrumen ringkas `64px` saat scroll → 2 zona `5+7` (`KONDISIMU` sticky kiri, `LAKUKAN INI` kanan), isi baris bergaris rambut |
| `1024px` | Sama seperti `1440px` | Sama `5+7`, nol overflow |
| `768px` | Top bar `64px` | 2 zona `6+6` |
| `375px` / `360px` | Header 2 baris di atas: Baris 1 `56px` (logo + judul halaman + tema + akun, menyusut saat scroll turun) + Baris 2 `48px` sticky 4 tab ikon+14px (bisa geser samping) | Panggung → Instrumen ringkas `64px` saat scroll → segmen sticky `Kondisimu \| Lakukan ini`, geser horizontal + usap |

## 3. Momen Gerak yang Dibangun & Direkam (G2)
1. **Seret penanda jam** (mouse & sentuh): pil + garis vertikal terkunci di clamp yang sama, snap 15 mnt + tick menyala 120ms, lepas → `SPRING_BOUNCY` (M7).
2. **Penanda tergabung**: saat `HP off` dan `Tidur` di jam yang sama (`00.00`), tergabung jadi satu pil `"HP off & tidur 00.00"` (nol tumpuk).
3. **Kosong → contoh hari**: kerangka redup + tokoh `Cukup` bertransisi mulus ke baterai 24 sel terisi + `RollingNumber` + tokoh bereaksi.
4. **Instrumen ringkas sticky**: muncul meluncur saat panggung keluar viewport; ubah input di `KONDISIMU` memicu kilat M3 pada sel berubah + cue `"diperbarui"` di `Lakukan sekarang`.
5. **Segmen mobile `Kondisimu | Lakukan ini`**: indikator meluncur (`layoutId` + `SPRING_SNAP`) + panel bergeser horizontal mulus.
6. **Transisi Landing → Aplikasi (`375px` & `1440px`)**: `<ViewTransition name="header">` + `panggung` + `tokoh` mulus tanpa elemen lompat di bawah layar.
7. **Header mobile menyusut saat scroll**: baris 1 (`56px`) meluncur keluar halus, baris tab (`48px`) tetap menempel di atas.
8. **Putar / Jeda / Lanjut suara latar**: ikon `Play` ↔ `Pause` + bar equalizer hidup saat diputar + ikon volume dinamis.

## 4. Aturan Paling Berisiko Dilanggar & Mitigasi
- **Konflik `.hit` (`position: relative`) vs `absolute` pada pil penanda**: mitigasi memakai pseudo-element hit area khusus tanpa menimpa `position: absolute`, serta clamp tunggal terpusat (`-translate-x-1/2`) untuk pil dan garis vertikal.
- **Nama `<ViewTransition>` ganda (`nav-aktif`, `header`)**: mitigasi memastikan tepat 1 node `header` dan 1 node `nav-aktif` aktif per ukuran layar, serta `html[data-vt-theme="1"] [data-vt-chrome]` menonaktifkan `view-transition-name` saat ganti tema radial.
- **Radius wadah > 4px & nomor indeks lama (`01`–`05`) di `/hari-ini`**: mitigasi menyapu bersih seluruh `rounded-[10/12/16/18px]` pada wadah/input/popover/select dan seluruh nomor `01`–`05`.
- **Tokoh di instrumen ringkas**: dilarang keras (DESIGN 8.4) — instrumen ringkas hanya 24 sel mini + angka + zona + Kesiapan tidur + tombol.
- **Task ticks menyatu dengan tick jam (`⊥`)**: mitigasi memisahkan baris tick jam dengan titik persegi tugas 5px secara vertikal.

## 5. Skenario Uji UX (G3)
1. Tes 5 detik di `/` (1440 & 375): pengunjung tahu untuk siapa, isi apa (termasuk scan wajah 10 dtk), dan dapat apa.
2. Kunjungan pertama `/hari-ini`: benar-benar kosong (tanpa saran/kopi/jadwal otomatis); klik `"Pakai contoh hari"` mengisi preset + label `"Data contoh"` + tombol `"Kosongkan"`.
3. Seret penanda kopi sampai mentok kiri & kanan di mouse & sentuh: pil tidak pernah terlepas dari garis; tidak ada pil `"Tanpa kopi"`.
4. Scroll `/hari-ini` ke bawah: instrumen ringkas muncul, ubah jam bangun/kopi → sel berkedip & `"diperbarui"` muncul.
5. Mobile 375px: navigasi tetap di atas (0 bottom nav), scroll turun menyusutkan baris 1, tab tetap bisa diketuk, segmen `Kondisimu | Lakukan ini` bergeser mulus.
6. `/recovery`: klik `"Mulai"` pada `Dengung hangat` → berganti `"Jeda"` + bar suara bergerak → klik `"Jeda"` → `"Lanjut"`.
