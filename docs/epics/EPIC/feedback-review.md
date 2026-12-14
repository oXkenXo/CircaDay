# Review G3 — LANGKAH A: Feedback Uji Pengguna (Global, Landing, `/hari-ini`, Suara Latar)

Tanggal: 14 Desember 2026  
Putaran: **2 putaran penuh** (`G0 → G1 → G2 → G3 → G1 → G2 → G3 → G4`)  
Media bukti (`5,46 MB` total, ≤ 10 MB): [`docs/epics/EPIC/feedback/`](./feedback/)

---

## 1. Tabel Audit Label (A1: Label Lama → Baru → Alasan)

| Lokasi | Label Lama | Label Baru | Alasan |
|---|---|---|---|
| `/hari-ini` panggung | `Gimana kalau` | `Coba ubah kebiasaan` + keterangan `lihat bedanya di baterai` / `geser penanda di bawah` | Penguji tidak paham fungsi istilah internal “Gimana kalau”; label baru menyebut aksi & hasilnya. |
| `/hari-ini` panggung | `Pilih skenario` | `Contoh hari` | Lebih akrab untuk orang awam dibandingkan “skenario”. |
| `/hari-ini` bilah what-if | `Kembalikan` | `Kembalikan seperti semula` | Lebih jelas menjelaskan bahwa posisi penanda kembali ke kondisi awal. |
| `/hari-ini` Check-in | `Hari ini kamu` / `Simpan check-in` | `Kondisi hari ini` / `Simpan kondisi hari ini` | Selaras dengan alur `KONDISIMU → ENERGIMU → LAKUKAN INI`. |
| `/hari-ini` Kopi | `Lainnya` | `Pilih lain` | Lebih natural saat memilih minuman dari katalog / isi sendiri. |
| `/hari-ini` Sensor | `Scan lelah` + `Mulai` | `Scan wajah` (`10 detik · di perangkat`) + `Mulai scan` | Langsung menyebut objek (wajah) dan aksi (`Mulai scan`). |
| `/hari-ini` Sensor | `Cek bising` + `Mulai` | `Cek bising` (`5 detik · di perangkat`) + `Mulai cek` | Menyebut aksi secara spesifik. |
| `/hari-ini` Pemulihan | `Isi ulang energi` + `Mulai` | `Isi ulang energi 30 detik` + `Mulai sesi` | Pindah ke zona `LAKUKAN INI` dan menyebut durasi + aksi. |
| Landing `/` Hero | `Buka simulator` | `Coba simulatornya` | Lebih mengundang aksi langsung tanpa terasa teknis (A6). |
| Landing `/` Hero | `Lihat contoh hari Raka` / `yang melelahkan` | `Lihat contoh hari` | Ringkas, satu baris di semua breakpoint (A6). |
| `/recovery` Suara latar | `Brown noise` / `Hentikan brown` | `Dengung hangat` (`brown noise`) + ikon `Play`/`Pause` + `Mulai` / `Jeda` / `Lanjut` | Menghapus teks kaku “Hentikan brown” dengan kontrol pemutar manusiawi (A7). |
| `/recovery` Suara latar | `Hujan lembut` / `Hentikan hujan` | `Hujan lembut` (`suara hujan`) + ikon `Play`/`Pause` + `Mulai` / `Jeda` / `Lanjut` | Konsisten dengan kontrol putar/jeda yang mulus (A7). |
| `/recovery` Volume | `Vol` | Ikon dinamis `VolumeX`/`Volume1`/`Volume2` + `aria-label`/`title` + `%` | Visual langsung terbaca + bisa klik untuk bisukan/nyalakan. |
| Header & tombol ikon | Beberapa tanpa `title` | Seluruh tombol ikon (`ThemeToggleButton`, `Menu akun`, hapus kopi/tugas, ± tidur, bisukan) punya `aria-label` + `title` | Kepatuhan A1 & aksesibilitas hover/keyboard. |

---

## 2. Temuan Uji Pengguna → Perbaikan → Bukti

