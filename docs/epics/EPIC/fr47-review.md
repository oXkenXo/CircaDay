# Review G3 — PAKET B: FR-47 Dasar Ilmiah Terlihat

Tanggal: 15 Desember 2026
Media bukti (4 screenshot): `docs/epics/EPIC/fr47/`

## 1. Tabel bukti kriteria README 7

| Kriteria | Status | Bukti |
|---|---|---|
| FR-47: `/cara-kerja` menampilkan tiap faktor dengan sumbernya | Lolos | 6 artikel faktor (`#kurang-tidur` dst., CDP `anchor: true`) + sumber lengkap APA singkat; daftar pustaka 11 entri teks biasa (`pustaka: 11`) |
| FR-47: landing menautkan ke `/cara-kerja` | Lolos | Bagian "Kenapa bisa dipercaya" (7/5, `faktor: 7` baris) dengan tautan "Lihat cara kerjanya →"; kurva dua proses SVG terus bergerak pelan (`svg: true`, titik "sekarang" berjalan, berhenti offscreen/tab tersembunyi/reduced) |
| FR-47: tiap faktor di simulator punya "Kenapa?" | Lolos | `WhyButton` (HelpCircle 16px) di kalimat hari ini (bangun→kurang-tidur, layar→layar, ritme→ritme) & "Lihat detail" (kolom Kafein + penguras terbesar per jam) — popover 2 kalimat + sumber + "Selengkapnya →" `/cara-kerja#faktor`, radius 4px |
| Footer menautkan /cara-kerja | Lolos | CDP `footer: true, text: "Cara kerja"` (AppShell, semua halaman aplikasi) |
| Panggung sakelar: peragaan hanya menolkan masukan, rumus tidak diubah | Lolos | `CaraKerjaStage`: `sleepHours: target` (kurang-tidur), `caffeine: []` (kafein), `screenHours: 0` (layar), `noise/fatigue: null`, konstanta `P_sirk/P_larut = 0` (ritme, sama dengan kalibrasi admin FR-38) — `simulate()` asli tanpa sentuhan |
| Momen khas: matikan Kafein → sel meredup + sumber muncul | Lolos | CDP `sumber: true, borbely: true` (`1440-cara-kerja-faktor.png`) |
| "Yang belum kami klaim" | Lolos | `belumKlaim: true` — bobot perkiraan, bukan alat medis, PERCLOS indikatif, proksi postur kasar |
| Tanpa tokoh & tanpa vektor di halaman ini | Lolos | CDP `tokoh: 0, vectors: 0` |

## 2. Verifikasi
- `npx tsc --noEmit`: 0 error
- `npx vitest run`: 141/141 lulus
- `npm run lint`: 0 error/warning
- `npm run build`: 23/23 rute hijau (termasuk rute baru `/cara-kerja`)
- CDP: `minFont: 14`, overflow 0 (1440 & 375), radius 4px, tanpa nomor indeks, bahasa DESIGN 14 (tanpa jargon/hiperbola).
