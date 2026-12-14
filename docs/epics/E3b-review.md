# E3b Review — Landing & alur lebih informatif (kondisi → energi → tindakan)

Tanggal: 14 Des 2026 · Branch: `fe/auto-malam` · AI: [CL]

## Ruang lingkup
- Landing `/`: hero baru, "Masalahnya", "Cara kerja" (3 langkah), "Sensor di perangkatmu",
  "Bisa dipakai untuk", bagian 01–05 lama dipertahankan (jargon diganti bahasa biasa), FAQ 4 pertanyaan, CTA.
- `/hari-ini`: panduan 3 langkah + tombol "Pakai contoh hari", keterangan sensor "di perangkat",
  kartu "Lakukan sekarang" di bawah baterai.
- 4 halaman: satu kalimat "Halaman ini untuk …".
- Tidak ada perubahan engine, schema, API, middleware, env, DESIGN.md, FRONTEND.md, AGENTS.md.

## Audit 1 — web-design-guidelines (landing + /hari-ini)

| # | Temuan | Lokasi | Perbaikan |
|---|---|---|---|
| 1 | Pemisah `·` di daftar keterangan hero terbaca screen reader | `LandingHero.tsx` | `aria-hidden="true"` pada tiap `·` |
| 2 | Tombol tutup panduan icon-only | `TodayGuide.tsx` | `aria-label="Tutup panduan"` + target sentuh min 36px |
| 3 | Accordion FAQ butuh semantik expand | `LandingFaq.tsx` | `aria-expanded` + `aria-controls` + konten ber-`id` |
| 4 | Anchor `#cek-kondisi`, `#cara-pakai` menabrak sticky top bar | globals.css | Sudah ada `[id] { scroll-margin-top: 72px }` global — diverifikasi |
| 5 | Ikon dekoratif di kartu Masalahnya / Sensor / ActNowCard | 3 file baru | Semua `aria-hidden="true"`, satu set Lucide, stroke 1.75 |
| 6 | Motion elemen yang muncul | Semua komponen baru | `AnimatePresence` + `useReducedMotion` (varian reduced = tanpa animasi) |
| 7 | Judul dua bobot & nomor `.mono-slashed` | Bagian baru | Ikut pola bagian 01–05 lama |

Hasil: 7/7 temuan ditangani, tidak ada temuan tersisa.

## Audit 2 — unslop (semua teks & tampilan baru)

**Arah (5 baris):**
- Produk: simulator baterai energi 24 jam untuk mahasiswa & pekerja digital.
- Karakter: tenang, konkret, sedikit hangat.
- Dunia: instrumen ukur / panggung gelap; angka dan sel LED sebagai materi.
- Momen: baterai 24 sel LED hidup (hero & contoh di "Cara kerja"); kartu sensor bergaya panggung.
- Tanda khas: nomor indeks `.mono-slashed` + judul editorial dua bobot di semua bagian.

| # | Temuan | Lokasi | Perbaikan |
|---|---|---|---|
| 1 | Typo "baterai 24 jammu" | `LandingSensors.tsx` | → "baterai 24 jam" |
| 2 | Label dobel "Kopi terakhir sebelum jam kopi" saat action = caffeine_cutoff | `TodayClient.tsx` | Primary diubah jadi "Coba geser jam kopi terakhir" |
| 3 | Judul hero lama "Lihat kapan energimu habis" kurang menjawab "untuk siapa / isi apa" | `LandingHero.tsx` | Diganti sesuai brief: "Atur jadwal harianmu sesuai energi, bukan sebaliknya." + sub-judul 2 kalimat + 3 keterangan kecil |
| 4 | Jargon "dihitung proporsional dari konstanta mesin energi" | `page.tsx` bagian 02 | → "dihitung dari rumus yang sama untuk semua orang, lalu disesuaikan dengan profilmu" |
| 5 | Emoji / badge / glow / gradient di bagian baru | Semua file baru | Tidak ada; hanya ikon Lucide 1 warna, token DESIGN.md, tanpa hex |
| 6 | Hiperbola ("luar biasa", "optimal") & tanda seru | Semua teks baru | 0 temuan (dicek per kalimat) |
| 7 | Kartu Masalahnya 3 kolom sama besar — risiko template | `LandingStory.tsx` | Dipertahankan sesuai pola kartu berdampingan `items-stretch` (aturan AGENTS); ikon + copy konkret dari persona, bukan kalimat vague |
| 8 | Screenshot hero 1440 menangkap frame awal animasi angka (100% → 4%) | `docs/epics/E3b/landing/1440x900.png` | Bukan slop; animasi RollingNumber yang dirancang (settled 420ms) |

Hasil: 8 temuan, semuanya ditangani kecuali #7 (disengaja, sesuai rulebook) dan #8 (false positive).

## Tes 5 detik

- **Dari hero saja:** untuk siapa → "Untuk mahasiswa & pekerja digital"; isi apa → "jam tidur, kopi, waktu layar, tugas, atau scan wajah 10 detik"; dapat apa → "energi per jam, kapan mulai drop, saran jam tugas berat / kopi terakhir / istirahat". ✓ Terjawab semua dari kolom kiri hero.
- **Dari /hari-ini (setelah baterai):** kartu "Lakukan sekarang" langsung di bawah baterai berisi 1–3 tombol tindakan (mis. "Susun ulang jadwal tugas", "Sesi pemulihan 30 detik") + batas kopi hari ini. ✓ Terjawab.
- Screenshot bukti: `docs/epics/E3b/landing/{1440x900,375x812}.png`, `docs/epics/E3b/hari-ini/{1440x900,375x812}.png`.

## Hasil uji
- `npx vitest run` **127/127** (1 test diperbarui: judul hero baru).
- `npx tsc --noEmit` 0 error · `npm run lint` 0 error/warning · `npm run build` 23/23 rute.

## Keputusan / catatan
- Panduan /hari-ini memakai `useState` lazy init (bukan setState dalam effect) agar lolos aturan
  `react-hooks/set-state-in-effect`; hydration aman karena komponen hanya dirender setelah store hari terhidrasi.
- Kartu "Lakukan sekarang" tidak membuat logika baru: tindakan utama = `insight.suggestedAction`
  (tersimpan atau `fallbackInsight` lokal yang sama dipakai InsightPanel), tindakan tambahan hanya
  memetakan fitur yang sudah ada (Gimana kalau, /recovery, #jadwal).
- File utama: `src/app/page.tsx`, `src/components/landing/{LandingHero,LandingTopBar,LandingStory,LandingSensors,LandingUseCases,LandingFaq}.tsx`,
  `src/components/today/{TodayClient,TodayGuide,ActNowCard}.tsx`,
  `src/components/{recovery/RecoveryClient,history/HistoryClient,settings/SettingsClient}.tsx`,
  `src/components/components.test.tsx`.
