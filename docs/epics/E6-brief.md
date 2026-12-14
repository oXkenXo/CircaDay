# Brief G0 — Epic E6 (`/auth`, `/settings`, `/privacy`)

## 1. Bintang halaman
- **`/auth`**: Split **6/6** — panel kiri lanskap bukit satu hue + **`Character` 160px** bereaksi (`Malu` menutup mata saat input kata sandi difokus, membuka mata saat `"Tampilkan sandi"` aktif); panel kanan form Masuk/Daftar (`SegmentedControl`) + `"Masuk sebagai juri"`.
- **`/settings`**: Kolom lompat sticky 3/12 + **Kalimat profil interaktif** (`ValueToken` + simpan otomatis) bersanding dengan **pratinjau panggung live** (simulasi hari contoh yang langsung berubah saat tipe ritme / sensitivitas kafein / target tidur diubah) + transisi tema GPU Radial Clip-Path.
- **`/privacy`**: Daftar isi sticky 3/12 + kolom bacaan 680px berisi `PrivacyDiagram`, tabel aliran data, dan kontrol hapus data.

## 2. Komposisi per breakpoint
- **1440×900 & 1024×768**: `/auth` 6/6 terpusat `min-h-[calc(100svh-64px)]`; `/settings` 3/9 dengan daftar lompat sticky kiri; `/privacy` 3/9 dengan TOC sticky kiri & bacaan 680px.
- **768×1024**: Bertumpuk rapi 1 kolom dengan tokoh compact di `/auth` dan tab lompat horizontal di `/settings` & `/privacy`.
- **375×812 & 360×800**: 1 kolom penuh tanpa scroll horizontal (`scrollWidth === innerWidth`), seluruh input `h-12`, target sentuh ≥ 44px.

## 3. Momen gerak (DESIGN 12)
- `/auth`: `Character` berubah ke `Malu` saat fokus kata sandi, membuka mata saat `Tampilkan sandi` diklik, `SegmentedControl` `Masuk`/`Daftar` `layoutId`.
- `/settings`: mengubah `ValueToken` pada Kalimat profil langsung menggeser pratinjau `MiniBattery` + angka `RollingNumber`; mengganti tema `Siang`/`Malam` memicu GPU Radial View Transition 520ms.

## 4. Aturan paling berisiko dilanggar
1. Test unit existing `AccountPanel` di `src/components/components.test.tsx`: (a) `demo_admin` harus memiliki **0 `<input>`** di DOM dan teks `"Akun ini dipakai bersama oleh semua juri"` + tombol `"Keluar"`; (b) tamu bisa klik `"Isi"` → isi `"Nama panggilan"` → submit → klik `"Ubah"` → batal dengan `Escape`.
2. Hapus `tracking-widest` di `AccountPanel.tsx:556`.
3. Tidak ada hex, tidak ada teks `< 14px`, tidak ada `dangerouslySetInnerHTML`.

## 5. Skenario uji UX (G2 & G3)
1. `/auth` 1440/1024/768/375/360 + fokus kata sandi (verifikasi tokoh `Malu`) + mode malam.
2. `/settings` 1440/1024/768/375/360 + klik `ValueToken` Kalimat profil (verifikasi pratinjau berubah live) + klik tombol Tema Malam.
3. `/privacy` 1440/360: TOC sticky, diagram privasi, tabel tanpa overflow halaman.
