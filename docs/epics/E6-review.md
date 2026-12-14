# Review G3 — Epic E6 (`/auth`, `/settings`, `/privacy`)

Tanggal: 2026-12-14 · Branch: `fe/auto-malam` · Media bukti: `docs/epics/E6/` (**0,83 MB**, 10 PNG + 1 GIF + `report.json`).
Pengujian otomatis: `npx vitest run` **127/127** (termasuk kedua uji `AccountPanel`), `npx tsc --noEmit` 0 error, `npm run lint` 0 error/warning, `npm run build` 23/23 route, `consoleErrors: []`.

---

## 1. Tabel Bukti K1–K10 & Komposisi `/auth`, `/settings`, `/privacy`

| Kode | Kriteria | Status | Bukti |
|---|---|---|---|
| K1 | `/auth` 6/6 split: lanskap bukit + tokoh 160px kiri, panel form Masuk/Daftar + Masuk sebagai juri kanan | Lolos | `AuthClient.tsx:222–385`, `auth-1440.png`, `auth-360.png` |
| K2 | Momen khas `/auth`: tokoh menutup mata (`Malu`) saat input kata sandi difokus & membuka mata saat `"Tampilkan sandi"` | Lolos | `AuthClient.tsx:212–220`, `auth-1440-malu.png`, `motion-auth-malu.gif` |
| K3 | `/settings` 3/12 daftar lompat sticky kiri (`border-l-2` pada tautan aktif, bukan kotak) | Lolos | `SettingsClient.tsx:203–226`, `settings-1440.png` |
| K4 | `/settings` bintang Kalimat profil (`ValueToken` simpan otomatis) + pratinjau `Stage` 24 sel LED live sejajar impas | Lolos | `SettingsClient.tsx:232–466`, `settings-1440.png`, `settings-1440-popover.png` |
| K5 | Transisi tema Siang ↔ Malam di `/settings` memakai GPU Radial Clip-Path View Transition (`applyThemeToDocument` + `flushSync`) | Lolos | `SettingsClient.tsx:101–116`, `settings-1440-malam.png` |
| K6 | `AccountPanel` 8.6.1 mempertahankan 0 `<input>` pada akun juri `demo_admin` dan edit nama tamu + `Escape` | Lolos | `components.test.tsx` lulus 2/2 uji `AccountPanel` |
| K7 | Tombol `"Hapus semua data"` terpisah di paling bawah + dialog konfirmasi `HAPUS` | Lolos | `SettingsClient.tsx:585–660`, `settings-1440-full.png` |
| K8 | `/privacy` 3/12 daftar isi sticky + bacaan `max-w-[64ch]` + `PrivacyDiagram` + tabel aliran data | Lolos | `src/app/privacy/page.tsx`, `privacy-1440.png`, `privacy-360.png` |
| K9 | Pembatas `SectionDivider` konsisten + judul dua bobot + indeks `.mono-slashed` | Lolos | `settings-1440.png`, `privacy-1440.png`, `auth-1440.png` |
| K10 | Bebas overflow mobile `360px` & bebas teks `< 14px` di ketiga halaman | Lolos | `report.json` `overflow <= 0` & `minFont: 14` di seluruh 6 pemeriksaan |

## 2. Anti-Slop (1–20), UI (1–10), Tipografi (1–10), & Aksesibilitas (A1–A12)

- **Anti-slop**: 0 hex, 0 `dangerouslySetInnerHTML`, 0 `tracking-widest` (dihapus dari `AccountPanel.tsx:556`), 0 teks `< 14px`, 0 console error, tanpa tanda seru/kata hiperbolis.
- **Aksesibilitas**: `<main id="isi">` terpasang pada `/auth`, `aria-pressed` pada semua kontrol segmen & tombol tampilkan sandi, `aria-label` pada pratinjau baterai 24 sel & daftar lompat, fokus otomatis pada pesan error, target sentuh 40–48px pada tombol ikon mata.

---

## 3. Sepuluh Kelemahan Putaran 1 & Perbaikan Putaran 2 (6/10 Diperbaiki)

1. **[Diperbaiki — Kritis]** Kelas `.hit` (`position: relative`) mengalahkan `absolute` pada tombol ikon mata kata sandi di `AuthClient.tsx` & `AccountPanel.tsx`, membuat ikon mata jatuh ke pojok kiri bawah di luar input → diganti `absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10` di kedua komponen (`auth-1440.png`).
2. **[Diperbaiki — Kritis]** Di Putaran 2a, sel pratinjau `Stage` di `/settings` memakai `.cell-sheen` tanpa `relative overflow-hidden` sehingga lapisan bit menutupi seluruh kartu → ditambahkan `relative overflow-hidden` per sel, hasil jernih tajam (`settings-1440.png`, `settings-360.png`).
3. **[Diperbaiki]** `/auth` tidak dibungkus `<main id="isi">` sehingga pembaca layar kehilangan landmark utama → diubah dari `<div>` menjadi `<main id="isi">`.
4. **[Diperbaiki]** `SegmentedControl` `Masuk`/`Daftar` di `/auth` diberi `w-full` padahal pil di dalamnya rata kiri sehingga menyisakan ruang kosong kanan → dibungkus `self-start` proporsional (`auth-1440.png`).
5. **[Diperbaiki]** `PrivacyDiagram` di `/privacy` terlalu sempit pada wadah `680px` → wadah kolom bacaan diperlebar ke `820px` untuk diagram sambil mempertahankan `max-w-[64ch]` pada paragraf (`privacy-1440.png`).
6. **[Diperbaiki]** Panel `02 AI dan privasi` ke bawah di `/settings` lebih sempit (`680px`) dibanding lebar gabungan `01 Profil tubuh + Pratinjau` di atasnya → diselaraskan penuh selebar kolom `9/12` agar tepi kanan sejajar impas (`settings-1440.png`).
7. **[Tercatat untuk review besok]** Pada `/settings`, deteksi `IntersectionObserver` untuk memindahkan garis aktif daftar lompat sticky saat scroll otomatis bisa ditambahkan di polesan E8 (saat ini aktif saat klik tautan).
8. **[Tercatat untuk review besok]** Pengujian login & ubah kata sandi nyata ke Supabase Auth dilakukan setelah `.env.local` terisi.
9. **[Tercatat untuk review besok]** Pada `/settings`, `AccountPanel` memakai judul `Akun` polos dari E1; memberi indeks `04`/`05` `.mono-slashed` bisa diselaraskan di E8 sambil menjaga kedua unit test hijau.
10. **[Tercatat untuk review besok]** Pada `/privacy`, animasi sekali gambar garis diagram (`stroke-dashoffset`) bersifat opsional ringan dan bisa ditambahkan di E8.
