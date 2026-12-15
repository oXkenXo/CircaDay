# Review G3 — LANGKAH D: `/settings`, `/auth`, `/privacy`, `404`

Tanggal: 15 Desember 2026
Putaran: **2 putaran penuh** (G1 → G2 → G3 → G1 → G2 → G3)
Media bukti (~0,7 MB, 9 screenshot): `docs/epics/EPIC/langkah-d/`

## 1. Tabel bukti kepatuhan

| Aspek | Status | Bukti |
|---|---|---|
| Radius tegas 4px/2px (DESIGN 4.2) | Lolos | Audit: 0 `rounded-[5..19px]` di 4 file halaman; popover, input, tombol tema, tabel = `rounded-[4px]`; checkbox `3px` |
| Vektor kreatif 4.9 | Lolos | `/auth` → `sel-terurai` (kanan atas lanskap, luar teks); `/privacy` → `jejak-bit` (samping judul); 404 → `sel-terurai`; `/settings` → 0 vektor (`vectors: []`) |
| Tokoh hemat 8.4 | Lolos | `/settings`, `/auth`, `/privacy`: `characters: 0`. 404: **1 tokoh `Malu` 112px** (`characters: 1`) |
| Tanpa nomor indeks | Lolos | Audit `.mono-slashed`: `[]` di semua halaman (sebelumnya `01–04` di `/settings`, `01–03` di `/auth`) |
| Gerak tidak kaku (9.5) | Lolos | Tab `Masuk|Daftar` + semua kontrol bersegmen = `layoutId` + `SPRING_SNAP`; error `/auth` `AnimatePresence` height auto; pratinjau `/settings`: sel `transition-colors 200ms`, angka `RollingNumber`, catatan profil `AnimatePresence` |
| Tanpa eyebrow | Lolos | Eyebrow "Transparansi data" dihapus; judul berdiri sendiri |
| Interaksi live (K8) | Lolos | CDP klik token `tengah` → `Malam`: pratinjau **20% → 22%** + catatan profil muncul (`gif-settings-live.png`); toast toast kecil dihapus |
| Fungsi PRD utuh | Lolos | 141/141 test (termasuk uji `AccountPanel` `demo_admin` 0 input, sheet sandi, hapus `HAPUS`); `applyThemeToDocument` radial tak disentuh |
| Audit statis | Lolos | `HEX=0`, `DHTML=0`, `minFont: 14`, overflow `0` di 1440/375 (`scrollW === innerW` di 375) |
| SensorFlowStage reuse | Lolos | `/privacy` mengimpor `@/components/landing/SensorFlowStage` (satu versi, tidak diduplikasi), terus bergerak dengan jeda offscreen |

## 2. Audit skill (unslop & web-design-guidelines, ringkas)

Temuan putaran 1 → diperbaiki di putaran 2:
1. Toast mikro tiap ganti token popover ("Tipe ritme diperbarui.") = gerak/berisik tanpa nilai → dihapus (hasil langsung terlihat di pratinjau).
2. Radius sisa `10px`/`12px`/`8px` di input & ikon mata `AccountPanel`/`AuthClient` → semua `4px`.
3. Track pratinjau `/settings` masih `rounded-[10px]` → `4px` (sel tetap `2px`).
4. `miniBattery` import mati di `SettingsClient` → dihapus.
5. Kalimat hero `/settings` menyebut "di samping" yang salah di mobile → diganti "panel gelap".
6. Tombol "Hapus semua data" berbentuk pil padahal tombol berbahaya di wadah → di-*override* `rounded-[4px]` (bentuk tegas, tetap crimson).

Sisa yang disengaja (bukan temuan): tab `Masuk|Daftar` tetap pil (kontrol bersegmen, DESIGN 4.2); panel kiri `/auth` pakai `band` (pemisah 4.8).

## 3. Verifikasi G4

- `npx tsc --noEmit`: 0 error
- `npx vitest run`: **141/141 lulus**
- `npm run lint`: 0 error/warning
- `npm run build`: 23/23 rute hijau
- CDP Putaran 2: `consoleErrors: []` di 8 kombinasi halaman×viewport×tema; `minFont: 14`; `hex: 0`; vektor & tokoh sesuai peta 4.9/8.4.
