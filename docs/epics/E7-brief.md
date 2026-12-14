# Brief G0 — Epic E7 (`/admin` Panel Admin)

## 1. Bintang halaman
**Rel tab vertikal 3 kolom + ruang kerja 9 kolom** (tanpa `Stage` gelap, sesuai DESIGN.md 12 & FRONTEND.md 8.9): lebih padat namun satu bahasa visual (token `DESIGN.md`, judul editorial dua bobot, indeks `.mono-slashed`, `Panel` dengan motif vektor 1px).

## 2. Komposisi per breakpoint
- **1440×900 & 1024×768**:
  - Kepala halaman `Panel admin` + pita mode juri (`Mode juri: kamu bisa melihat semua, perubahan tidak disimpan.`) untuk `demo_admin`.
  - Split **3/9** (`lg:grid-cols-12`): kiri 3 kolom rel tab tegak sticky (`Konten`, `Konstanta`, `Log AI`, `Pengguna`) dengan indikator aktif meluncur (`layoutId` `SPRING_SNAP`); kanan 9 kolom area kerja.
  - **Konten (CMS)**: 4 sub-tab (`Protokol pemulihan`, `Katalog kafein`, `Skenario`, `Kartu saran`), tombol `+ Tambah`, tabel 48px dengan kolom pertama sticky + sakelar non-optimistis.
  - **Konstanta**: pratinjau `MiniBattery` skenario contoh yang berubah instan saat input angka diedit, validasi rentang Zod, tombol `Simpan konstanta` & `Kembalikan bawaan`.
  - **Log AI**: baris ringkasan angka Gabarito 22px (`SUCCESS N · FALLBACK_LOCAL M · rata-rata X ms`), filter kategori/status/cari, tabel monospace `.mono-slashed` dengan ikon `check`/`rotate-ccw`, paginasi.
  - **Pengguna**: statistik harian anonim + tabel daftar akun dengan `<select>` peran rapi.
- **768×1024, 375×812 & 360×800**: Rel tab berubah menjadi strip tab horizontal yang bisa di-scroll; setiap tabel punya pembungkus scroll horizontal sendiri dengan kolom pertama sticky (`scrollWidth === innerWidth` pada halaman utama).

## 3. Momen gerak (DESIGN 12)
- Indikator rel tab meluncur (`layoutId="admin-rail-active"`, `SPRING_SNAP`).
- Transisi halus antar tab (`AnimatePresence mode="wait"`).
- Pratinjau `MiniBattery` & angka `RollingNumber` berubah langsung di tab Konstanta.

## 4. Aturan paling berisiko dilanggar
1. Seluruh `<select>` di `AdminClient.tsx` (5 dropdown) wajib `appearance-none pl-3.5 pr-10` + `ChevronDown` Lucide di `right-3.5`.
2. Toggle `is_active` wajib tetap **non-optimistis** agar penolakan `403 READ_ONLY` akun juri langsung tampil lewat toast tanpa menipu state.
3. Tidak boleh mengubah `src/middleware.ts` atau route `/api/admin/**` (verifikasi RBAC 307 `/admin` → `/auth` tetap utuh).
4. Tidak ada `Stage` di `/admin`, tidak ada hex, tidak ada teks `< 14px`, tidak ada `dangerouslySetInnerHTML`.

## 5. Skenario uji UX (G2 & G3)
1. Akses `/admin` tanpa login → teralihkan `307` ke `/auth` (RBAC utuh).
2. Render visual keempat tab (`Konten`, `Konstanta`, `Log AI`, `Pengguna`) dengan pita `Mode juri` di `1440/1024/768/375/360` + tema malam + reduced motion; cek `overflow <= 0`, `minFont >= 14`, posisi `ChevronDown` di seluruh `<select>`, serta kolom sticky tabel di `360px`.
3. Unit test `AdminClient` di `components.test.tsx`: pita `demo_admin`, perpindahan 4 tab, ringkasan Log AI, dan `appearance-none` pada semua `<select>`.