| Kode | Temuan Uji Pengguna | Perbaikan Kode | Bukti (`docs/epics/EPIC/feedback/`) |
|---|---|---|---|
| **A1** | Label tombol tidak jelas fungsinya & istilah teknis | Audit & ganti 14 label di header, landing, `/hari-ini`, `/recovery`; hapus nomor `01`–`05` & sisa radius > 4px (`TodaySentencePanel`, `CaffeineSection`, `TaskListPanel`, `CheckinSheet`, `ActNowCard`, `BatteryTimeline`, `AmbientPlayer`). | `1440-hari-ini-terisi-siang.png`, `1440-recovery-ambient-siang.png` |
| **A2** | Penanda kopi lepas dari garis di ujung kiri; `HP off` & `Tidur 00.00` bertumpuk; `Tanpa kopi` jadi penanda; tick tugas menyatu jadi `⊥` | Lepas `.hit` (`position: relative`) dari pil `absolute` → `.hit-abs`; clamp X identik terpusat (`-translate-x-1/2`) untuk pil + garis; gabung `HP off & tidur 00.00` (`mergeScreenAndBed`); hapus `Tanpa kopi` dari garis waktu; pisahkan baris titik persegi tugas 6px dari tick jam. | `gif-penanda-drag.gif`, `gif-penanda-gabung.gif` (`mergedMarkerText: "HP off & tidur 00.00"`), unit test `components.test.tsx` |
| **A3** | Kunjungan pertama terlalu penuh data dummy | Keadaan awal kosong: kerangka 24 sel redup, tokoh `Cukup`, 1 kalimat, tombol `Isi hariku` & `Pakai contoh hari`, tanpa saran/kopi/tugas otomatis. `Pakai contoh hari` → `Begadang & Ngopi Sore` + label `Data contoh` + `Kosongkan`. | `1440-hari-ini-kosong-siang.png`, `375-hari-ini-kosong-siang.png`, `gif-kosong-ke-contoh.gif` |
| **A4** | Navigasi lompat (atas di desktop, bawah di mobile) | Bottom nav dihapus (`bottomNavCount: 0`). Mobile memakai header 2 baris di atas: Baris 1 `56px` menyusut halus saat scroll turun (`translate3d`), Baris 2 `48px` sticky 4 tab. Landing ↔ Aplikasi via `<ViewTransition name="header">`. | `375-hari-ini-kosong-siang.png`, `gif-header-mobile-scroll.gif`, `gif-landing-ke-app-1440.gif`, `gif-landing-ke-app-375.gif` |
| **A5** | Fitur ditumpuk satu kolom panjang | `/hari-ini` disusun 3 zona: Panggung `ENERGIMU` + `CompactInstrumentBar` sticky `64px` (tanpa tokoh, M3 flash); bawah `5+7` (`6+6` di 768px) `KONDISIMU` sticky kiri & `LAKUKAN INI` kanan berupa baris bergaris rambut + pratinjau efek & tanda `diperbarui`; mobile segmen sticky `Kondisimu \| Lakukan ini` + geser horizontal & usap. | `1440-hari-ini-terisi-siang.png`, `1440-hari-ini-terisi-malam.png`, `gif-instrumen-ringkas.gif` (`compactBarVisible: true`), `gif-segmen-mobile.gif` |
| **A6** | Pengunjung belum paham untuk siapa & lupa ada scan wajah | Hero 1 kalimat judul (kuliah & kerja + sesuai energi) + 1 kalimat subjudul (tidur, kopi, layar, scan wajah 10 detik → baterai & saran jadwal) + `Coba simulatornya` & `Lihat contoh hari`; 2 `AccentVector` tetap (`sirkadian` + `rasi-wajah`). | `1440-landing-siang.png`, `375-landing-siang.png` |
| **A7** | Teks kontrol suara latar kaku (“Hentikan brown”) | `AmbientPlayer`: `Dengung hangat` (`brown noise`) & `Hujan lembut` (`suara hujan`), tombol `Play`/`Pause` mulus (`Mulai`/`Jeda`/`Lanjut` + `suspend`/`resume`), 3 bar suara hidup GPU CSS, volume ikon dinamis + `%`. | `1440-recovery-ambient-siang.png`, `375-recovery-ambient-siang.png`, `gif-suara-latar.gif`, unit test `components.test.tsx` |

