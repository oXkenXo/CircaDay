# G0 Brief — Epic E1-fix (Fondasi & Baterai — 6 Poin Review)

- **Branch**: `fe/auto-malam`
- **Halaman uji**: `/dev/baterai` (sementara, dihapus di E8)
- **Bintang (K1)**: Panggung instrumen gelap (`Stage`, 12 kolom) berisi `Battery24` (`stage-full`), `RollingNumber` 104px, dan `Character` kanvas 600 bit (`20×30`).
- **Komposisi target**:
  - `1440×900` & `1024×768`: seluruh panggung utama + label utuh `Kesiapan tidur` muat di lipatan pertama (`stageBottom ≤ innerHeight`).
  - `768×1024`: grid 8 kolom sejajar, label `Kesiapan tidur` utuh satu baris.
  - `375×812` & `360×800`: `scrollWidth === innerWidth`, penanda pil **maksimal 2 baris** (bahkan saat 4 pil aktif di mode `Gimana kalau`), label `Kesiapan tidur` tampil utuh.
- **6 Poin Perbaikan E1-fix**:
  1. Label `Kesiapan tidur` selalu utuh (`whitespace-nowrap` di desktop/tablet dan tidak dipendekkan jadi `Tidur` di mobile).
  2. Pembeda buta warna selain warna di `Battery24` & legenda: `Kehabisan` memakai arsir halus silang 135° + indikator berlian kecil di dasar sel (serta ikon serasi di legenda), `Mulai lelah` memakai garis dasar redup, `Tidur` arsir 45° — terbaca tegas walau dalam skala abu-abu / deuteranopia.
  3. Penanda garis waktu mobile maksimal 2 baris (`rowCount <= 2`) dengan pergeseran horizontal terukur (*nudge*) tanpa tabrakan, sementara garis vertikal putus-putus tetap menempel pada jam aslinya.
  4. Strip tugas di skala jam diberi interaksi klik + `aria-label` + tooltip nama tugas + item legenda `Tugas` (muncul saat ada tugas) sehingga tidak ada strip tanpa penjelasan.
  5. Pengukuran kinerja nyata di Chrome CDP (FPS & ms/frame kanvas 600 bit + CSS bit LED) serta fallback otomatis (`data-perf-mode="static-fallback"`) jika perangkat hemat daya (`hardwareConcurrency <= 2` / `saveData`) atau frame lambat (<28fps berkelanjutan).
  6. Dokumentasi transparan perubahan di luar E1 (`LandingHero.tsx` & `TodayClient.tsx` hanya hapus kelas `.hero-band-dots` yang dihapus dari `globals.css`; `profileStore.ts` untuk GPU Radial View Transition tema; `AGENTS.md`/`DESIGN.md` dari permintaan revisi aturan sebelumnya dan tidak diubah lagi mulai sesi ini).
- **Momen gerak yang diuji & direkam (GIF)**: M3/M4/M5/M6/M7/M10–M13/M18 + `prefers-reduced-motion` + simulasi skala abu-abu buta warna.
- **Aturan paling berisiko dilanggar**:
  - Penanda mobile 360px 4 pil saling menyenggol bila dipaksa 2 baris → diatasi dengan packing 2 jalur + *nudge* terukur + label ringkas `Tidur 20m`.
  - Pembeda buta warna pada sel `Kehabisan` tidak boleh membuat sel 360px (lebar ~11px) terlihat kotor → indikator berlian `4px` hanya tampil rapi di dasar sel + arsir 135° tipis.
- **Skenario uji UX**:
  1. Uji 5 detik pada mode grayscale (filter `grayscale(1)`) — apakah `Kehabisan`, `Tidur`, dan `Segar` tetap mudah dibedakan tanpa warna.
  2. Klik strip tugas pada skala jam → muncul penjelasan tugas & jamnya.
  3. Uji 360px mode `Gimana kalau` (4 pil) → cek tepat ≤ 2 baris & nol tumpuk.
  4. Ukur FPS kanvas 600 bit & CSS bit LED di Chrome CDP + verifikasi keyboard `ArrowLeft`/`Shift+ArrowLeft`/`Home`.