---

## 3. Tes 5 Detik (Ulang)
- **Landing `1440px` & `375px` (`1440-landing-siang.png`, `375-landing-siang.png`)**:
  - **Untuk siapa?** Langsung terbaca di H1 & keterangan: mahasiswa & pekerja digital (`kuliah dan kerjamu`).
  - **Isi apa?** Jam tidur, kopi, layar, atau scan wajah 10 detik.
  - **Dapat apa?** Baterai energi 24 jam (terlihat hidup di samping H1) + saran jadwalnya.
- **`/hari-ini` kunjungan pertama (`1440-hari-ini-kosong-siang.png`)**:
  - Langsung tampak 3 zona (`ENERGIMU` kosong + `KONDISIMU` kiri + `LAKUKAN INI` kanan), tanpa banjir teks dummy; pengguna langsung memilih `Isi hariku` atau `Pakai contoh hari`.

---

## 4. Perbaikan Putaran 1 → Putaran 2 (Temuan Nyata dari Screenshot)
1. **Instrumen ringkas belum muncul pada scroll `750px`**: disempurnakan deteksi `getBoundingClientRect().bottom <= 160` + listener scroll pasif → terverifikasi muncul penuh (`compactBarVisible: true`, `gif-instrumen-ringkas.gif`).
2. **Toast mobile masih memakai `bottom-[76px]` sisa bottom nav**: dipindah ke `inset-x-4 bottom-[calc(16px+env(safe-area-inset-bottom))]` agar tidak menutupi segmen/panggung mobile.
3. **Panggung kosong mobile meninggalkan rongga kiri**: header kosong + tokoh `Cukup` (`size={108}`) disejajarkan dalam satu baris flex sehingga panggung + segmen `Kondisimu | Lakukan ini` muat utuh di lipatan pertama `375×812`.
4. **Dua trek `AmbientPlayer` bertumpuk 2 baris di kolom 7-kol desktop**: diubah ke 2 baris bersih (`Suara latar + Volume` di atas, `grid-cols-1 sm:grid-cols-2` di bawah) sehingga `Dengung hangat` dan `Hujan lembut` berdampingan simetris.
5. **Tab mobile ke-4 (`Pengaturan`) terpotong tipis di `375px`**: padding tab dirapikan (`px-2 gap-1`) tetap ≥44px tinggi & 14px teks + `overflow-x-auto no-scrollbar`.
6. **Header `Kalimat hari ini` di kolom 5-kol terlipat 2 baris**: disederhanakan menjadi `Kalimat hari ini` + `+ Catatan  Ubah semua` satu baris utuh.
7. **Duplikasi tombol di `LAKUKAN INI` saat kosong**: dibersihkan menjadi 1 kalimat ringkas `"Isi kondisimu dulu, sarannya muncul di sini."` sesuai A5.

---

## 5. Audit `unslop`, `web-design-guidelines`, & Kinerja
- **Slop 1–20 + tambahan revisi 14 Des**: **LOLOS** — 0 hex di komponen (`HEX=0`), 0 `dangerouslySetInnerHTML`, 0 secret di `.next/static`, 0 bottom nav (`bottomNavCount=0`), 0 nomor indeks di `/hari-ini`, 0 radius wadah > 4px di komponen yang disentuh (`Sheet` 6px, checkbox 3px, legend 2px), 0 `backdrop-blur` di `LandingTopBar`, 0 tanda seru/kata hiperbolis, 0 teks `< 14px` (`minFont: 14`, `sub14: []`), 0 overflow horizontal (`375px: 0`, `360px: 0`).
- **Tokoh (DESIGN 8.4)**: Landing = 1 tokoh hero + playground; `/hari-ini` = tepat 1 tokoh di panggung (`CompactInstrumentBar` = 0 tokoh); logo header = 24px statis.
- **Kinerja (4× CPU throttle Chrome CDP)**: **`60,8 fps`** (`≥ 50 fps`), `consoleErrors: []`.
- **Uji otomatis**: `npx tsc --noEmit` (0 error), `npx vitest run` (**130/130 lulus**), `npm run lint` (0 error/warning), `npm run build` (**23/23 rute**).
