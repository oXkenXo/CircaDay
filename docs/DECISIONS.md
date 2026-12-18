# DECISIONS — catatan keputusan teknis

PRD v2.1 dibekukan. Setiap keputusan/perubahan setelahnya dicatat di sini (terbaru di atas).
Format: tanggal · keputusan · alasan · dampak.

---

### 2026-12-18 · Tur Betra aktif otomatis untuk semua pengguna baru (tamu/guest & pendaftar) + pemicu langsung di `/hari-ini`
- **Keputusan**:
  1. Memperluas cakupan otomatis Tur Betra (`tourStore.ts`, `TodayClient.tsx`) agar tampil 1× untuk **semua pengunjung baru** — baik tamu/guest (setelah menyelesaikan atau melewati 3 pertanyaan onboarding, maupun lewat "Lihat contoh hari") maupun pendaftar akun baru — setelah rehidrasi `tourStore` selesai (`hydrated`), dengan jeda cepat `700ms`.
  2. Menambahkan `reset()` pada `useTourStore` dan memanggilnya di aksi **"Hapus semua data"** (`SettingsClient.tsx`) agar tamu yang mereset perangkat kembali mendapat Tur Betra.
  3. Menambahkan tombol teks ringkas **"Tur Betra"** (`HelpCircle` 16px, target sentuh ≥ 44px di mobile) di subheader `/hari-ini` agar siapa pun bisa memutar ulang panduan langsung tanpa harus membuka `/settings`.
- **Alasan**: Permintaan pemilik proyek agar tamu/pengguna baru (termasuk juri yang langsung mencoba tanpa registrasi) langsung dibimbing Betra, tidak hanya saat registrasi akun.
- **Dampak**: Memperluas keputusan Tur Betra 15 Des; `tourStore.test.ts` bertambah 1 tes (`reset()`).

---

### 2026-12-18 · Hapus tombol 1-klik "Masuk sebagai juri" dari halaman `/auth`
- **Keputusan**: Menghapus tombol publik `"Masuk sebagai juri"` (pratinjau admin 1-klik) dari `src/components/auth/AuthClient.tsx` serta memperbarui `README.md` agar juri masuk memakai email & kata sandi dari formulir pengumpulan. Endpoint `POST /api/auth/demo` dan akun `demo_admin` di server tidak dihapus.
- **Alasan**: Permintaan pemilik proyek — menampilkan tombol akses admin secara terbuka di halaman login publik terasa janggal pada produk rilis.
- **Dampak**: Penyimpangan terkendali dari FR-04 (hanya tombol publik di `/auth` yang dilepas); login akun juri (`demo_admin`) dan developer (`admin`) berjalan lewat form email + kata sandi standar di `/auth`.

---

### 2026-12-18 · Hapus paksa `vertexai: true` untuk key `AQ.`, nonaktifkan *thinking mode* 2.5 Flash, & `ai_timeout_ms = 12000`
- **Keputusan**:
  1. Menghapus kondisi `...(apiKey.startsWith("AQ.") ? { vertexai: true } : {})` di `src/lib/ai/gemini.ts` sehingga seluruh kunci Google AI Studio (termasuk format baru berawalan `AQ.`) langsung memanggil Gemini Developer API, bukan Vertex AI (`aiplatform.googleapis.com`).
  2. Menambahkan `thinkingConfig: { thinkingBudget: 0 }` khusus untuk model `gemini-2.5-flash*`, mencatat kode status error non-sensitif ke `console.error` server saat gagal, serta menaikkan nilai bawaan `ai_timeout_ms` dari `5000` ms menjadi `12000` ms di `src/lib/server/config.ts` dan seed `tools/build_schema.py` → `supabase/schema.sql`.
- **Alasan**: Uji langsung API membuktikan kunci Google AI Studio berawalan `AQ.` ditolak `403 SERVICE_DISABLED` saat dipaksa ke `vertexai: true`, tetapi berhasil membalas JSON terstruktur dengan `gemini-3.5-flash-lite` lewat Gemini Developer API standar (sementara `gemini-2.5-flash-lite` mengembalikan `404 NOT_FOUND` untuk akun baru).
- **Dampak**: AI Gemini (`ai.insight`, `ai.schedule`, `ai.weekly_pattern`) aktif kembali di produksi memakai `GEMINI_MODEL=gemini-3.5-flash-lite` dan key AI Studio `AQ.`/`AIza...`; rumus energi dan kontrak API tidak berubah.

---

### 2026-12-18 · README menjadi dokumen juri; PRD pindah ke `docs/PRD.md`
- **Keputusan**: Memindahkan PRD v2.1 dari `README.md` ke `docs/PRD.md` (dengan 9 tautan relatif disesuaikan), memperbarui rujukan di `AGENTS.md`, `FRONTEND.md`, `BACKEND.md`, dan `DESIGN.md` (menambahkan catatan `Rujukan lama 'README §x' di kode/dokumen = docs/PRD.md §x.` di `AGENTS.md`), lalu mengganti `README.md` root menjadi dokumen juri Techcomfest 2027 beserta aset tangkapan layar aktual di `docs/media/` dan naskah video demo di `docs/VIDEO-SCRIPT.md`.
- **Alasan**: Halaman depan repositori perlu langsung ramah bagi juri kompetisi (ringkas, bisa diuji dalam 1 menit, lengkap dengan diagram alur, bukti uji, dan skenario 3–4 menit sesuai aplikasi nyata pasca-freeze), sementara PRD v2.1 tetap tersimpan utuh sebagai rujukan otoritas di `docs/PRD.md`.
- **Dampak**: Seluruh dokumen panduan merujuk ke `docs/PRD.md`; komentar lama di kode tidak diubah satu per satu; fitur yang sudah dicabut (Mode kerja, tombol Mode demo di header) tidak ditulis sebagai fitur aktif di `README.md` maupun `docs/VIDEO-SCRIPT.md`.

---

### 2026-12-18 · Desain ulang `/auth` beranimasi dengan panggung Betra reaktif (`FRONTEND.md` 8.8)
- **Keputusan**: Mengubah halaman `/auth` (`src/components/auth/AuthClient.tsx`) menjadi split `6/6` dengan satu panggung gelap (`Stage`) berisi tepat 1 tokoh Betra (`Character` 600-bit) yang bereaksi langsung terhadap interaksi form (`Malu` saat fokus sandi tersembunyi, `Kaget` saat sandi ditampilkan, `Berpikir` saat mengirim, `Lega` saat siap 100%, `Lelah` + goyang halus saat gagal) dilengkapi meter kesiapan 12 sel, bilah fokus GPU pada input, serta indikator kekuatan sandi live 4-bar pada mode Daftar.
- **Alasan**: Permintaan pengguna untuk memperbagus halaman login/register yang sebelumnya statis dengan animasi interaktif mengikuti referensi split-screen auth modern & momen khas `FRONTEND.md` §8.8, tetap memakai 100% token `DESIGN.md` dan maks 1 tokoh per halaman.
- **Dampak**: Mengaktifkan kembali tokoh Betra tunggal di `/auth` (menggantikan aturan tanpa-tokoh `/auth` sebelumnya); alur login, daftar, sinkronisasi tamu, dan akses 1-klik "Masuk sebagai juri" tetap utuh.

### 2026-12-18 · Lapisan gerak scroll: GSAP + ScrollTrigger (judul per kata), Lenis smooth scroll, & Motion kartu (60Hz/120Hz/HP)
- **Keputusan**: Menambahkan `gsap` (dengan `ScrollTrigger`) untuk animasi judul muncul per kata (`ScrollWordReveal`), `lenis` untuk smooth scroll global (`SmoothScrollProvider` disinkronkan ke `gsap.ticker` dengan `lagSmoothing(0)` dan `syncTouch: false`), serta animasi masuk `whileInView` + hover pointer-halus (`useCanHover`) berbasis `motion/react` pada `Panel`, `Stage`, dan kartu FAQ.
- **Alasan**: Membuat transisi scroll terasa hidup dan responsif baik di laptop 60Hz, layar 120Hz/ProMotion, maupun ponsel sentuh (tanpa lag sentuhan atau sticky hover), sambil tetap menghormati `prefers-reduced-motion` dan penguncian scroll modal/tur.
- **Dampak**: Ketergantungan baru `gsap` & `lenis` di `package.json`; seluruh judul landing & zona `/hari-ini` tampil per kata saat di-scroll, semua `Panel`/`Stage` meluncur masuk halus saat terlihat.

### 2026-12-18 · Lapisan Bit (`BitField`, `BitDivider`, `ScanSweep`, `BitConstellation`) sebagai bahasa ambient turunan LED
- **Keputusan**:
  1. Menambah modul tunggal `src/components/ambient/` (`BitField`, `BitDivider`, `ScanSweep`, `BitConstellation`), utilitas murni deterministik `src/lib/ambient.ts` (+ 7 unit test Vitest), dan hook satu sumber zona energi sekarang `src/lib/hooks/useLiveAmbientZone.ts`.
  2. Merevisi larangan "motif di dalam kartu" pada `DESIGN.md` §4.7/§4.9 dengan menambahkan **§4.10 Lapisan Bit**: tekstur matriks bit LED turunan langsung baterai 24 sel diizinkan secara opt-in (`<Panel ambient=...>`), sedangkan motif vektor dekoratif lain tetap dilarang.
  3. Sebagian kartu membawa data nyata: **Kalimat hari ini** (`progress` bangun→sekarang dengan ujung berkedip), **Kopi hari ini** (`decay` 12 kolom dari `caffeineAt` engine sekarang→tidur), **Jadwal tugas** & **Pengingat** (`ticks` pada jam aktif, tugas berat lebih terang). Panggung gelap mendapat `ScanSweep` 1px puncak opacity `0,12` tiap ±9 detik (di-mask dari angka utama). Pemisah halaman panjang memakai `BitDivider` (24 sel mini menyala sekali saat masuk viewport, maks 3/halaman). Ruang kosong hero landing, `/history` kosong, dan `404` memadukan `BitConstellation` mengambang di atas `EnergySplash`.
  4. **Batasan keras**: dilarang di `/admin`, sheet/modal, toast, popover, dan input form; warna 100% token (`--cell-*`, `--ink-3`) tanpa hex; titik dasar memakai CSS `radial-gradient` + mask memudarkan area teks; bit `idle` maks 8 elemen absolut per kartu; efek kursor hanya `@media (hover: hover) and (pointer: fine)` via `rAF`; semua gerak berhenti di luar viewport (`IntersectionObserver`), tab tersembunyi, dan `prefers-reduced-motion`.
- **Alasan**: Latar kartu dan pemisah sebelumnya terasa sepi (hanya beda warna datar); menurunkan tekstur langsung dari matriks LED baterai 24 sel — dan mengisi sebagian kartu dengan data mesin nyata — menyatukan seluruh aplikasi sebagai satu perangkat hidup tanpa jatuh ke dekorasi generik/slop.
- **Dampak**: Performa tetap ringan (tanpa dependensi baru, tanpa `canvas` rAF per kartu, hanya CSS `opacity`/`transform` GPU, tanpa CLS maupun hydration mismatch). Diperbarui di `DESIGN.md` §4.7–§4.10, `globals.css`, `Panel.tsx`, `Stage.tsx`, `LandingHero.tsx`, `page.tsx`, `TodayClient.tsx`, `RecoveryClient.tsx`, `HistoryClient.tsx`, `SettingsClient.tsx`, dan `not-found.tsx`.

---

### 2026-12-18 · Paket umpan balik pengguna pra-code freeze (P0-1 s.d. P2 + keputusan DITOLAK)
- **Keputusan**:
  1. **P0-1 Pergantian hari aktif & interpolasi lewat tengah malam**: Memperbaiki `energyAtClock` (`src/lib/liveEnergy.ts`) memakai jam relatif terhadap jam bangun (`rel = (clock - wake + 24) % 24`) sehingga jam lewat tengah malam (`23.50 → 00.10 → 00.30 → 01.00`) menurun monoton dan tidak lagi melompat ke fase tidur pagi (~77% Segar). Menambah `activeDayIsoWib` (`src/lib/format.ts`) & `useActiveDayIsoWib` (`src/lib/hooks/useClientClock.ts`) agar hari aktif tidak berganti tepat `00.00` saat pengguna belum tidur — berganti setelah jam bangun log kemarin dilewati (atau paling cepat `04.00 WIB` bila belum ada log).
  2. **P0-2 Bar navigasi bawah HP (`< 768px`)**: Memindahkan 4 tab utama (`Hari ini`, `Pemulihan`, `Riwayat`, `Pengaturan`) di `< 768px` ke bar bawah tetap `h-16` (64px + `safe-area-inset-bottom`, target ≥ 48px, indikator meluncur `layoutId`). Header atas HP diringkas menjadi logo + tema + akun. Toast & panel debug memakai offset `--bottom-nav-offset`. (Mencabut sebagian keputusan 14 Des "navigasi selalu di atas" khusus mobile berdasarkan uji tangan nyata.)
  3. **P0-3 Matikan ViewTransition halaman di HP (penyimpangan dari DESIGN 9.6)**: Di `< 768px` ATAU `(pointer: coarse)` ATAU `prefers-reduced-motion`, `<ViewTransition>` antar halaman dimatikan lewat `SafeViewTransition`/`PageTransition` + media query CSS agar navigasi mobile polos dan bebas artefak mobile web. Desktop tetap memakai `<ViewTransition>`.
  4. **P1-1 Satu angka utama + "Siap tidur nyenyak"**: Panggung `/hari-ini` menampilkan satu angka utama besar (energi **Sekarang** saat terjaga, atau **Saat tidur nanti** saat simulasi/perencanaan) dan satu angka sekunder ≤ 40% ukurannya (`20–22px`) dipisah garis tegas. Label `"Kesiapan tidur"` diganti menjadi `"Siap tidur nyenyak: XX/100"` dengan popover penjelasan satu kalimat.
  5. **P1-2 Aturan tidur lebih jujur (rumus Python → fixture → TS)**: Menambah `caffeine_min_lead_h = 8` pada `DEFAULTS` (`tools/engine_reference.py`) & `DEFAULT_CONSTANTS` (`src/lib/engine/engine.ts`) sehingga `caffeineCutoff = min(hasil waktu paruh, bedTime − 8 jam)` (berbasis temuan Drake, Roehrs, Shambroom, & Roth 2013, *Journal of Clinical Sleep Medicine* 9(11):1195–1200, di mana kafein 6 jam sebelum tidur masih memangkas durasi tidur > 1 jam). Menambah peringatan jeda layar `< 1 jam` di `TodaySentencePanel`, chip utang tidur `≥ 1 jam` + saran di `/hari-ini`, serta akumulasi utang tidur 7 hari di `/history`.
  6. **P1-3 Bonus sesi 30 detik realistis**: Menurunkan `energy_boost` protokol 30 detik ke `2–3%` (leher `2`, mata `2`, napas `3`, regangkan `3`) di `fallback.ts`, `schema.template.sql` → `schema.sql`, dan normalisasi `cmsStore.ts`.
  7. **P1-4 Keterbacaan & sentuhan**: Mempertegas `ValueToken` (latar `band` + border + ikon `ChevronDown` + target sentuh `.hit` ≥ 44px) dan tombol `"Isi"`/`"Ubah"` di `AccountPanel` (`variant="secondary"`, `h-11`), menyeragamkan hierarki tombol (satu primer filled per layar/zona), menaikkan kontras `--ink-2` (`#3A5048` siang / `#A6B6B0` malam, ≥ 6.9:1) & `--on-stage-2` (`#B2C2BC`), serta mempertegas lompatan luminans zona (`Segar 59% > Cukup 20% > Lelah 6%`, `Kehabisan` crimson + pola + belah ketupat).
  8. **P2 Sisa teks & riwayat `< 3` hari**: Menghapus istilah `"panel gelap"` di `/settings`; saat riwayat memiliki 1–2 hari, `/history` menampilkan hari yang ada + bayangan tipis hari berikutnya (`Besok`/`Lusa`) + kartu *"Riwayatmu terisi setiap hari. Kembali besok untuk melihat polanya."*
  9. **DITOLAK (tidak dikerjakan)**:
     - *Grafik kortisol / hormon tidur "pakai ML"*: tidak ada data biomarker nyata dan berisiko klaim medis (melanggar FR-43); dicatat sebagai P2/masa depan bila ada integrasi perangkat medis tervalidasi.
     - *Migrasi penuh ke Material Design*: identitas visual "Panggung Instrumen" CircaDay tetap dipertahankan; hanya prinsip ergonominya (bar bawah HP, hierarki tombol, target sentuh ≥ 44–48px, kontras AA+) yang diadopsi.
- **Alasan**: Menjawab langsung temuan uji coba pengguna nyata pada jam larut (`23.50 → 01.00`), kenyamanan jempol di HP, kejujuran angka tidur/kafein, dan keterbacaan visual sebelum code freeze 18 Des 12.00 WIB.
- **Dampak**: Seluruh tes engine, fixture Python, Vitest, lint, dan build tetap hijau; tidak melanggar pagar non-medis maupun privasi lokal.

---

### 2026-12-18 · Kalibrasi deteksi lirik mata `rec-2` (`eyeLookUp` / horizontal / `eyeBlink`) & tombol kirim catatan AI di `/hari-ini`
- **Keputusan**:
  1. **Kalibrasi `eyeLookUp` (`src/lib/sensors/recoveryVerify.ts`, `src/lib/cms/fallback.ts`, `supabase/schema.template.sql`)**: Menurunkan ambang efektif `eyeLookUp` menjadi maks `0,22` (`EYE_LOOK_UP_CALIBRATED_MAX_MIN = 0.22`), dengan syarat `upAvg > downAvg + 0.06` dan `blinkAvg < 0.6` (menolak tatapan lurus, melihat ke bawah, dan mata terpejam/berkedip), serta toleransi asimetri satu mata (kacamata/sudut) dan sedikit mendongak (`pitchDeg <= -10` + `upAvg >= 0.143`). Turut menyetel batas efektif `eyeLookOut`/`eyeLookIn` maks `0,38` dan `eyeBlink` maks `0,55` (wajib kedua mata tertutup `>= 0,75 × min`). Pembatasan di `recoveryVerify.ts` memastikan DB Supabase lama yang masih menyimpan `min: 0.5` langsung ikut terkalibrasi tanpa menunggu migrasi ulang. Menambah readout `eyeLookUp` di `DebugPanel` (`?debug=1`) dan petunjuk arah spesifik di `RecoveryClient.tsx`.
  2. **Alur kirim catatan ke AI (`TodaySentencePanel.tsx`, `TodayClient.tsx`, `InsightPanel.tsx`)**: Ketika `includeJournalInAi` aktif di `/settings`, kotak catatan di `/hari-ini` menampilkan status `"Izin aktif — catatan ini ikut dikirim saat meminta saran AI."` beserta tombol **`Kirim ke saran AI`** (plus pintasan `Ctrl/Cmd+Enter`) yang membaca state store terbaru, melewati cache (`bypassCache = true`), membuka detail `InsightPanel`, dan menampilkan toast umpan balik jujur (`ai` vs `fallback`). Saat nonaktif, keterangan menampilkan tautan langsung ke `/settings#ai-privasi`.
- **Alasan**: (1) Pada webcam laptop/HP di atas layar, skor MediaPipe `eyeLookUp` saat melirik ke atas secara alami hanya berkisar `0,20–0,42` sehingga ambang `0,50` sering gagal mendeteksi; (2) Kotak catatan sebelumnya tidak punya tombol kirim dan selalu menampilkan teks statis seolah izin Pengaturan belum aktif.
- **Dampak**: `recoveryVerify.ts`, `fallback.ts`, `schema.template.sql`/`schema.sql`, `RecoveryClient.tsx`, `DebugPanel.tsx`, `statusStore.ts`, `TodaySentencePanel.tsx`, `TodayClient.tsx`, `InsightPanel.tsx`, + 3 unit test baru (`229/229` Vitest hijau).

---

### 2026-12-17 · Poles UI/UX Final Pra-Code Freeze (Mobile-first, Kontras WCAG AA 100%, CLS & Konsistensi Skala)
- **Keputusan**:
  1. **Mobile-first & iOS**: Menaikkan ukuran font seluruh `<input>`, `<select>`, dan `<textarea>` publik ke `text-[16px] sm:text-[15px]` untuk mencegah auto-zoom iOS Safari; merapikan bilah navigasi mobile `< 380px` agar 4 tab (`Hari ini`, `Pemulihan`, `Riwayat`, `Pengaturan`) muat utuh tanpa terpotong; memindahkan form `/auth` (`order-1 lg:order-2`) di atas panel informasi pada mobile agar tombol **Masuk sebagai juri** langsung tampil di atas lipatan 375×667; menyamakan target sentuh ≥ 44px (`AppShell` logo, `Lihat detail`, `AmbientPlayer`, `Kembali ke hari ini`, `#sw-journal-ai`, `ValueToken`).
  2. **Above-the-fold & CLS**: Merapatkan padding vertikal hero desktop (`1280×720`) agar 3 langkah alur tampil utuh di atas lipatan; menambah tinggi cadangan `min-h-[82svh]` (`StageLoadingSkeleton`) dan `min-h-[520px] sm:min-h-[420px]` pada panggung `/hari-ini` agar footer tidak melompat saat hidrasi.
  3. **Aksesibilitas 100% & Konsistensi Sistem**: Menambah `aria-label` pada sakelar `#sw-journal-ai` di `/settings`; menaikkan kontras teks `LandingTrust` (`text-stage-cukup` → `text-stage-segar`), `OnboardingPreviewBattery` (`text-on-stage-2/80` → `text-on-stage-2`), dan `CharacterPlayground` (`text-on-stage-2/90` → `text-on-stage-2`) agar lolos WCAG AA 4.5:1 di kedua tema; menyeragamkan skala font non-standar (`21/26/30/34/36/52px`) ke skala DESIGN (`20/28/32/48px`); mengganti `min-h-screen` → `min-h-[100svh]` di landing serta menghapus tanda seru & `transition-all` di `BetraTour.tsx`.
- **Alasan**: Audit dua putaran berbasis skill `impeccable`, `ui-ux-pro-max`, `web-design-guidelines`, `unslop`, gladi demo juri (README §12.2), dan Lighthouse mobile menemukan beberapa titik potong mobile, input < 16px, 2 temuan kontras AA, dan CLS footer `/hari-ini`.
- **Dampak**: Perubahan kecil dan aman di 18 komponen; tanpa mengubah rumus engine, alur API, atau menambah dependensi. Laporan lengkap + bukti sebelum/sesudah tersimpan di `docs/epics/UIUX-final/README.md`.

---

### 2026-12-17 · Percikan energi (`EnergySplash`) menggantikan sebagian vektor garis kaku di ruang sepi
- **Keputusan**:
  1. Menambah generator murni deterministik `splashPath(seed, points=7, wobble)` & `splashDrops(seed)` di `src/lib/splash.ts` (kurva kubik Catmull-Rom tertutup + 1–3 tetes kecil terlepas) dan komponen `src/components/ui/EnergySplash.tsx`.
  2. Warna 100% memakai token zona (`--cell-segar`, `--cell-cukup`, `--cell-lelah`, `--cell-habis`) dengan `--splash-opacity` 0,12 (Siang) / 0,15 (Malam) dan `filter: none` (tanpa blur berat, tanpa gradasi pelangi, tanpa hex). Gerak GPU 14–15 detik (`.cd-splash-body`, `.cd-splash-drop`) berhenti otomatis di luar viewport (`IntersectionObserver`), saat tab tersembunyi, dan saat `prefers-reduced-motion`.
  3. Penempatan menggantikan vektor garis sebelumnya agar total aksen per halaman tetap ≤ 2 (≤ 1 & lebar ≤ 60% layar di `< 768px`): Landing hero (`segar`, kanan atas luar panggung) + band fitur `#dapat` (`cukup`, kiri bawah `≥ 768px`), `/history` kosong (`lelah`, luar panggung belakang ilustrasi), `404` (`habis`, di belakang tokoh Malu), `/recovery` layar selesai (zona energi baru, masuk sekali `scale 0.9 → 1` 400ms lalu bergerak pelan). `/auth` tetap mempertahankan `sel-terurai` di puncak bukit lanskap; `/hari-ini`, `/settings`, `/privacy`, `/admin` tanpa aksen.
- **Alasan**: Garis vektor tipis sebelumnya masih terasa kaku dan terlalu mirip coretan teknis; bentuk cair yang lahir langsung dari air di dalam baterai Betra menghidupkan ruang sepi secara organik namun tetap kohesif dengan identitas CircaDay.
- **Batasan**: Blob generik/lingkaran dekoratif tanpa asal-usul, gradasi ungu-biru, blur/glow berat, dan penempatan di dalam kartu/Panel/Panggung atau di belakang teks/data tetap dilarang keras (diperbarui di `DESIGN.md` §4.7 & §4.9 serta `FRONTEND.md` §3).

---

### 2026-12-17 · Log login & aktivitas pengguna/juri khusus developer (`role === "admin"` saja)
- **Keputusan**:
  1. Menambah `POST /api/logs/activity` (`src/lib/schemas/activity.ts`, `src/lib/activityLog.ts`) yang mencatat login, login gagal, daftar, keluar, perpindahan halaman (`nav.page_view`), dan aksi utama (onboarding, check-in, kopi, what-if, skenario, scan wajah, cek bising, pemulihan, AI, ekspor CSV, sync) ke `system_logs` (`category: "audit"`). Skema Zod hanya menerima enum terstruktur (tanpa teks bebas/PII); `actor_id` dan `role` selalu dibaca dari sesi server (`getSessionUser()`).
  2. Membatasi akses log aktivitas secara ketat hanya untuk `role === "admin"` (developer):
     - Endpoint baru `GET /api/admin/activity` memakai `requireRole(req, ["admin"])` (`demo_admin` / juri ditolak `403 FORBIDDEN`), menggabungkan `actor_id` dengan `profiles` (email/peran) dan ringkasan 24 jam.
     - `GET /api/admin/logs` kini memaksa `category = "ai"` untuk `demo_admin` dan menolak permintaan `category=audit`/`error` dengan `403`, sehingga juri tetap hanya melihat Log AI (FR-39) dan tidak pernah melihat log aktivitas/login rahasia.
     - Tab **Aktivitas** di `/admin` (`AdminClient.tsx`) hanya dirender saat `user.role === "admin"` (tidak muncul untuk `demo_admin`).
- **Alasan**: Pemilik proyek ingin memantau uji coba / *blind test* juri dan aktivitas login secara terpisah tanpa bisa dilihat maupun diubah oleh akun juri (`demo_admin`), sambil tetap mematuhi privasi `system_logs` (tanpa teks bebas/PII) dan mempertahankan FR-04.
- **Dampak**: Akun juri (`demo@circaday.com`, `demo_admin`) tetap read-only untuk CMS/Konstanta/Log AI/Pengguna (email disamarkan) tanpa tab **Aktivitas**; hanya akun developer (`admin@circaday.com`, `admin`) yang bisa mengakses tab & API **Aktivitas**.

---

### 2026-12-17 · Dukungan otomatis Vertex AI Express Mode (`AQ.`) di `callGemini`
- **Keputusan**: `src/lib/ai/gemini.ts` otomatis meneruskan `{ vertexai: true }` ke `new GoogleGenAI(...)` bila `GEMINI_API_KEY` berawalan `"AQ."`, sementara key standar AI Studio (`AIza...`) tetap berjalan seperti biasa. Model hemat yang dipakai di env: `GEMINI_MODEL=gemini-3.5-flash-lite`.
- **Alasan**: Key `AQ.` adalah Vertex AI Express Mode API key; tanpa `vertexai: true`, SDK `@google/genai` mengirimnya ke endpoint AI Studio sehingga gagal dan jatuh ke fallback lokal.
- **Dampak**: Perubahan 4 baris di `src/lib/ai/gemini.ts`, tanpa mengubah kontrak API maupun skema respons; kompatibel mundur dengan key `AIza...`.

---

### 2026-12-17 · Audit pra-code freeze: satukan simulasi hari ini (`useTodaySimulation`), arah lirik `rec-2`, & tarik cloud saat login
- **Keputusan**:
  1. Menyatukan pembacaan log hari ini, tugas, profil biologis, konstanta `app_config`, dan `simulate()` ke selektor/hook bersama `selectTodaySimulation` / `useTodaySimulation()` (`src/lib/hooks/useTodaySimulation.ts`), dipakai bersama oleh `/hari-ini` dan `/recovery`. `useTodayIsoWib()` (`src/lib/hooks/useClientClock.ts`) kini otomatis berganti saat melewati 00.00 WIB atau saat tab kembali terlihat. Di `/recovery`, bila belum ada catatan hari ini (`!hasStoredLog`), tampil tautan `"Isi kondisi hari ini"` alih-alih angka `33%` dari `createDefaultDailyLog` palsu.
  2. Memperbaiki verifikasi arah lirik mata `rec-2` di `src/lib/sensors/recoveryVerify.ts` agar `eyeLookOut` ("Lirik ke kiri") mengecek pasangan konjugat `eyeLookOutLeft` + `eyeLookInRight` dan `eyeLookIn` ("Lirik ke kanan") mengecek `eyeLookOutRight` + `eyeLookInLeft` (arah berlawanan tidak lagi lolos).
  3. Menyelaraskan kanvas overlay wajah `FatigueScanDialog.tsx` ke `videoWidth × videoHeight` + `object-cover` agar cocok pada kamera 4:3, 16:9, maupun portrait HP; melepas impor mati `useWorkModeStore` di `ReminderRow.tsx`; memakai `currentClockWib()` di `OnboardingQuestions.tsx`; meneruskan `K` ke `useLiveEnergy`/`zoneAtEnergy` dan `zoneOf` di `Battery24.tsx`; serta menarik `GET /api/logs/daily` 30 hari terakhir saat login di `AuthClient.tsx` meski data lokal tamu kosong.
- **Alasan**: Mencegah ketidaksesuaian angka antar halaman (`0%` di `/hari-ini` vs `33%` di `/recovery`), memastikan verifikasi senam mata akurat sesuai arah, dan memastikan pengguna lama yang login di perangkat baru langsung melihat riwayatnya.
- **Dampak**: Lihat laporan lengkap di `docs/AUDIT-2026-12-17.md`; seluruh 217/217 Vitest, `tsc`, `lint`, `build`, dan uji Chrome hijau.

---

### 2026-12-17 · Penanganan error kamera terklasifikasi + perbaikan cooldown pemulihan 0%
- **Keputusan**:
  1. Menambah klasifikasi error murni `classifyMediaError(err): CameraErrorKind` (`insecure | unsupported | denied | busy | not_found | model | unknown`), pesan langkah perbaikan `cameraErrorMessage(kind)`, status singkat `cameraErrorShortStatus(kind)`, serta retry tunggal `{ video: true, audio: false }` pada `OverconstrainedError` / `ConstraintNotSatisfiedError` di `src/lib/sensors/mediaStream.ts` (+ unit test `mediaStream.test.ts`).
  2. Memisahkan `try/catch` akses kamera vs pemuatan model (`FaceLandmarker` / `PoseLandmarker`) di ketiga fitur kamera (`FatigueScanDialog.tsx`, `RecoveryClient.tsx`, `WorkModeBar.tsx`). Kegagalan tidak lagi diam-diam melompat ke mode manual: panel kamera gelap menampilkan alasan spesifik beserta tombol **“Coba lagi”** dan **“Lanjut tanpa kamera”**. Di `WorkModeBar`, gagal kamera menampilkan status singkat di pita bawah tanpa spam notifikasi/toast.
  3. Menambah pengaman `attemptIdRef`, atribut `autoPlay`, dan retry satu kali untuk `AbortError` transien saat `videoEl.play()` di `FatigueScanDialog` & `RecoveryClient` agar kamera tidak gagal muncul karena *race condition* atau bocor saat batal di tengah pemuatan model.
  4. Menambah endpoint ringan `POST /api/logs/sensor` + `logSensorWarn()` (`src/lib/server/log.ts`) yang mencatat `system_logs` `WARN` hanya dengan pasangan enum `{ feature, kind }` (validasi Zod ketat, tanpa teks bebas atau PII).
  5. Memperbaiki bug cooldown `/recovery` di `src/lib/recoveryBonus.ts` (+ unit test): sesi relaksasi yang memberi bonus `0%` (`boost <= 0`) tidak lagi ikut memperpanjang jendela jeda 20/60 menit, dan jam internal `/recovery` segera disegarkan saat sesi selesai dengan toleransi selisih jam 2 menit.
- **Alasan**: Sebelumnya error `getUserMedia`/MediaPipe ditelan dan pengguna langsung dilempar ke mode manual tanpa tahu penyebabnya (izin ditolak, kamera dipakai Zoom/OBS, atau model gagal muat), dan sesi relaksasi `0%` ikut menggeser waktu tunggu `"coba lagi HH.MM"` di `/recovery`.
- **Dampak**: `mediaStream.ts`, `FatigueScanDialog.tsx`, `RecoveryClient.tsx`, `WorkModeBar.tsx`, `recoveryBonus.ts`, `log.ts`, dan `/api/logs/sensor` diperbarui; 212/212 Vitest, `tsc`, `lint`, `build`, dan uji Chrome produksi hijau.

---

### 2026-12-17 · Mode kerja (FR-49) dilepas dari UI

- **Keputusan**: Tombol dan bar Mode kerja tidak lagi dipasang di `/hari-ini` (commit Ihsan `5123be3`, disetujui pemilik). Deteksi kepala menunduk & jarak layar pindah ke "Scan wajah & postur".
- **Alasan**: Satu pintu kamera lebih mudah dipahami dan diuji sebelum code freeze.
- **Dampak**: `WorkModeBar.tsx`, `workMode.ts`, `workModeStore.ts` tetap ada di kode (dan tesnya) tetapi tidak dirender. Teks `/cara-kerja` dan tur Betra disesuaikan. FR-49 dianggap dipotong sesuai README 13.1.

### 2026-12-17 · Tambah pengingat 3 waktu makan (Sarapan, Makan siang, Makan malam) & 2 pengingat ramalan di baris "Ingatkan aku"
- **Keputusan**:
  1. Memperluas `ReminderKindId` (`src/lib/stores/reminderStore.ts`) menjadi **8 jenis**: `coffee`, `critical`, `screenOff`, **`breakfast`** (bawaan `07.00`), **`lunch`** (bawaan `12.00`), **`dinner`** (bawaan `19.00`), **`taskStart`** (10 menit sebelum tiap tugas berat terjadwal), dan **`nap`** (30 menit sebelum zona Rendah/Kritis pertama sebelum 16.00). Masing-masing slot makan punya sakelar + jam sendiri di `reminderStore` persist (`breakfastHour`, `lunchHour`, `dinnerHour`).
  2. Membuat fungsi pembuat pesan & jadwal murni di `src/lib/reminderMessages.ts` (+ 5 Vitest):
     - `breakfast`: menyebut rentang jam puncak energi dari hasil `simulate()` (*"Sarapan dulu. Jam puncakmu HH.MM–HH.MM, siapkan tugas berat."*).
     - `lunch`: membaca energi di jam tersebut + jendela penurunan siang dari baris `simulate()` (`factors.dasar`, tanpa hitung ulang manual) + peringatan bila tugas berat jatuh di jam turun.
     - `dinner`: menghitung jarak ke `bedTime` (`< 3 jam` → *"Makan malam ringan saja, tidurmu jam HH.MM."*; `≥ 3 jam` → *"Makan malam sekarang supaya selesai ±3 jam sebelum tidur."*).
     - `taskStart` & `nap` (kosong bila tidak ada zona rendah sebelum 16.00); jam yang sudah lewat tidak dijadwalkan.
  3. **Makan bukan faktor energi di engine**: rumus `engine.ts` dan `tools/engine_reference.py` tidak diubah; pengingat makan murni memanfaatkan ramalan energi yang ada tanpa menambah bobot makan ke perhitungan baterai (tetap P2).
  4. Memperluas `ToastHost` & `statusStore` untuk aksi ganda (`"Tunda 15 menit"` + `"Lihat jadwal"` scroll ke `#lakukan-ini` pada pengingat makan), menjaga pemilik penjadwal tunggal (`activeSchedulerOwner`), serta deduplikasi `lastBreakNotifyAt` + tag `"circaday-break"` dengan `WorkModeBar`.
  5. Baris `"Ingatkan aku"` di `/hari-ini` (dan panel Pengingat di `/settings`) menampilkan ringkasan `"N dari 8 aktif"`, token jam yang bisa diketuk pada ketiga slot makan, serta keterangan *"Bekerja selama tab CircaDay terbuka."* Service worker / push server tetap ditunda sebagai P2.
- **Alasan**: Menghubungkan hasil simulasi baterai dan jadwal tidur dengan pengingat kontekstual lokal sepanjang hari (pagi, siang, malam, tugas berat, tidur siang) tanpa mengubah rumus energi maupun menambah infrastruktur push server.
- **Dampak**: `reminderStore.ts`, `reminderMessages.ts`, `ReminderRow.tsx`, `TodayClient.tsx`, `SettingsClient.tsx`, `WorkModeBar.tsx`, `Toast.tsx`, dan `statusStore.ts` diperbarui; 208/208 Vitest, `lint`, `build`, dan uji Chrome 1440px & 375px hijau.

---

### 2026-12-17 · Tambah pengingat 3 waktu makan (Sarapan, Makan siang, Makan malam) & 2 pengingat ramalan di baris "Ingatkan aku"
- **Keputusan**:
  1. Memperluas `ReminderKindId` (`src/lib/stores/reminderStore.ts`) menjadi **8 jenis**: `coffee`, `critical`, `screenOff`, **`breakfast`** (bawaan `07.00`), **`lunch`** (bawaan `12.00`), **`dinner`** (bawaan `19.00`), **`taskStart`** (10 menit sebelum tiap tugas berat terjadwal), dan **`nap`** (30 menit sebelum zona Rendah/Kritis pertama sebelum 16.00). Masing-masing slot makan punya sakelar + jam sendiri di `reminderStore` persist (`breakfastHour`, `lunchHour`, `dinnerHour`).
  2. Membuat fungsi pembuat pesan & jadwal murni di `src/lib/reminderMessages.ts` (+ 5 Vitest):
     - `breakfast`: menyebut rentang jam puncak energi dari hasil `simulate()` (*"Sarapan dulu. Jam puncakmu HH.MM–HH.MM, siapkan tugas berat."*).
     - `lunch`: membaca energi di jam tersebut + jendela penurunan siang dari baris `simulate()` (`factors.dasar`, tanpa hitung ulang manual) + peringatan bila tugas berat jatuh di jam turun.
     - `dinner`: menghitung jarak ke `bedTime` (`< 3 jam` → *"Makan malam ringan saja, tidurmu jam HH.MM."*; `≥ 3 jam` → *"Makan malam sekarang supaya selesai ±3 jam sebelum tidur."*).
     - `taskStart` & `nap` (kosong bila tidak ada zona rendah sebelum 16.00); jam yang sudah lewat tidak dijadwalkan.
  3. **Makan bukan faktor energi di engine**: rumus `engine.ts` dan `tools/engine_reference.py` tidak diubah; pengingat makan murni memanfaatkan ramalan energi yang ada tanpa menambah bobot makan ke perhitungan baterai (tetap P2).
  4. Memperluas `ToastHost` & `statusStore` untuk aksi ganda (`"Tunda 15 menit"` + `"Lihat jadwal"` scroll ke `#lakukan-ini` pada pengingat makan), menjaga pemilik penjadwal tunggal (`activeSchedulerOwner`), serta deduplikasi `lastBreakNotifyAt` + tag `"circaday-break"` dengan `WorkModeBar`.
  5. Baris `"Ingatkan aku"` di `/hari-ini` (dan panel Pengingat di `/settings`) menampilkan ringkasan `"N dari 8 aktif"`, token jam yang bisa diketuk pada ketiga slot makan, serta keterangan *"Bekerja selama tab CircaDay terbuka."* Service worker / push server tetap ditunda sebagai P2.
- **Alasan**: Menghubungkan hasil simulasi baterai dan jadwal tidur dengan pengingat kontekstual lokal sepanjang hari (pagi, siang, malam, tugas berat, tidur siang) tanpa mengubah rumus energi maupun menambah infrastruktur push server.
- **Dampak**: `reminderStore.ts`, `reminderMessages.ts`, `ReminderRow.tsx`, `TodayClient.tsx`, `SettingsClient.tsx`, `WorkModeBar.tsx`, `Toast.tsx`, dan `statusStore.ts` diperbarui; 208/208 Vitest, `lint`, `build`, dan uji Chrome 1440px & 375px hijau.

---

### 2026-12-17 · Tambah Tidur siang & Jalan kaki opsional di Kalimat hari ini (tanpa ubah rumus engine)
- **Keputusan**:
  1. Menambah dua aktivitas opsional di `TodaySentencePanel.tsx`: **Tidur siang (`nap`)** dan **Jalan kaki / olahraga ringan (`walk`)**, masing-masing maksimal 1 entri per hari (tambah lagi = mengganti yang lama), masuk ke `recovery_entries` yang sudah didukung `simulate()` tanpa mengubah `engine.ts` maupun `tools/engine_reference.py`.
  2. Memperluas `recoveryEntrySchema` (`src/lib/schemas/dailyLog.ts`) dengan `kind: "session" | "nap" | "walk"` (opsional default `"session"`) dan `minutes` (opsional, 1–180) agar data lama tetap valid serta tersinkron ke cloud & tampil di `/history`.
  3. Menambah modul murni `src/lib/activityBoost.ts` dengan konstanta lokal bernama `WALK_BOOST_TIERS` (**10 mnt → +3%, 15–20 mnt → +4%, ≥ 30 mnt → +5%**) dan `napBoost(minutes) = min(K.R_nap_max, K.R_nap * minutes)` (identik dengan `applyWhatIf`), validasi jam bangun `[wake_hour, target_bedtime)` (jam di luar bangun ditolak tanpa disimpan), serta berbagi kuota harian `K.R_harian_max` (20%). Di `recoveryBonus.ts`, `nap` & `walk` ikut mengurangi sisa kuota `R_harian_max` namun **tidak** memicu aturan jarak 20 menit / mode manual yang khusus untuk sesi pemulihan 30 detik.
  4. Menambah faktor `tidur-siang` (*"Tidur siang & aktivitas ringan"*, Brooks & Lack 2006 *Sleep* & Albulescu dkk. 2022 *PLOS ONE*) ke `src/lib/howItWorks.ts`, `WhyButton`, dan `/cara-kerja`; popover tidur siang > 30 menit menampilkan catatan *sleep inertia* tanpa mengubah nilai boost; penanda tidur siang di `Battery24` memakai pola marker `napTime`/`napMinutes` yang sudah ada.
  5. **P2 (ditunda pasca-freeze)**: Faktor tambahan lain seperti **pola makan** dan **paparan sinar matahari pagi** tidak ditambahkan sebelum code freeze dan dicatat sebagai P2.
- **Alasan**: Pengguna sering tidur siang atau berjalan kaki di tengah hari; memasukkannya langsung ke Kalimat hari ini lewat jalur `recovery` yang sudah ada membuat simulasi lebih realistis tanpa menambah risiko perubahan rumus inti menjelang freeze.
- **Dampak**: `TodaySentencePanel.tsx`, `TodayClient.tsx`, `HistoryClient.tsx`, `RecoveryClient.tsx`, `CaraKerjaStage.tsx`, `howItWorks.ts`, `WhyButton.tsx`, dan `dailyLog.ts` diperbarui; 203/203 Vitest (termasuk `activityBoost.test.ts`), `lint`, `build`, dan uji Chrome 1440px & 375px hijau.

---

### 2026-12-17 · Bonus pemulihan realistis & anti-curang (`R_harian_max` 40 → 20, `computeRecoveryBonus`, sensor lebih ketat, & perata-rataan lelah)
- **Keputusan**:
  1. **Nilai realistis**: Menurunkan `energy_boost` protokol CMS di `src/lib/cms/fallback.ts` dan `supabase/schema.template.sql` (disusun ulang ke `supabase/schema.sql`) menjadi: Peregangan leher `5%`, Senam mata `4%`, Napas kotak `5%`, Regangkan badan `6%` (semuanya < tidur siang 20 menit `+8%`). Menurunkan konstanta mesin `R_harian_max` dari `40` → `20` di `tools/engine_reference.py`, meregenerasi `src/lib/engine/engine.fixture.json`, menyelaraskan `DEFAULT_CONSTANTS` di `src/lib/engine/engine.ts`, dan menyingkirkan seluruh angka hardcode `"40%"`/`"+12%"`/`"+6–10%"`/`"1 sel = 4%"` di UI agar selalu membaca `K.R_harian_max` dan `energy_boost`.
  2. **Bonus efektif murni (`src/lib/recoveryBonus.ts`)**: `computeRecoveryBonus()` menghitung bonus efektif berdasarkan jam bangun (`di_luar_jam_bangun` → 0), jarak dari sesi terakhir (`< 20 menit` → 0 `"terlalu_dekat"`, `20–59 menit` → 50%, `≥ 60 menit` → 100%), pengulangan protokol sama berturut-turut tanpa jeda 60 menit (tambahan `×0,5`), mode manual tanpa sensor (`×0,5`, reason menyebut `"tanpa verifikasi"`, sambil tetap menjaga mode manual aktif untuk aksesibilitas), dan penjepitan sisa kuota `R_harian_max − terpakai`. `recoveryEntrySchema` menambah `verified: z.boolean().optional().default(true)` (kompatibel dengan data lama) serta `protocol_id` menerima ID fallback maupun UUID; `dailyLogSchema` dan `POST /api/logs/daily` menolak total boost harian > `R_harian_max` dengan pesan Indonesia.
  3. **Verifikasi sensor lebih ketat (`src/lib/sensors/recoveryVerify.ts` & `RecoveryClient.tsx`)**: `mic_exhale` mewajibkan hembusan berkelanjutan ≥ 1,5 detik tanpa putus > 300 ms (tepukan tangan / satu kata tidak dihitung); langkah kamera (`camera` & `camera_pose`) mereset progres *hold* ke 0 bila wajah/badan hilang > 2 detik.
  4. **Perata-rataan skor kelelahan (`dayStore.setFatigue`)**: Bila ada skor kelelahan sebelumnya ≤ 30 menit lalu, skor baru dirata-ratakan dengan skor lama alih-alih menimpa langsung, untuk mencegah scan berulang sampai keluar skor bagus.
  5. **P2 (ditunda pasca-freeze)**: Efek jeda mikro di mesin energi masih bersifat aditif hingga akhir fase terjaga; peluruhan efek jeda sementara (±1–2 jam) dicatat sebagai P2 agar rumus inti `engine.ts` tidak berubah menjelang code freeze.
- **Alasan**: Mengacu pada meta-analisis Albulescu dkk. (2022, *PLOS ONE*, 22 sampel, N = 2.335) yang menunjukkan jeda mikro memberi efek positif kecil–sedang pada *vigor* ($d = 0{,}36$) dan kelelahan ($d = 0{,}35$). Sebelumnya sesi 30 detik dapat diulang beruntun sampai +40%, mode manual mendapat bonus penuh, dan peregangan 30 detik (+12%) lebih besar dari tidur siang 20 menit (+8%).
- **Dampak**: `engine.fixture.json` & `schema.sql` disusun ulang (skenario Tabel 8 Begadang 4,3% / What-If 17,6% / Ideal 60,9% tetap identik); UI `/recovery` menampilkan pratinjau jujur sebelum mulai, `"Tanpa sensor · bonus setengah"` di modal izin, serta pesan selesai/toast berbasis `reason` tanpa klaim palsu saat bonus 0; seluruh 197/197 test (termasuk `recoveryBonus.test.ts` & `recoveryVerify.test.ts`), `lint`, dan `build` hijau.

---

### 2026-12-17 · Tambah `PoseLandmarker` untuk protokol `rec-4` ("Regangkan badan")
- **Keputusan**:
  1. Menambahkan model MediaPipe **`pose_landmarker_lite.task`** (5,51 MB, sumber resmi `storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/`) di `public/mediapipe/` memakai WASM yang sudah ada (`/mediapipe/wasm`), dimuat lazy melalui `src/lib/sensors/poseLandmarker.ts` (GPU → CPU fallback, `close()` penuh saat keluar), dan mengecualikan `.task` pada matcher `src/proxy.ts`.
  2. Mengubah protokol `rec-4` dari mode `timer` ("Jeda berdiri dan regangkan badan" — berdiri & jalan di tempat) menjadi `sensor_type: "camera_pose"` ("Regangkan badan", ±30 detik, ID tetap `"rec-4"` agar riwayat lama tidak rusak) dengan 5 langkah yang nyaman dilakukan sambil duduk di depan webcam laptop/HP: (1) `arms_up` 5 detik, (2) `side_bend` kanan ≥ 15° 3 detik, (3) `side_bend` kiri ≥ 15° 3 detik, (4) `shoulder_shrug_reps` 5 kali (median baseline 1 detik + histeresis + debounce tahan jitter), (5) `timer` 5 detik tarik napas & turunkan tangan.
  3. Menggambar overlay kerangka tubuh atas tipis (bahu-siku-pergelangan, garis bahu, bahu-pinggul; `r=4px`) + panduan target putus-putus di `<canvas>` DPR-aware dengan proyeksi `object-cover` dan cermin identik video, seluruh warna dari token CSS (`--on-stage-2`, `--accent`, `--stage-segar`), tetap tampil saat "Sembunyikan video", dan tanpa denyut/gulir saat `prefers-reduced-motion`.
  4. Menambahkan `normalizeRecoveryProtocols()` di `cmsStore.ts` agar baris lama `Jeda berdiri dan regangkan badan` dari cache lokal atau DB Supabase pra-migrasi otomatis naik ke spesifikasi `camera_pose` baru tanpa mengubah UUID/status aktif.
- **Alasan**: Gerakan berdiri & jalan di tempat tidak terlihat dari webcam duduk; mengganti ke gerakan tubuh atas + verifikasi `PoseLandmarker` lokal membuat seluruh protokol peregangan benar-benar terverifikasi kamera dengan bobot model ringan (5,51 MB) dan tetap menyediakan mode manual penuh.
- **Dampak**: `supabase/schema.template.sql` dan `supabase/schema.sql` diperbarui (`sensor_type` menambah `'camera_pose'`); `cms.ts` memvalidasi `arms_up`, `side_bend`, `shoulder_shrug_reps`; 186/186 Vitest (6 tes baru `poseVerify.test.ts`), `lint`, `build`, serta uji Chrome 1440px & 375px (`liveTracksAfterStop: 0`, 0 error) hijau. Uji webcam fisik pengguna dilakukan langsung di laptop pada `/recovery`.

---

### 2026-12-17 · Landing selalu tampil di `/`, redirect pengunjung lama dihapus (mencabut FE9/FRONTEND 7)
- **Keputusan**:
  1. Menghapus blok redirect `cd_seen=1` → `/hari-ini` (307) di `src/proxy.ts` sehingga `/` **selalu** menampilkan landing page bagi pengunjung baru maupun lama (proteksi `/admin` dan refresh sesi Supabase tidak diubah).
  2. Menghapus penulisan cookie `cd_seen` (`markLandingSeen` di `LandingTopBar.tsx`, `markLandingSeenCookie` di `AppShell.tsx`) dan menyederhanakan tautan `/?tentang=1` menjadi `/`.
  3. Merapikan tampilan ke mode rilis: menghapus tombol "Mode demo" di header desktop & menu akun mobile (`AppShell.tsx`) sambil mempertahankan `demoConfirmOpen` / `generateDemoSeed` untuk tombol data contoh di keadaan kosong `/history` & `?demo=1` dari landing serta akun `DEMO_JUDGE` / `demo_admin` di server; memangkas pengulangan disclaimer di luar lokasi wajib FR-43 (footer AppShell, footer landing, `PrivacyModal`, `/privacy`, 1 FAQ) dan mengganti nada ragu (*kasar*, *indikatif*, *proksi kasar*) menjadi kalimat yakin & jujur tanpa klaim klinis.
- **Alasan**: Saat presentasi, evaluasi juri, maupun pemakaian nyata, membuka akar domain `/` harus dapat diprediksi selalu membuka halaman depan tanpa terlempar mendadak ke `/hari-ini`; header rilis lebih bersih tanpa tombol "Mode demo", dan teks disclaimer cukup hadir di titik penting tanpa terkesan ragu.
- **Dampak**: Mencabut aturan redirect `cd_seen` (FE9 / FRONTEND 7); `src/proxy.test.ts` diperbarui; seluruh 180/180 test, `lint`, `build`, dan uji Chrome produksi hijau.

---

### 2026-12-17 · Scrollytelling menggantikan perbandingan Gimana kalau di landing
- **Keputusan**:
  1. Mengganti bagian `#perubahan` ("Satu perubahan kecil, malamnya beda", komponen `WhatIfComparison`) di `src/app/page.tsx` dengan section scrollytelling **"Satu hari, satu scroll"** (`src/components/landing/OneDayScroll.tsx`), tanpa menambah section baru, dan menghapus `WhatIfComparison.tsx` karena tidak dipakai di tempat lain.
  2. Menggunakan satu skenario bawaan `DEFAULT_SCENARIOS[1]` ("Hari Kerja Padat", `06.00 → 23.00`) dengan `simulate()` dijalankan **sekali** lewat `useMemo` (tidak pernah per frame), lalu `useScroll` + `useMotionValueEvent` dari `motion/react` (tanpa library baru) menggerakkan jam `06.00 → 23.00`, menyalakan sel baterai bertahap (`revealUntilIndex` + `readOnly` pada `Battery24`), menggeser penanda "Sekarang", dan memajukan 5 langkah cerita (`06.00 Bangun`, `09.00 Kopi pagi`, `14.00 Habis makan siang`, `22.00 HP sampai larut` dengan sel crimson + Betra `Kaget`, `23.00 Tidur` + CTA `LandingCtaButton` "Coba harimu sendiri").
  3. **Penyimpangan terkendali DESIGN 8.4 (tokoh hemat)**: Betra muncul di dalam panel scrollytelling dengan ukuran sedang-ringkas (`72px`, lebih kecil dari hero `112px` dan playground `148px`) agar ekspresi (`Segar → Cukup → Lelah → Kaget → Habis`) memperjelas dinamika kurva energi secara langsung saat discroll, tanpa pernah berada di layar yang sama dengan tokoh hero maupun playground.
  4. **Aksesibilitas & reduced motion**: Teks lengkap 5 langkah selalu hadir sebagai `<ol>` HTML terurut; saat `prefers-reduced-motion: reduce`, lintasan `400svh` dan `position: sticky` diganti daftar statis 5 langkah + satu baterai final tanpa error hidrasi (`useSyncExternalStore`).
- **Alasan**: Scrollytelling menceritakan perjalanan energi satu hari penuh secara lebih hidup dan langsung dipahami orang awam/juri dibandingkan perbandingan sebelum-sesudah statis, sekaligus memamerkan baterai LED 24 sel dan perubahan ekspresi Betra dalam satu alur.
- **Dampak**: `WhatIfComparison.tsx` dihapus; `Battery24` mendapat prop opsional `revealUntilIndex` & `readOnly`, `BatteryTimeline` mendapat prop opsional `hideMarkers` (semua halaman lain tidak berubah); 181/181 Vitest, `lint`, `build`, serta uji scroll maju-mundur Chrome 1440px, 375px, dan reduced motion hijau (0 error).

---

### 2026-12-17 · Tema malam (`dark`) menjadi tema bawaan CircaDay
- **Keputusan**:
  1. Mengubah tema bawaan pengunjung baru (belum pernah memilih tema) dari **Siang (`light`)** menjadi **Malam (`dark`)**.
  2. Server merender `data-theme="dark"` langsung pada `<html>` di `src/app/layout.tsx` (dengan `suppressHydrationWarning`) serta `viewport.themeColor = "#141A1C"`, sehingga pengunjung baru/penyamaran langsung melihat tema gelap sejak byte pertama tanpa kedipan terang→gelap.
  3. Skrip blocking eksternal `public/theme-init.js` (tanpa `dangerouslySetInnerHTML` / skrip inline) tetap dijalankan di `<head>` untuk menghormati pilihan tersimpan (`light`, `dark`, `auto` berdasarkan jam HP off) sebelum paint pertama.
  4. `INITIAL_PROFILE.theme` & `resetProfile()` di `profileStore.ts`, `ThemeToggleButton` (`useSyncExternalStore` default `"dark"`), `src/app/opengraph-image.tsx` (palet panggung gelap + sel crimson), dan `src/app/icon.svg` (`prefers-color-scheme: dark`) disesuaikan agar konsisten dan terbaca di tema gelap maupun terang.
- **Alasan**: Panggung baterai LED 24 sel dan maskot bit glow tampil paling kuat dan kontras pada tema malam, memberi kesan pertama terbaik bagi juri saat membuka aplikasi.
- **Dampak**: Pengunjung lama yang pernah memilih Siang/Otomatis tetap terjaga pilihannya saat reload; pengguna baru langsung masuk ke tema malam tanpa hydration mismatch; `FRONTEND.md` §14 diperbarui.

---

### 2026-12-17 · Migrasi Next 16 `src/middleware.ts` → `src/proxy.ts` & penyembunyian `/dev/baterai` di produksi
- **Keputusan**:
  1. Mengganti nama `src/middleware.ts` → `src/proxy.ts` dan ekspor `middleware()` → `proxy()` (serta `src/middleware.test.ts` → `src/proxy.test.ts`) mengikuti panduan resmi Next 16 (`node_modules/next/dist/docs/messages/middleware-to-proxy.md`), dengan `config.matcher`, proteksi `/admin`, refresh sesi Supabase, dan pengalihan `cd_seen=1` yang persis sama.
  2. Menambahkan guard `if (process.env.NODE_ENV === "production") notFound();` di `src/app/dev/baterai/page.tsx` agar halaman uji sementara tidak dapat diakses di build produksi (404), namun tetap berjalan di `npm run dev`.
  3. Memisahkan teks label `Sekarang` / `Tidur` dari garis penunjuknya di `Battery24.tsx` dengan fungsi jepit kontinu `markerLabelShiftPct()` agar label tetap berada di dalam lebar baterai `[0%, 100%]` pada 375px maupun 1440px (termasuk jam 07.00/07.42 dan 00.00–02.00) dengan transisi mulus.
- **Alasan**: Menghilangkan peringatan deprecate `middleware-to-proxy` pada `next build` menjelang code freeze, mencegah halaman uji internal terbuka di produksi, dan memperbaiki label `Sekarang HH.MM` yang keluar tepi kiri panggung di mobile 375px.
- **Dampak**: `AGENTS.md`, `BACKEND.md`, `FRONTEND.md`, dan `src/lib/supabase/server.ts` diperbarui ke `proxy.ts`; `npm run build` bersih tanpa peringatan deprecate; seluruh 176/176 test dan uji produksi `npm run start` hijau.

---

### 2026-12-15 · Tur Betra (fitur baru di luar PRD, tambahan UX)
- **Keputusan:** tur 6 langkah (±30 detik) dengan maskot Betra, tampil **otomatis hanya untuk pendaftar baru** (akun masih kosong), begitu onboarding 3 pertanyaan di `/hari-ini`
  selesai; tamu/pengguna lama tidak diganggu. Bisa diulang dari Pengaturan ("Ulangi tur"). Layar digelapkan, satu elemen disorot (meluncur antar langkah),
  interaksi lain terkunci; "Lewati" selalu terlihat, Esc menutup, panah pindah langkah, fokus terjebak di kartu, gerak mati saat reduced motion.
- **Alasan:** uji pengguna: aplikasi tidak informatif.
- **Dampak:** tokoh besar di tur = pengecualian sementara DESIGN 8.4 (hanya sekali, di dialog modal). Status `seen` lokal
  (`circaday:v1:tour`). Sasaran sorotan: `data-tour="angka|baterai"`, `#lakukan-ini`, `#cek-kondisi`; bila tersembunyi (mobile) kartu tampil tanpa sorotan.

---

### 2026-12-15 · Paket D (FR-49 Mode kerja): pita di bawah layar, jadwal cek penutup, & status ringkas mobile
- **Keputusan**:
  1. **Pita Mode kerja menempel di bawah layar (`fixed bottom-0`)**, bukan sticky di bawah header seperti draf awal FRONTEND 8.1. Halaman mendapat `padding-bottom: calc(56px + env(safe-area-inset-bottom))` saat sesi berjalan, dan `ToastHost` membaca `--workmode-offset` (`56px`) agar toast naik tepat di atas pita. Pratinjau kamera `160×120` (`rounded-[6px]`) muncul di pojok kanan tepat di atas pita selama 10 detik cek.
  2. **Jadwal cek penutup (`workMode.ts`)**: cek pertama/terakhir dijadwalkan maksimal 1 menit sebelum sesi berakhir (`CLOSING_CHECK_LEAD_MS`), dengan jeda minimal 5 menit dari cek sebelumnya, sehingga sesi `25 menit` + interval `25 menit` tetap menjalankan 1 cek di menit ke-24 tanpa bertabrakan dengan akhir sesi.
  3. **Keterbacaan mobile `375px` & area sentuh 44×44px (`WorkModeBar.tsx`)**: status `< sm` memakai format singkat (`Cek 13.22 · 25 menit`) agar jam cek berikutnya tidak terpotong elipsis, dan tombol ikon Jeda/Hentikan memakai `w-11 h-11` (`44×44px`).
- **Alasan**: Bagian atas `/hari-ini` sudah ditempati header 2 baris, `CompactInstrumentBar`, dan segmen sticky mobile `Kondisimu | Lakukan ini`; menempatkan pita Mode kerja di bawah layar mencegah tumpukan bar di atas sambil menjaga kontrol jeda/stop tetap mudah dijangkau.
- **Dampak**: `FRONTEND.md` 8.1 disinkronkan; 165/165 Vitest, `tsc`, `eslint`, `next build` (24/24 rute), dan uji Chrome CDP (termasuk `getUserMedia` + MediaPipe + `track.stop()` `liveTracks: 0`) hijau. Review & media di `docs/epics/EPIC/fr49-review.md` & `docs/epics/EPIC/fr49/`.

### 2026-12-15 · Modul 9: onboarding tanpa data karangan, dasar ilmiah, energi live, Mode kerja (FR-46–FR-49)
- **Keputusan (hasil uji pengguna):** menambah empat FR di luar PRD v2.1 (README Modul 9) dan menaikkan FR-36 ke P1.
  1. **FR-46** kunjungan pertama tanpa nilai bawaan karangan; baterai dibangun dari 3 jawaban. Data contoh selalu berlabel.
  2. **FR-47** halaman `/cara-kerja` + bagian landing + tombol "Kenapa?"; tabel faktor → sumber di README 4.0.
     Struktur rumus diklaim berdasar riset, **bobot angka dinyatakan perkiraan** (jujur, bisa dikalibrasi admin).
  3. **FR-48** energi "sekarang" diperbarui per menit.
  4. **FR-49** Mode kerja: cek kamera 10 detik per interval, kamera **mati** di antara cek. Ini menjaga FR-12
     (tidak ada kamera nyala terus/diam-diam) sambil memberi fitur "live" yang diminta. Postur = proksi kasar
     (kepala menunduk dari pitch, terlalu dekat dari lebar wajah), tanpa model baru.
- **Alasan:** penguji bingung tujuan aplikasi, menganggap data "hardcode" (baterai langsung penuh, tugas sudah ada), tidak
  melihat dasar ilmiah, dan mengira ada fitur live (postur, notifikasi saat lemah).
- **Dampak:** `/cara-kerja` rute publik baru; `createDefaultDailyLog` tidak lagi mengisi tampilan pertama; store pengingat
  baru (lokal); rumus energi **tidak** berubah (peragaan faktor di `/cara-kerja` hanya menolkan masukan). Urutan kerja A
  (FR-46) → B (FR-47) → C (FR-48 + FR-36) → D (FR-49, hanya jika A–C selesai sebelum 17 Des 12.00; kalau tidak, dipotong
  sesuai README 13.1). Sitasi wajib dicek manual oleh tim sebelum dikumpulkan.

### 2026-12-15 · Vektor kreatif wajib berjangkar; peta dipangkas jadi 4 tempat
- **Keputusan (pemilik proyek: "penempatannya ngasal"):** vektor tidak boleh lagi diletakkan dengan offset bebas
  di pojok bagian. Setiap vektor harus berjangkar pada elemen nyata atau tepi layar dan menghubungkan sesuatu
  (DESIGN 4.9 aturan penempatan 1–5). Peta dipangkas: landing (kurva sirkadian melewati tiga langkah alur; gelombang
  suara dari tepi layar ke panggung sensor), /auth dan 404 (sel berserakan). Dihapus dari /recovery, /history,
  /privacy, dan rasi-wajah di landing.
- **Alasan:** percobaan pertama memakai `absolute right-6 bottom-2` dkk. sehingga vektor terlihat seperti stiker yang
  dilempar ke pojok, tanpa hubungan dengan isi.
- **Dampak:** AccentVector perlu prop/posisi berbasis jangkar; pemakaian di RecoveryClient, HistoryClient,
  privacy/page.tsx dihapus.

### 2026-12-15 · LANGKAH E (`/admin`): alat kerja padat tanpa nomor indeks, radius 4px, angka `RollingNumber`
- **Keputusan**:
  1. Seluruh nomor indeks `01`–`04a` dihapus dari rail, judul tab, dan ringkasan; label kepala memakai bahasa UI ("Akun juri · hanya lihat"), bukan jargon peran (`demo_admin`).
  2. Radius semua wadah diselaraskan ke 4px — rail aktif memakai blok `band` bersudut tegas, bukan pil (bukan kontrol bersegmen); sub-tab CMS memakai indikator outline 2px `layoutId` yang meluncur.
  3. Angka ringkasan Log AI (SUCCESS / FALLBACK_LOCAL / rata-rata latensi) memakai `RollingNumber` 22px agar perubahan filter terasa hidup (M5), bukan berganti seketika.
  4. Logika PRD tidak diubah: toggle CMS tetap **non-optimistis** (juri harus melihat penolakan 403), pratinjau konstanta tetap `simulate(payload, constants)` live.
- **Alasan**: menyamakan standar bentuk & gerak dengan LANGKAH A–D; `/admin` adalah halaman kerja padat (tanpa panggung, tokoh, atau vektor) sesuai DESIGN 12.
- **Dampak**: 141/141 test, `tsc`, `eslint`, `build` 23/23 rute, CDP login juri hijau. Review & media di `docs/epics/EPIC/langkah-e*`.

### 2026-12-15 · LANGKAH D (`/settings`, `/auth`, `/privacy`, `404`): pratinjau sticky 8+4, vektor ruang sepi, radius 4px menyeluruh
- **Keputusan**:
  1. **Pratinjau `/settings` pindah ke kolom kanan sticky (8+4)**: seluruh form di kiri, panggung pratinjau `Stage` kecil sticky di kanan (`lg:sticky top-24`) dengan `simulate()` asli, sel `transition-colors` 200ms, angka `RollingNumber`, dan catatan `AnimatePresence` setelah profil pertama kali diubah — sesuai spek prompt LANGKAH D (menyimpang dari FRONTEND 8.6 "daftar loncat 3/12"; daftar lompat tetap ada sebagai tab horizontal di mobile).
  2. **Toast mikro token dihapus**: mengganti kronotipe/sensitivitas tidak lagi memunculkan toast; umpan baliknya adalah perubahan pratinjau itu sendiri (sebab-akibat terlihat, DESIGN 1.3).
  3. **Radius menyeluruh 4px**: popover, input, ikon mata, tombol tema, track pratinjau, tombol "Hapus semua data" (override pil) → `4px`; checkbox `3px`.
  4. **Vektor 4.9 sesuai peta**: `/auth` `sel-terurai`, `/privacy` `jejak-bit`, 404 `sel-terurai`, `/settings` tanpa vektor; tokoh hanya di 404 (`Malu`, 112px).
  5. **`/privacy` memakai ulang `SensorFlowStage`** dari landing (tanpa duplikasi) sebagai ringkasan visual di atas, menggantikan peran `PrivacyDiagram` sebagai pembuka.
- **Alasan**: menyelaraskan 4 halaman pendukung ke standar bentuk tegas & gerak tidak kaku LANGKAH A–C; toast mikro terasa berisik tanpa nilai.
- **Dampak**: 141/141 test, `tsc`, `eslint`, `build` 23/23 rute, CDP 8 kombinasi hijau. Review & media di `docs/epics/EPIC/langkah-d*`.

### 2026-12-14 · LANGKAH C (`/history`): peta 7×24 matte 61fps, tooltip slot terdedikasi, `5+7` pola+arsip, `skala-jam` di judul
- **Keputusan**:
  1. **Satu `IntersectionObserver` & sel peta matte (`HistoryClient.tsx`)**: mengganti 168 `whileInView` observer & 168 animasi `.cell-sheen` pada peta 7×24 menjadi 1 observer tunggal + warna panggung matte (`bg-stage-*` + pembeda bentuk `◆`/`—`), menaikkan kinerja CPU 4× dari `22,8 fps` → **`61,2 fps`** sekaligus aman di jsdom.
  2. **Komposisi penuh `12 → 8+4 → 5+7` tanpa kotak sempit**: mengganti kotak `780px` mengambang untuk `Pola minggu ini` menjadi split `5+7` (`Pola minggu ini` sticky kiri + `Arsip harian` dengan `MiniBattery` lebar tetap `144px`/`196px` di kanan), menghapus seluruh nomor indeks `01`–`05` dan menyelaraskan semua radius ke `4px`/`2px` (`TrendChart` tooltip = `4px`).
  3. **Tooltip sel terdedikasi & tokoh hemat**: tooltip `4px` menempati slot `min-h-[54px]` di kanan kepala panggung (nol tutup judul, nol geser layout); 0 tokoh saat terisi, tepat 1 tokoh `Malu` (`112px`) saat kosong; `<AccentVector variant="skala-jam" />` (`104px`/`112px`) di ruang kosong samping judul.
- **Alasan**: Memenuhi target kinerja G6 (`≥ 50 fps`), melarang kolom sempit mengambang, dan menjaga disiplin tokoh DESIGN 8.4 serta bentuk tegas 4.2.
- **Dampak**: 133/133 unit test, `tsc --noEmit`, `eslint`, `next build` (23/23 rute), dan Chrome CDP Putaran 2 (`61,2 fps`, `mainCharacters: 0` terisi / `1` kosong, `overflow: 0`) hijau. Review & media (`1,19 MB`) di `docs/epics/EPIC/history-review.md` & `docs/epics/EPIC/history/`.

### 2026-12-14 · LANGKAH B (`/recovery`): tokoh terisi kontinu, Napas kotak sinkron 4 fase, vektor `orbit`, & layar selesai M9 + RollingNumber
- **Keputusan**:
  1. **Tokoh terisi pelan saat sesi berjalan (`RecoveryClient.tsx`)**: menampilkan 1 `Character` di panggung sesi berjalan (`Stage` sudut terpotong 7+5) yang `fill`-nya naik kontinu mengikuti progres waktu seluruh langkah (`overallProgress`), disertai hitung mundur besar `RollingNumber` 52px dan status `"Langkah X dari Y"` (tanpa nomor indeks dekoratif `01`).
  2. **Napas kotak sinkron 4 fase (`Tarik / Tahan / Buang / Tahan`)**: skala & bentuk lingkaran-kotak (`borderRadius` 28% ↔ 50%) mempertahankan kondisi penuh (`1.12`) saat `Tahan` setelah `Tarik` dan kondisi kosong (`0.74`) saat `Tahan` setelah `Buang`, dengan label fase crossfade & keterangan status sinkron.
  3. **Layar selesai M9 + `batteryTerminal` + `orbit` ruang sepi**: energi pada `RollingNumber` bergulir naik dari sebelum → sesudah (+`completedBoost`%), tokoh berpindah ke `Lega`, sensor dipastikan mati sebelum layar selesai muncul (FR-12), dan `<AccentVector variant="orbit" />` ditempatkan murni di ruang sepi luar panggung (DESIGN 4.9).
- **Alasan**: Memenuhi standar gerak tidak kaku DESIGN 9.5, bentuk tegas 4px, dan peta vektor 4.9 pada `/recovery`.
- **Dampak**: 131/131 unit test, `tsc --noEmit`, `eslint`, `next build` (23/23 rute), dan Chrome CDP Putaran 2 (`orbitPresent: true`, `breathPhasesSeen: ["Tarik","Tahan","Buang"]`, `doneReached: true`, 4× CPU `54,6 fps`, `overflow: 0`) hijau. Review & media (`0,76 MB`) di `docs/epics/EPIC/recovery-review.md` & `docs/epics/EPIC/recovery/`.

### 2026-12-14 · LANGKAH A (Feedback Uji Pengguna): nav atas 2 baris, /hari-ini 3 zona & kosong awal, penanda clamp+gabung, suara latar manusiawi
- **Keputusan**:
  1. **Navigasi selalu di atas (`AppShell.tsx`, `LandingTopBar.tsx`, `globals.css`)**: menghapus bottom nav mobile (`bottomNavCount=0`); mobile `<768px` memakai header 2 baris (baris 1 `56px` menyusut halus lewat GPU `translate3d(0,-56px,0)` saat scroll turun sambil mengekspos `--app-header-offset` ke bilah sticky di bawahnya; baris 2 `48px` sticky 4 tab ikon + 14px). Transisi header Landing ↔ Aplikasi memakai `<ViewTransition name="header">` dengan isolasi `html[data-vt-theme="1"]` dan indikator `nav-aktif` unik per breakpoint via media query CSS.
  2. **Penanda garis waktu & titik tugas (`BatteryTimeline.tsx`, `Battery24.tsx`)**: mengganti `.hit` (`position: relative`) pada pil `absolute` menjadi `.hit-abs` dan menyatukan clamp X terpusat (`-translate-x-1/2`) antara pil dan garis vertikal (tidak pernah lepas di ujung kiri/kanan); menggabung `HP off` & `Tidur` pada jam sama (`<= 0,35j`) menjadi pil ganda `"HP off & tidur 00.00"` yang tetap bisa ditarik memisah di mode simulasi; meniadakan `"Tanpa kopi"` dari garis waktu; memisahkan baris titik persegi tugas 6px dari tick jam agar tidak menyatu menjadi `⊥`.
  3. **Kunjungan pertama kosong & tata letak 3 zona `/hari-ini` (`TodayClient.tsx`, `CompactInstrumentBar.tsx`, `dayStore.ts`, `ActNowCard.tsx`)**: tanpa data/saran otomatis saat pertama datang (kerangka 24 sel redup + tokoh `Cukup` + `"Isi hariku"` & `"Pakai contoh hari"` → preset `"Begadang & Ngopi Sore"` + `"Data contoh"` + `"Kosongkan"`). Saat terisi dan di-scroll, muncul `CompactInstrumentBar` sticky `64px` (`stage`, tanpa tokoh, kilat M3 saat input berubah); di bawahnya 2 zona `5+7` (`6+6` di 768px) `KONDISIMU` sticky kiri & `LAKUKAN INI` kanan berupa baris bergaris rambut + pratinjau efek nyata (`simulate(applyWhatIf(...))`) & cue `"diperbarui"` 1,2 detik; mobile memakai segmen sticky `Kondisimu | Lakukan ini` dengan geser horizontal & usap. Komponen `TodayGuide.tsx` yang tidak terpakai dihapus.
  4. **Label hasil & suara latar manusiawi (`AmbientPlayer.tsx`, `LandingHero.tsx`, `Toast.tsx`)**: 14 label diperjelas menyebut hasil (`"Coba ubah kebiasaan"`, `"Coba simulatornya"`, `"Lihat contoh hari"`, `"Dengung hangat"` + `"brown noise"`, `"Hujan lembut"` + `"suara hujan"`, tombol `Play`/`Pause` `"Mulai"`/`"Jeda"`/`"Lanjut"` dengan Web Audio `suspend`/`resume`, bar equalizer GPU CSS, ikon volume dinamis); `ToastHost` dipindah ke `bottom-4` setelah bottom nav dihapus.
- **Alasan**: Menjawab seluruh 11 masukan uji pengguna & 2 screenshot bug tambahan (task tick `⊥` & sisa radius > 4px).
- **Dampak**: 130/130 unit test, `tsc --noEmit`, `eslint`, `next build` (23/23 rute), dan Chrome CDP Putaran 2 (`60,8 fps` pada 4× CPU, `minFont: 14`, `overflow: 0` di 375/360px, `consoleErrors: []`) hijau. Review & media (`5,46 MB`) di `docs/epics/EPIC/feedback-review.md` & `docs/epics/EPIC/feedback/`.

### 2026-12-14 · /hari-ini disusun tiga zona (Kondisimu → Energimu → Lakukan ini), bukan tumpukan
- **Keputusan:** panggung Energimu di atas + instrumen ringkas sticky saat di-scroll; di bawahnya dua zona 5+7
  (Kondisimu = input, Lakukan ini = hasil/saran). Mobile memakai kontrol bersegmen sticky `Kondisimu | Lakukan ini`
  dengan geser mulus. Isi zona berupa baris bergaris, bukan kartu bertumpuk.
- **Alasan:** uji pengguna: "fiturnya banyak, tapi penyajiannya cuma ditumpuk ke bawah". Alur sebab-akibat
  (input → baterai → tindakan) harus terlihat.
- **Dampak:** FRONTEND.md 8.1 "Area bawah" diganti "Tata letak tiga zona"; Isi ulang energi pindah ke zona Lakukan ini.

### 2026-12-14 · Navigasi selalu di atas, bottom nav mobile dihapus
- **Keputusan (pemilik proyek, dari uji pengguna):** navigasi aplikasi selalu di atas. Mobile memakai header dua baris
  (logo + judul halaman + tema + akun, lalu baris 4 tab sticky dengan indikator meluncur). Header landing dan
  aplikasi di posisi sama dan berubah mulus lewat `<ViewTransition name="header">`.
- **Alasan:** penguji bingung navigasi "tiba-tiba di bawah" saat dari desktop/landing ke mobile; bottom nav terasa
  seperti aplikasi HP, bukan web. Juri kemungkinan besar menilai lewat browser laptop.
- **Dampak:** FRONTEND.md bagian 7 direvisi; komponen BottomNav dihapus; safe-area bawah hanya untuk sheet & footer.

### 2026-12-14 · Vektor kreatif kembali, tapi hanya di ruang sepi (DESIGN 4.9)
- **Keputusan (permintaan pemilik proyek):** vektor garis buatan sendiri boleh dipakai lagi, tidak di kartu/panel/
  panggung, melainkan di ruang kosong yang terasa sepi. 7 varian dari dunia CircaDay (sirkadian, skala-jam, orbit,
  sel-terurai, jejak-bit, gelombang-suara, rasi-wajah), maks 2 per halaman, peta tetap per halaman, tidak ada di
  /hari-ini, /settings, /admin. Tergambar sekali lalu bergerak sangat pelan berulang.
- **Alasan:** vektornya disukai; yang terasa "AI" adalah penempatannya di setiap kartu dan pengulangannya di setiap
  halaman.
- **Dampak:** komponen baru `AccentVector`; melonggarkan larangan motif dari entri "Revisi bentuk & gerak", khusus
  untuk ruang sepi.

### 2026-12-14 · Langkah 1 (Global + Landing): implementasi bentuk tegas 4px/4.7, tanpa motif/divider/nomor, & gerak tidak kaku 9.4–9.6
- **Keputusan**:
  1. **Radius tegas 4px & sudut terpotong tanpa memotong tooltip (`globals.css`, `Stage.tsx`, `Panel.tsx`)**: `Stage` memisahkan lapisan latar ber-`clip-path` (`.stage-chamfer-frame`, potong kanan atas 16px desktop / 12px mobile + garis tepi miring 1px utuh di tema malam via `::after`) dari wadah konten `relative z-10`, sehingga tooltip baterai, popover, cincin fokus, dan kutub baterai (`batteryTerminal` 8×48px di CTA akhir) tidak pernah terpotong. `Panel` memakai `rounded-[4px]` murni tanpa `motif`; `Sheet`/`Toast`/`ValueToken`/`TimeInput`/`PrivacyDiagram` diselaraskan ke 4px/6px; `SectionDivider.tsx` dihapus seluruhnya dari repo.
  2. **Interpolasi warna bit RGB 220ms di `Character.tsx` + `layoutId` `SPRING_SNAP` di `CharacterPlayground.tsx` & `EnergyBalance.tsx`**: warna 600 bit LED pada kanvas kini berinterpolasi RGB secara kontinu (`curRgb → targetRgb`) bersamaan dengan morf wajah M12 dan fisika air 1D, sehingga saat mengganti ekspresi atau menggeser slider melewati batas zona tidak ada 1 frame pun yang melompat.
  3. **`SensorFlowStage.tsx` berulang terus (DESIGN 9.4)**: garis sapu wajah LED, 12 bar bising, dan aliran `"angka saja ↓"` kini berjalan kontinu (`repeat: Infinity`) dan otomatis menjeda saat keluar viewport (`IntersectionObserver`), tab tersembunyi (`useTabVisible`), atau `prefers-reduced-motion`.
  4. **Batas bawah ukuran satuan `RollingNumber.tsx`**: satuan `%` memakai `text-[max(14px,0.45em)]` agar tetap proporsional 45% pada angka panggung besar (`104px`/`48px`) namun tidak pernah turun di bawah `14px` pada angka sedang (`18px`).
  5. **Kinerja G6**: uji Chrome CDP dengan CPU 4× lebih lambat mencatat **`141,5 fps`** (`≥ 50 fps`), `minFont: 14`, `sub14: []`, `consoleErrors: []`, tinggi `1440px` = `6167px` (`+550px` dari `7342cfa`), overflow mobile `375px` = `0px`.
- **Alasan**: Menjawab seluruh 9 keluhan pemilik proyek pada revisi 14 Des (`1d1d061`) dan memastikan standar visual + gerak tidak kaku berlaku seragam sebelum masuk Langkah 2 (`/hari-ini`).
- **Dampak**: Seluruh 127/127 test, `tsc --noEmit`, `eslint`, dan `next build` (23/23 rute) hijau; review lengkap di `docs/epics/EPIC-review.md` dan media bukti di `docs/epics/EPIC/landing/`.

### 2026-12-14 · Revisi bentuk & gerak: sudut tegas, tanpa motif/SectionDivider/nomor indeks, tidak ada yang kaku
- **Keputusan (permintaan pemilik proyek):**
  1. Radius wadah turun ke 4px (sheet/modal 6px). Tombol, penanda, baterai, sel, dan tokoh tetap bulat (DESIGN 4.2).
  2. Motif vektor di sudut kartu dan `SectionDivider` (`ticks`/`wave`/`notch`) dihapus. Penggantinya permainan bentuk
     dari baterai (DESIGN 4.7: sudut terpotong, kutub baterai, blok offset, tepi berundak; maks 3 per halaman)
     dan pemisah bagian (DESIGN 4.8: pergantian latar lebar penuh, ruang, garis rambut polos).
  3. Nomor indeks bagian (`01`, `04`) dihapus (selaras slop no. 9).
  4. Tokoh hemat: lokasi dibatasi DESIGN 8.4. Ekspresi Malu dipindah dari `/auth` ke keadaan kosong/error/404.
  5. "Tidak ada yang kaku" (DESIGN 9.5): setiap perubahan keadaan bergerak (indikator meluncur, morf tokoh + air,
     angka bergulir). Animasi peraga landing (scan wajah, bar bising) terus berulang, berhenti hanya di luar viewport,
     tab tersembunyi, atau reduced motion (DESIGN 9.4).
  6. Transisi antar halaman wajib `<ViewTransition>` bawaan dengan elemen bersama + arah (DESIGN 9.6).
- **Alasan:** radius besar + motif + ornamen pemisah + nomor dekoratif terasa "template AI"; landing terasa kosong
  dan pergantian keadaan/halaman terasa kaku.
- **Dampak:** menggantikan poin "SectionDivider & motif" dan "nomor indeks `.mono-slashed`" pada Standar visual E1 v2
  di AGENTS.md. Komponen `SectionDivider` dan prop `motif` di `Panel`/`Stage` perlu dilepas dari semua halaman;
  token radius di `globals.css` perlu disesuaikan. Dokumen yang diubah: AGENTS.md, DESIGN.md (0, 3, 4.2, 4.7, 4.8,
  8.2–8.4, 9.4–9.6, 11, 12, 13, 16), FRONTEND.md (2, 3, sketsa landing/hari-ini, komponen).

### 2026-12-14 · Epic Landing (`/`): 7 bagian max-w-1200px, neraca interaktif `simulate()`, animasi sensor 2 tingkat, & bebas hydration #418
- **Keputusan**:
  1. Landing `/` disusun ulang dari dasar `7342cfa` menjadi tepat **7 bagian** dalam grid 12 kolom `max-w-[1200px]` bergantian (`5+7` Hero + 1 baris alur anchor → `5+7` Kenalan tokoh → `12` `01` 24 sel → `4+8` `02` Neraca interaktif → `12` `03` Satu perubahan kecil → `7+5` `04` Scan wajah 10 dtk & bising 5 dtk → `4+8` FAQ + CTA akhir `Stage` lebar penuh tanpa tokoh). Tinggi `1440px` tercatat `5997px` (`+380px` dari `7342cfa`, aman di bawah batas `+1200px`).
  2. `EnergyBalance.tsx` memakai acuan hari kerja menengah (`34%`, `Mulai lelah`) dan menjalankan `simulate()`/`applyWhatIf()` nyata saat hover/ketuk/fokus tiap faktor, sehingga keempat penguras turun nyata (`-20`, `-11`, `-10`, `-4`) dan keempat pengisi naik nyata (`+15`, `+8`, `+22`, `+1`) dengan semua teks rata kiri `≥ 14px`.
  3. `SensorFlowStage.tsx` (dirancang untuk dipakai ulang di `/privacy` pada Halaman 5) memakai susunan 2 tingkat di atas `Stage` (wajah titik bit LED + sweep pindai & 12 bar bising di atas → batas putus merah + jalur `angka saja ↓` di tengah → kotak `Saran AI` di bawah), diputar otomatis sekali saat masuk viewport + tombol `"Putar ulang"`.
  4. `LandingHero.tsx` merender `targetPct` (`4%`) langsung sejak SSR tanpa `useState(Boolean(reduced))` untuk menghilangkan React hydration mismatch `#418` saat `prefers-reduced-motion: reduce`, sambil mempertahankan `RollingNumber` live setiap kali penanda kopi digeser atau `"Tanpa kopi"` diklik.
  5. **Bukti kinerja G6**: uji Chrome CDP dengan `Emulation.setCPUThrottlingRate({ rate: 4 })` mencatat **`88.9 fps`** (jauh di atas target `≥ 50 fps`) berkat jeda `IntersectionObserver` offscreen di `Character.tsx` dan `Battery24.tsx`.
- **Alasan**: Menjawab seluruh 5 keluhan pemilik proyek (halaman kosong/sempit, info kurang, grid kartu slop E3b, teks rata kanan di neraca, tokoh berlebihan) sambil memenuhi G1–G7 dan audit `unslop` + `web-design-guidelines`.
- **Dampak**: 127/127 test, `tsc --noEmit`, `eslint`, `next build` (23/23 rute), dan `consoleErrors: []` semuanya hijau; media bukti tersimpan di `docs/epics/EPIC/landing/`.

### 2026-12-14 · Epic Global (G1–G7): transisi `<ViewTransition>` native, isolasi tema radial, tokoh tunggal hemat, & jeda offscreen
- **Keputusan**:
  1. **Isolasi View Transition Tema vs Rute (G1 & G7)**: `applyThemeToDocument` memasang atribut sementara `html[data-vt-theme="1"]` selama durasi transisi radial clip-path (520ms dari titik klik `ThemeToggleButton`), dan melepasnya saat `vt.finished`. Aturan CSS `::view-transition-new(root)` radial hanya aktif saat `data-vt-theme="1"`, sedangkan rute React `<ViewTransition>` memakai `html:not([data-vt-theme="1"])` sehingga keduanya tidak pernah bentrok. `ThemeToggleButton` memakai `useSyncExternalStore` terhadap `data-theme` DOM agar bebas hydration mismatch dan mengirim koordinat klik `(e.clientX, e.clientY)` secara langsung.
  2. **Transisi halaman bawaan React 19.3 / Next.js 16 (`<ViewTransition>`) (G7)**: komponen `PageTransition` membungkus setiap `page.tsx` dengan `enter`/`exit` berarah (`maju` / `mundur` via `<Link transitionTypes>` pada urutan `Hari ini → Pemulihan → Riwayat → Pengaturan`, dan `page-fade` crossfade + naik 8px untuk rute lain). Header (`site-header`) dan nav bawah (`site-bottom-nav`) diam di tempat; indikator tab aktif memakai shared `<ViewTransition name="nav-aktif">` (`nav-aktif-mobile` di mobile agar tidak bentrok); tokoh hero landing ↔ `/hari-ini` berbagi `name="tokoh"` (`z-index: 60`) dan panggung berbagi `name="panggung"` (`z-index: 40`). Pada `prefers-reduced-motion`, transisi halaman turun ke crossfade murni 120ms tanpa geser.
  3. **Disiplin tokoh baterai tunggal & hemat (G2)**: menghapus tokoh dari `/auth` dan CTA penutup landing; menyatukan dua instance tokoh responsif di `LandingHero` & `TodayClient` menjadi **satu** node DOM per halaman agar `name="tokoh"` unik; `TodayClient` memakai `characterMood`/`isSharpDrop`/`isSharpRise` untuk 7 reaksi (`Segar`, `Cukup`, `Lelah`, `Habis`, `Kaget`, `Lega`, `Berpikir`); `not-found.tsx` dan `error.tsx` memakai tokoh `Malu`; logo header 24px statis total (`blinking={false}`, `reactiveLiquid={false}`); bug slider & teks `13px` di `CharacterPlayground` diperbaiki (minimal `14px`, sinkron 2 arah antara slider & 8 tombol ekspresi).
  4. **Optimasi kinerja offscreen (G6)**: `Character.tsx` dan `Battery24.tsx` kini menggunakan `IntersectionObserver` (`rootMargin: 140–160px`, dijaga untuk lingkungan jsdom) untuk menjeda loop rAF 600-bit, listener mousemove, kedip, dan gelombang LED `.cell-sheen` saat berada di luar viewport.
- **Alasan**: Menjawab keluhan transisi halaman yang kaku, menjaga agar tokoh tetap menjadi bintang yang hemat tanpa bentrok `view-transition-name`, dan memastikan kinerja tetap ≥50fps bahkan saat CPU 4× lebih lambat.
- **Dampak**: Seluruh 9 rute memakai transisi native React tanpa library tambahan; 127/127 unit test, `tsc --noEmit`, `eslint`, dan `next build` (23/23 rute) hijau.

### 2026-12-14 · Epic E3b (landing & alur informatif): konten baru tanpa logika baru
- **Keputusan**:
  1. Landing `/` ditata ulang menjadi alur cerita **KONDISIMU → ENERGIMU → LAKUKAN INI**: hero baru (judul, sub-judul 2 kalimat, 3 keterangan kecil, label "Contoh: Raka"), lalu 4 bagian baru (`LandingStory` = Masalahnya + Cara kerja 3 langkah, `LandingSensors` = scan wajah & cek bising sebagai fitur utama, `LandingUseCases` = 4 pertanyaan nyata, `LandingFaq` = 4 FAQ di dalam bagian privasi). Bagian 01–05 lama (baterai 24 sel, faktor, what-if, privasi) dipertahankan; nomor indeks digeser (04 = what-if, 05 = privasi); jargon diganti bahasa biasa.
  2. Kartu **"Lakukan sekarang"** (`ActNowCard.tsx`) dirender di dalam `Stage` `/hari-ini` tepat di bawah baterai: tindakan utama = `insight.suggestedAction` (tersimpan, atau `fallbackInsight` lokal — fungsi yang sama dengan fallback InsightPanel) + maks 2 tindakan pemetaan fitur yang sudah ada. **Tidak ada logika engine/AI baru.**
  3. Panduan kunjungan pertama `TodayGuide.tsx` (3 langkah, bisa ditutup, `localStorage` kunci `circaday:v1:guideDismissed`) + tombol **"Pakai contoh hari"** yang memanggil `handleApplyScenario(DEFAULT_SCENARIOS[0])` ("Begadang & Ngopi Sore") — mekanisme preset yang sudah ada, tanpa preset baru. Muncul hanya bila `!hasSavedFirstCheckin && !isDemoMode`.
  4. Satu kalimat "Halaman ini untuk …" ditambahkan di bawah judul `/hari-ini`, `/recovery`, `/history`, `/settings`.
- **Alasan**: Teman developer tidak paham tujuan aplikasi dalam 5 detik dan tidak menyadari scan wajah & deteksi bising (ML). Ini murni konten, panduan, dan penataan ulang sesuai brief E3b.
- **Dampak**: 1 unit test diperbarui (judul hero baru); `Battery24` dipakai ulang di bagian "Cara kerja" dengan `hideLegend`; tidak ada perubahan engine, schema, API, atau token visual.

### 2026-12-14 · Epic E3 (/ Landing): `hideLegend` pada `Battery24` & perbandingan 3 tuas What-If jujur dari mesin
- **Keputusan**:
  1. Menambahkan prop opsional `hideLegend?: boolean` pada `Battery24.tsx` (default `false`) agar dua baterai bertumpuk pada `WhatIfComparison` (`stage-compare`) hanya menampilkan satu legenda utuh di bagian bawah panggung tanpa duplikasi.
  2. Bagian 4 landing memakai hasil aktual `simulate(applyWhatIf(preset, ...))` dari mesin CircaDay untuk 3 tuas (`Kopi 13.00`, `HP off 22.00`, `Tidur 20 mnt`) dengan label singkat agar muat penuh tanpa scroll menyamping di `360px`.
- **Alasan**: Mencegah duplikasi legenda, menghilangkan overflow mobile `459px`, dan menjaga 100% kejujuran angka dari mesin energi.
- **Dampak**: Seluruh 5 breakpoint landing lulus `fitsFirstFold: true` dan `scrollWidth === innerWidth`.

### 2026-12-14 · Epic E2 (/hari-ini): normalisasi tampilan istilah zona & auto-resync DPR kanvas Character
- **Keputusan**:
  1. `InsightPanel.tsx` menormalisasi tampilan kata legacy `"Kritis"` / `"Puncak"` / `"Stabil"` dari respons fallback menjadi `"Kehabisan"` / `"Segar"` / `"Cukup"` di lapisan tampilan UI tanpa mengubah kontrak JSON API atau unit test backend.
  2. Warna angka panggung crimson (`text-accent`) dibatasi khusus saat zona tidur `Kehabisan` (`shownZoneAtBed === "Kritis"`), sedangkan `Mulai lelah` tetap `text-on-stage` (putih) agar aksen merah benar-benar bermakna darurat (`DESIGN.md` 7.1).
  3. Loop rAF `Character.tsx` mendeteksi perubahan `window.devicePixelRatio` secara dinamis dan menyinkronkan ulang `canvas.width`/`height` + `ctx.setTransform(dpr, ...)`, mencegah artefak blur saat perpindahan layar 1x ↔ 2x atau emulasi mobile.
- **Alasan**: Temuan nyata dari inspeksi screenshot Putaran 1 E2 (`1440-demo.png`, `1440-siang.png`, `360.png`).
- **Dampak**: Seluruh halaman yang memakai `Character` (E2–E7) otomatis mendapat perbaikan ketajaman DPR=2, dan kamus bahasa `DESIGN.md` 14 konsisten di seluruh `/hari-ini`.

### 2026-12-14 · Epic E1 v2: cairan reaktif Character, pembatas SectionDivider, & packing 3 jalur garis waktu
- **Keputusan**:
  1. Isi energi pada `Character.tsx` menggunakan **kanvas DPR-tajam penuh *edge-to-edge* berisi 600 bit menyala (`20×30`)** yang digerakkan fisika air dangkal 1D (20 kolom, pantul dinding, konservasi volume) + gradasi Bayer 4×4 + pendar puncak ombak (0 beban 600 node DOM SVG, <0,25ms/frame di 60fps, berhenti penuh saat `prefers-reduced-motion` atau tab tersembunyi). Pada bodi 24 sel `Battery24` (`globals.css` `.cell-sheen`), tiap sel menyala memakai matriks bit LED 5px murni GPU CSS (~160 bit/sel, ~3.800 bit seluruh baterai, 0 node DOM ekstra) dengan pendar terkendali dari token panggung.
  2. Menambahkan komponen `SectionDivider` (`src/components/ui/SectionDivider.tsx`) sebagai pembatas antar bagian khas CircaDay dengan 3 varian yang selaras bahasa instrumen (`ticks` skala jam, `wave` kontur kurva sirkadian 1,25px, dan `notch` baterai mikro 4 sel) tanpa gradien/glow/emoji dan hanya memakai token `DESIGN.md`.
  3. `Character` menerima prop opsional `onStage?: boolean`; saat duduk di atas panggung gelap (`#18231F`), tutup atas dan garis badan memakai `var(--on-stage-2)` (kontras > 7:1) alih-alih `var(--ink)`.
  4. Algoritma anti-tumpuk penanda pil di `BatteryTimeline.tsx` menggunakan packing multi-jalur hingga 3 baris (`rowsMap: 0 | 1 | 2`) dan label tidur siang diringkas menjadi `Tidur 20m` di layar `<sm`, sehingga seluruh pil (`Kopi`, `Tidur siang`, `HP off`, `Tidur`) tetap terlihat terpisah pada layar `360px` dan `375px`.
  5. Tiga label anotasi atas pada varian `stage-annotated` ditempatkan pada 3 titik tersebar (`currentIdx`, sel ke-12 / `48%`, dan tengah fase tidur) agar tidak pernah bertabrakan di viewport 768–1440px.
  6. **Pendar backlit terkendali pada bodi & sel baterai panggung** (atas permintaan langsung pengguna, penyimpangan kecil terukur dari larangan glow umum `DESIGN.md` 1): setiap sel aktif di atas panggung gelap memakai `box-shadow` ketat berbasis `color-mix()` dari token panggung (`stage-segar`, `stage-cukup`, `accent`) dengan intensitas yang mencerminkan tingkat energi (`Segar` paling terang, `Mulai lelah` & `Tidur` tetap redup matte) + pendar tepi sangat lembut pada `.battery-well-stage`, tanpa halo neon lebar atau warna di luar token.
  7. **Motif vektor teknis 1px di dalam kartu (`Panel` `motif="dial" | "wave" | "grid-corner"`, `Stage` `motif="dial"`), judul editorial dua bobot, & transisi tema Siang ↔ Malam GPU Radial View Transition 520ms**: seluruh vektor sudut memakai 100% token `border`/`band`/`stage-line` di dalam lapisan `overflow-hidden` terpisah agar tooltip tidak terpotong; pergantian tema memakai `document.startViewTransition()` dengan sapuan `clip-path: circle(...)` 520ms (`cubic-bezier(0.22, 1, 0.36, 1)`) dari titik tombol aktif + `flushSync` atomik di kompositor GPU (60/120fps tanpa lag, instan pada `prefers-reduced-motion`).
  8. **Penyesuaian token aksen ke merah pekat** (permintaan langsung pengguna saat review E1 v2, menyimpang terukur dari coral `#EE7F62` di `DESIGN.md` 2.1): `--accent` diubah menjadi `#D9363E` (siang, kontras ≥ 3,4:1 pada angka panggung besar `104px` di `#18231F`) / `#DC3C44` (malam), `--accent-text` menjadi `#9E1B24` (kontras 7,3:1 WCAG AAA di latar terang) / `#F27278` (6,1:1 di latar malam), dan `--cell-habis` menjadi `#DF4A52` / `#B82B33` agar zona `Kehabisan` & pendar bit merah tampil pekat dan tegas.
  9. **E1-fix aksesibilitas & kinerja**: pembeda buta warna non-warna pada sel `Battery24` (`Kehabisan`: arsir 135° + berlian `◆` 5px; `Mulai lelah`: garis datar `—`; serasi di legenda), batas ketat **maks 2 baris** penanda garis waktu di mobile 360/375px, strip tugas interaktif + legenda `Tugas`, dan fallback otomatis kinerja `Character` (`data-perf-mode="static-fallback"` bila `hardwareConcurrency <= 2` / `saveData` / `<27fps`).
- **Alasan**: Memenuhi masukan review langsung pengguna untuk pembatas section yang kreatif, isi tokoh baterai yang reaktif seperti cairan, serta kesan instrumen backlit yang hidup pada baterai, sekaligus memperbaiki temuan inspeksi screenshot G2 Putaran 1 & 2a di Chrome CDP (`1440px` & `375px`).
- **Dampak**: Seluruh 5 varian `Battery24`, 8 ekspresi `Character` berair reaktif, `SectionDivider`, dan penanda seret lulus audit visual & gerak tanpa tumpang tindih di seluruh breakpoint.

### 2026-12-14 · Rekomendasi takaran & jam kafein harian di panel Kopi hari ini (dari branch `origin/mediapipe`)
- **Keputusan**: Menambahkan modul murni `src/lib/caffeinePlan.ts` (`recommendCaffeinePlan`) yang menghitung kisaran aman harian berdasarkan `caffeineSensitivity` (`tinggi` 120 mg, `normal` 200 mg, `rendah` 250 mg), waktu paruh efektif, jam tugas berat pertama, *circadian dip* sesuai `chronotype`, serta sisa kafein saat tidur `<= 50 mg`; lalu menampilkannya di `CaffeineSection.tsx` beserta tombol tambah cepat 1 klik dan menghapus pemakaian ikon `Zap` di komponen tersebut.
- **Alasan**: Pengguna meminta saran jumlah kafein harian dan jam minumnya agar tetap selaras dengan kurva baterai dan tidak mengganggu kesiapan tidur, tanpa mengubah rumus inti `src/lib/engine/engine.ts` maupun menambah klaim medis.
- **Dampak**: Panel **Kopi hari ini** di `/hari-ini` menampilkan progres takaran (`consumedMg / dailyMaxMg`), ringkasan waktu & takaran non-medis, dan hingga 2 tombol tambah cepat sesuai jam rekomendasi (`40px+`, tanpa hex literal).

### 2026-12-14 · Perbaikan siklus hidup kamera `/recovery`, filter log TFLite, & kalibrasi scan kelelahan (dari branch `origin/mediapipe`)
- **Keputusan**:
  1. Memperbaiki `RecoveryClient.tsx`: menghapus `phase` dari dependency `useEffect` cleanup sensor (memakai `phaseRef`), menambah fase `"loading"`, menurunkan interval deteksi kamera ke `60` ms, dan menambahkan overlay `<canvas>` titik landmark wajah (`--cell-segar`, tetap terlihat saat video disembunyikan).
  2. Menyaring log info C++/WASM MediaPipe (`INFO: Created TensorFlow Lite...`, `[IW]0000`) di `faceLandmarker.ts` agar tidak memicu Next.js Dev Overlay merah.
  3. Mengkalibrasi `computeFatigueFromFrames()` (histeresis kedipan `0.42/0.30`, PERCLOS kontinu untuk mata sayu, normalisasi `eyeSquint`/`browDown`/`jawOpen`, sampling `45` ms di `FatigueScanDialog.tsx`) dan menyelaraskan `extractHeadAngles()` dengan sumbu kamera depan (`r02`, `r12`, `r22`).
- **Alasan**: Kamera/mikrofon di `/recovery` sebelumnya langsung mati saat transisi ke `phase = "running"` karena cleanup `useEffect` ikut terpanggil; ambang biner `0.7` dan sampling `120` ms melewatkan kedipan & mata sayu sehingga skor lelah selalu rendah (`6`); serta log `INFO:` dari Emscripten dianggap error di mode dev.
- **Dampak**: Kamera `/recovery` terbuka normal untuk Peregangan Leher & Senam Mata, banner merah dev hilang, dan Indeks Kelelahan membedakan wajah segar (< 25) vs sayu/lelah (>= 35).

### 2026-12-14 · Aset lokal MediaPipe, fallback GPU→CPU, & perbaikan lirik horizontal (dari branch `origin/mediapipe`)
- **Keputusan**:
  1. Menambahkan skrip `tools/setup-mediapipe.mjs` (`npm run setup:mediapipe`) untuk menyalin 4 berkas WASM dari `@mediapipe/tasks-vision/wasm` dan mengunduh `face_landmarker.task` ke `public/mediapipe/`.
  2. Memusatkan pemuatan lazy di `src/lib/sensors/faceLandmarker.ts` (`createFaceLandmarker`, `waitForVideoElement`) dengan fallback otomatis `delegate: "GPU"` → `"CPU"` serta timestamp monotonik dan guard dimensi video (`videoWidth > 0`) di `FatigueScanDialog.tsx` dan `RecoveryClient.tsx`.
  3. Memperbaiki `isStepConditionMet()` (`src/lib/sensors/recoveryVerify.ts`) untuk `eyeLookOut` dan `eyeLookIn`: memakai `Math.max(left, right)` karena lirik horizontal bersifat konjugat (hanya satu mata ke luar/dalam saat melirik), sementara `eyeBlink`/`eyeLookUp` tetap dirata-rata bilateral.
  4. Melonggarkan CSP di `next.config.ts` (`connect-src 'self' blob: data: ...` dan `worker-src 'self' blob:`) agar WASM/WebGL/Worker MediaPipe tidak terblokir.
  5. Menambahkan `"public/mediapipe/**"` ke `globalIgnores` di `eslint.config.mjs` agar berkas vendor Emscripten MediaPipe tidak di-lint.
- **Alasan**: Kamera sebelumnya selalu jatuh ke mode manual karena `public/mediapipe/` belum terisi, GPU delegate gagal pada sebagian driver/browser, dan lirik kiri/kanan pada Senam Mata 20-20-20 tidak pernah mencapai rata-rata 0,5 secara bersamaan.
- **Dampak**: Fitur kamera FR-11, FR-12, FR-13, dan `?debug=1` siap diuji langsung di browser (`http://localhost:3000/hari-ini` dan `/recovery`).

### 2026-12-14 · Guard non-medis pada prompt & validator output AI (`MEDICAL_CLAIM_DETECTED`) (dari branch `origin/mediapipe`)
- **Keputusan**: Memperketat `BASE_SAFETY_RULES` di `src/lib/ai/prompts.ts` (melarang diagnosis, penyebutan/kesimpulan gangguan medis maupun psikiatris, serta anjuran obat/suplemen/dosis/terapi klinis; memandu respons netral jika jurnal berisi keluhan berat) dan menambahkan validator rekursif `validateNoMedicalClaim()` (`src/lib/ai/validate.ts`) ke `runAiEndpoint()` (`src/lib/ai/pipeline.ts`).
- **Alasan**: Mencegah model Gemini kelepasan memberi diagnosis atau saran obat walau output-nya lolos skema JSON Zod, sekaligus menjaga batas klaim kesehatan PRD 1.5 & 2.2 secara deterministik di server.
- **Dampak**: Ketiga endpoint AI (`/api/ai/schedule`, `/api/ai/insight`, `/api/ai/weekly-pattern`) otomatis jatuh ke fallback lokal (`FALLBACK_LOCAL`, `reason: INVALID_OUTPUT`, `rule: MEDICAL_CLAIM_DETECTED`) bila output mengandung klaim medis, tanpa mengembalikan 5xx dan tanpa mencatat teks bebas ke `system_logs`.

### 2026-12-14 · DESIGN.md v2: arah "panggung instrumen", grid 12 kolom, kepribadian gerak
- **Keputusan**: DESIGN.md ditulis ulang menjadi v2. (1) Data energi utama tampil di **panggung gelap** `stage` di atas halaman terang (arah B, dipilih dari dua mockup A/B). (2) Token baru: `stage`, `stage-well`, `stage-line`, `on-stage`, `on-stage-2`, `focus-stage`, `sheen`, `stage-edge`, dan **ramp panggung** `stage-segar/cukup/lelah/tidur` (terang = energi; Kehabisan = `accent`). Ramp terang lama tetap untuk permukaan putih. (3) Angka panggung 104/64px, tokoh lebih besar dengan 8 ekspresi. (4) Grid 12 kolom wajib, pembagian kolom terbatas, aturan kerapian A1–A12, jarak antar bagian 96/64px. (5) Kepribadian gerak "Gerak hidup": pegas `snap/bouncy/soft`, katalog momen M1–M20, rangkaian pembuka per halaman; tokoh berkedip (M10) dan bernapas (M11) menjadi pengecualian aturan "tidak ada animasi berulang". (6) Daftar "maksimal tiap halaman" dan 20 polesan tingkat desainer. (7) G2 wajib rekaman video/GIF untuk setiap momen gerak.
- **Alasan**: UI v1 dinilai biasa, kaku, tidak modern, berantakan, dan kurang interaktif; target tim juara 1 termasuk Best Visual Aesthetics. Panggung gelap memberi satu titik fokus kuat dan membuat warna zona menyala tanpa glow; ramp pastel lama terbalik secara intuitif di latar gelap.
- **Dampak**: Pekerjaan E1 (Battery24, Character, token di `globals.css`) perlu diperbarui ke v2 sebelum E2. FRONTEND.md disinkronkan (bagian 2, 3 no. 11, 8.0, 8.1, 9.1, 20.2, 20.3). Arah bisa dikembalikan ke A (instrumen terang) dengan mengganti token panggung, tanpa mengubah struktur.

### 2026-12-14 · Epic E1: penanda garis waktu (`PhoneOff`), clamp navigasi sel, & `@layer base`
- **Keputusan**:
  1. Ikon penanda `HP off` di `BatteryTimeline.tsx` memakai `PhoneOff` dari `lucide-react` (stroke 1,75) karena `SmartphoneOff` tidak diekspor pada versi `lucide-react` terpasang; membedakannya secara jelas dari `Moon` yang dipakai untuk penanda `Tidur`.
  2. Navigasi keyboard `ArrowLeft`/`ArrowRight` pada 24 sel `Battery24` dijepit (*clamp*) di `0..23` (bukan *wrap* 23 → 0) agar selaras dengan urutan waktu linear bangun → tidur.
  3. Aturan `p { text-wrap: pretty; }` di `src/app/globals.css` dibungkus `@layer base` agar tidak menimpa utilitas Tailwind v4 `.truncate` (`white-space: nowrap`).
  4. Memisahkan gaya tombol teks `.btn-text-clean` (garis bawah hanya saat hover desktop / `:focus-visible`, sesuai DESIGN.md 8) dari tautan berjalan `.link-clean` (garis bawah 1px permanen, 2px saat hover).
  5. Halaman uji sementara `/dev/baterai` dibuat untuk verifikasi visual G2/G3 Epic E1 dan dijadwalkan dihapus di E8.
- **Alasan**: Menjaga konsistensi satu set ikon Lucide, ketelitian geometri garis waktu K9, serta memperbaiki temuan nyata dari inspeksi screenshot Putaran 1.
- **Dampak**: Seluruh komponen fondasi & `Battery24` siap dipakai langsung oleh E2 (`/hari-ini`) dan E3 (`/`).

### 2026-12-14 · Detail implementasi FE6–FE11 (OG image, jsdom test, audit web-design-guidelines)
- **Keputusan**:
  1. `src/app/opengraph-image.tsx` memakai nilai hex token `DESIGN.md` secara eksplisit karena Satori (`next/og`) tidak mengevaluasi CSS custom properties (`var(--...)`); aturan tanpa hex tetap dipatuhi 100% di seluruh `src/components/**`.
  2. `src/app/layout.tsx` menyetel `metadataBase` dari `process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"` agar URL Open Graph terselesaikan bersih tanpa peringatan build.
  3. Tes komponen React di `src/components/components.test.tsx` memakai `@testing-library/react` + `jsdom` dengan assertion Vitest bawaan tanpa `@testing-library/jest-dom@8` (karena `@testing-library/jest-dom@8` mensyaratkan Vitest ≥ 5 sementara proyek memakai Vitest v3).
  4. Menambahkan `color-scheme: light / dark`, `touch-action: manipulation` pada kontrol interaktif, serta `overscroll-behavior: none` untuk `@media (pointer: fine)` di `src/app/globals.css` dari audit `web-design-guidelines`.
- **Alasan**: Menjaga build & tes hijau bersih di Next.js 16 + Vitest 3 serta mematuhi panduan aksesibilitas dan interaksi browser modern.
- **Dampak**: 124/124 tes lulus, `next build` 22/22 rute tanpa peringatan `metadataBase`, dan audit anti-slop bersih.

### 2026-12-14 · Detail implementasi frontend (skrip tema, prerender Cache Components, ESLint)
- **Keputusan**:
  1. Skrip tema gelap blocking di `<head>` (`FRONTEND.md` 4 no. 3 & 14) dimuat dari file statis `public/theme-init.js` via `<script src="/theme-init.js" />` agar tidak memakai `dangerouslySetInnerHTML` (aturan keras `AGENTS.md`).
  2. Tanggal WIB harian di komponen klien dibaca lewat hook `useTodayIsoWib()` berbasis `useSyncExternalStore` (`src/lib/hooks/useClientClock.ts`) agar prerender Next.js 16 `cacheComponents` tidak gagal akibat `new Date()` saat SSR.
  3. Menambahkan `.agents/**` ke `globalIgnores` di `eslint.config.mjs` agar skrip internal skill desain pihak ketiga tidak ikut di-lint.
  4. Ikon penanda HP off di `Battery24` memakai `Moon` dari `lucide-react` (karena `SmartphoneOff` tidak diekspor pada versi `lucide-react` terpasang; `Moon` termasuk daftar ikon `DESIGN.md` bagian 6).
- **Alasan**: Memenuhi aturan keras tanpa `dangerouslySetInnerHTML`, menjaga `npm run build` dan `npm run lint` bersih 100%, serta menjaga token & ikon sesuai `DESIGN.md`.
- **Dampak**: Seluruh halaman frontend + 10 API route lulus `next build`, `tsc --noEmit`, `eslint`, dan 115/115 Vitest.

### 2026-12-14 · Komposisi & alur kerja UI per epic
- **Keputusan**: (1) Aturan komposisi K1–K10 wajib untuk semua halaman (FRONTEND.md 7). (2) Nilai berwaktu (kopi, HP off, tidur siang) diubah dengan **menyeret penanda di garis waktu baterai**; penanda adalah `role="slider"`, sehingga FR-22 "tiga slider" tetap terpenuhi. (3) Check-in di `/hari-ini` berupa **kalimat isian** dengan nilai yang bisa diketuk; sheet lengkap tetap ada ("Ubah semua"). (4) Pekerjaan UI dilakukan per epic E1–E8 dengan gerbang G0–G4 (FRONTEND.md 20).
- **Alasan**: Review versi pertama: patuh token tetapi terasa seperti dokumen/dashboard; agent menyelesaikan semua fase dalam ±70 menit tanpa audit nyata. Penilaian UI/UX 25% menuntut komposisi dan interaksi yang kuat.
- **Dampak**: Landing dan `/hari-ini` dibangun ulang; halaman lain disesuaikan saat epicnya. Prompt all-in-one tidak dipakai lagi.

### 2026-12-14 · Landing page di `/`, simulator pindah ke `/hari-ini` (menyimpang dari README 12.1)
- **Keputusan**: `/` menjadi landing page dengan hero berisi baterai 24 sel yang hidup (mesin asli + satu slider kopi). Simulator pindah ke `/hari-ini`. Pengunjung yang sudah pernah membuka simulator (cookie `cd_seen=1`) dialihkan dari `/` ke `/hari-ini` oleh middleware. Rincian di FRONTEND.md 8.0 dan bagian 7.
- **Alasan**: Permintaan pengguna (tim) untuk landing page yang kuat secara visual (penilaian UI/UX 25% + Best Visual Aesthetics). Hero interaktif menjaga tujuan README 12.2: juri tetap langsung mencoba simulasi tanpa login, tanpa harus klik dulu.
- **Dampak**: Skenario demo 0:00 menjadi "buka URL → geser slider kopi di hero → Buka simulator". Tautan internal "Hari ini" menuju `/hari-ini`. `middleware.ts` (BE) perlu aturan pengalihan `/` → `/hari-ini` berbasis cookie; matcher middleware harus mencakup `/`.

### 2026-12-14 · Edit akun: nama panggilan & ubah kata sandi (tambahan di luar PRD)
- **Keputusan**: Panel "Akun" di `/settings` mendapat edit nama panggilan (`profiles.full_name`, kolom sudah ada) dan ubah kata sandi (`supabase.auth.updateUser` dari browser, verifikasi kata sandi lama lewat `signInWithPassword`). Tidak ada ganti email, foto profil, atau halaman `/profile`. Rincian di FRONTEND.md 8.6.1.
- **Alasan**: Pengguna yang login butuh kontrol dasar atas akunnya; tanpa perubahan schema dan tanpa endpoint baru. Ganti email ditolak karena konfirmasi email dimatikan (FR-02) dan menambah alur rawan error.
- **Dampak**: (1) `src/lib/schemas/account.ts` baru (klien). (2) **BE**: `POST /api/auth/demo` harus mengembalikan kata sandi & `full_name` akun juri ke nilai env sebelum login, karena juri bisa memanggil `updateUser` dari DevTools. (3) Supabase Auth: minimum password length = 8.

### 2026-12-14 · Arah desain dikunci (DESIGN.md & FRONTEND.md)
- **Keputusan**:
  1. Konsep visual: satu **baterai mendatar 24 sel** (satu sel per jam) + tokoh baterai bergaris sederhana sebagai identitas. Dipilih setelah 3 putaran Stitch; arah "dashboard", maskot stiker, cuaca, dan pastel warna-warni ditolak (terlalu kaku / slop / terlalu ramai).
  2. Warna: hijau bertingkat untuk zona + coral pucat `cell-habis #F6C9BC` untuk Kritis; `accent-text #B34A30` (bukan `#C4553A` dari Stitch yang hanya 4,1:1).
  3. Pembatas antar bagian: pita hero `band #E7F0EC` + panel putih satu tingkat + garis antar baris (permintaan pengguna: tampilan Stitch terasa tanpa batas). Panel tidak boleh bersarang.
  3b. Semua abu satu keluarga hue (±150–160°): `ink #1F2E29`, `ink-2 #546962` (sebelumnya `#1F2A2E` / `#56656B` berhue 196°), sesuai poles poin 4 FRONTEND.md 5.1.
  3c. Tekstur latar: hanya lanskap bukit satu hue (SVG) di penutup landing, /auth, 404, OG. Grid titik di pita hero **dihapus** (14 Des, permintaan pengguna: mengganggu). Noise, grain, halftone, foto buram ditolak (DESIGN.md 4.2).
  4. Font Gabarito (judul/angka) + Lexend (teks), via `next/font`.
  5. Label zona di UI: Segar / Cukup / Mulai lelah / Kehabisan / Tidur; kode & API tetap Puncak/Stabil/Rendah/Kritis. Istilah PRD lain diterjemahkan (DESIGN.md bagian 9).
  6. Mode What-If ("Gimana kalau"): headline ikut berganti ke hasil simulasi (mis. "Kalau kopi jam 1 siang, energimu jadi 18% saat tidur"), sel yang membaik bergaris putus-putus, tiga slider PRD 4.10 tampil langsung.
  7. Skill desain: Impeccable, UI UX Pro Max, vercel-react-best-practices, web-design-guidelines, unslop (daftar & cara pasang di AGENTS.md). Anthropic frontend-design tidak dipakai karena Impeccable sudah membangun di atasnya.
- **Penyimpangan dari PRD**: FR-41 "badge" ditampilkan sebagai teks status diam di footer (`Saran: AI aktif / saran lokal`), dan label "Fallback" (FR-28) ditampilkan sebagai "Saran lokal". Artinya sama; uji penerimaan membaca label baru ini.
- **Alasan**: Penilaian UI/UX 25% + penghargaan estetika; target semua umur; rulebook melarang template; hindari ciri AI slop.
- **Dampak**: Frontend mengikuti DESIGN.md (tampilan) dan FRONTEND.md (perilaku & halaman). Hasil Stitch hanya acuan, tidak masuk repo.

### 2026-12-14 · Detail implementasi backend F6–F11 (anon client publik, middleware, CSP)
- **Keputusan**:
  1. Menambahkan `createAnonClient()` (tanpa cookie, `persistSession: false`) di `src/lib/supabase/server.ts` khusus untuk `GET /api/cms/public` dan pembacaan template `cms_energy_tips`, agar RLS anon selalu berlaku dan respons ber-cache CDN (`Cache-Control: public, s-maxage=60, stale-while-revalidate=300`) tidak terpengaruh cookie sesi admin.
  2. Mempertahankan `src/middleware.ts` sesuai spesifikasi `BACKEND.md` bagian 2 & 5 (Next.js 16.5.1 memberi peringatan deprecate ke `proxy.ts`, tetapi tetap mendukung dan mengompilasinya).
  3. Header CSP di `next.config.ts` menambahkan `wss://*.supabase.co` di `connect-src`, `style-src 'self' 'unsafe-inline'`, `font-src 'self' data:`, dan `'unsafe-inline'` di `script-src` (ditambah `'unsafe-eval'` khusus saat `NODE_ENV=development`) untuk kompatibilitas hidrasi Next.js App Router, Tailwind, dan MediaPipe WASM.
- **Alasan**: Mencegah kebocoran data CMS nonaktif lewat CDN cache, mematuhi struktur dokumen backend, dan memastikan aplikasi Next.js + MediaPipe berjalan mulus di produksi dengan proteksi CSP & `Permissions-Policy`.
- **Dampak**: Jika tim ingin menghilangkan peringatan deprecate Next.js 16 di kemudian hari, `src/middleware.ts` dapat dimigrasi ke `src/proxy.ts` via `npx @next/codemod@canary middleware-to-proxy`.

### 2026-12-14 · Fallback `schedule` mendukung `engineInput` opsional (F4)
- **Keputusan**: Body `POST /api/ai/schedule` menerima field opsional `engineInput` (divalidasi dengan `engineInputSchema`). Jika disertakan, `fallbackSchedule()` memanggil `simulate()` dari `src/lib/engine/engine.ts` untuk menghitung ulang kurva setelah tiap penempatan tugas; jika tidak disertakan, fallback mengestimasi perubahan kurva langsung dari `energyProfile.curve` menggunakan bobot `w_tugas`.
- **Alasan**: Memenuhi catatan BACKEND.md bagian 9 agar fallback tetap akurat memakai mesin energi saat `engineInput` tersedia, namun tetap kompatibel penuh dengan kontrak minimal PRD 8.2 tanpa `engineInput`.
- **Dampak**: Klien boleh mengirim hanya kontrak minimal PRD 8.2 atau menyertakan `engineInput` untuk simulasi ulang presisi. Kedua jalur diuji di `src/lib/ai/fallback.test.ts` untuk seluruh kasus `engine.fixture.json`.

### 2026-12-14 · Setup Next.js 16 & konvensi fondasi backend (F0–F1)
- **Keputusan**:
  1. Menggunakan Next.js 16.5.1 (App Router, TypeScript, Tailwind CSS v4, ESLint, `src/`, alias `@/*`) dengan `vitest.config.ts` (alias `@/*`, `environment: "node"`).
  2. API `cookies()` dari `next/headers` dipanggil asinkron (`await cookies()`), sesuai Next.js 15+/16.
  3. Client Supabase sementara dibuat tanpa generic `<Database>` (tanpa tipe manual), disertai komentar `TODO` untuk memasang `database.types.ts` hasil `npx supabase gen types typescript` (BACKEND.md 4.3).
  4. Validasi env di `src/lib/server/env.ts` bersifat lazy via `getServerEnv()` dengan cache setelah panggilan pertama. Wajib saat dipakai: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`. Opsional: `GEMINI_API_KEY`, `GEMINI_MODEL` (kosong = jalur fallback `NO_API_KEY`), `DEMO_JUDGE_EMAIL`, `DEMO_JUDGE_PASSWORD` (dicek di `/api/auth/demo`). Browser client membaca `process.env.NEXT_PUBLIC_*` secara literal agar disisipkan Next.js ke bundle klien.
- **Alasan**: Menjaga `npx vitest run` dan `next build` tidak crash tanpa `.env.local`, memastikan kompatibilitas Next.js terbaru, dan menghindari duplikasi tipe DB manual yang cepat usang.
- **Dampak**: Semua kode server memakai `getServerEnv()` dan `await cookies()`; browser client tidak pernah mengimpor `src/lib/server/env.ts`.

### 2026-12-14 · Aturan AI netral tool: `AGENTS.md` sebagai sumber tunggal
- **Keputusan**: Aturan untuk AI assistant ditulis di `AGENTS.md`. `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`,
  dan `.cursor/rules/circaday.mdc` hanya penunjuk ke sana.
- **Alasan**: Tim memakai berbagai AI. `AGENTS.md` adalah konvensi lintas tool; aturan tidak terduplikasi dan tidak saling bertentangan.
- **Dampak**: Ubah aturan hanya di `AGENTS.md`. Untuk AI berbasis chat (web), lampirkan `AGENTS.md` + `docs/PROGRESS.md` di awal percakapan.

### 2026-12-14 · Keputusan backend tambahan (detail di BACKEND.md)
- **Login juri lewat server** (`POST /api/auth/demo`, kredensial di env `DEMO_JUDGE_*`) — agar password juri tidak ada di bundle klien. Endpoint ini tidak ada di tabel API PRD.
- **Batas harian global AI tercapai → fallback** (`reason: DAILY_CAP`), bukan 429. 429 hanya untuk batas per IP per menit.
- **CRUD `tasks` setelah login langsung via browser client** (RLS `tasks_owner`), tanpa endpoint tugas tersendiri; sinkronisasi massal tetap lewat `POST /api/logs/daily`.
- **Nama model Gemini dari env `GEMINI_MODEL`**, tidak di-hardcode.
- **Hapus akun ditolak untuk `demo_admin`** agar akun juri tidak hilang saat penjurian.

### 2026-12-14 · Engine acuan = versi kickoff (`tools/engine_reference.py`)
- **Keputusan**: Ada dua varian Python (`engine (1).py` di Downloads dan `kickoff/tools/engine_reference.py`). Dipakai versi kickoff.
- **Alasan**: Versi kickoff yang dipakai untuk membuat `engine.fixture.json` dan identik baris-per-baris dengan `engine.ts`
  (faktor layar tidak dikali `frac`, faktor lain dikali `frac`). Varian lain setara secara matematis, beda hanya cara menulis.
- **Dampak**: Tidak ada; fixture dan test tetap valid.

### 2026-12-14 · Memori proyek berbasis file di repo
- **Keputusan**: Konteks lintas sesi disimpan di `AGENTS.md` (aturan), `docs/PROGRESS.md` (status & log), dan file ini.
- **Alasan**: Ikut ter-commit ke git, bisa dibaca semua anggota tim dan semua AI tool, tanpa dependensi tambahan.
- **Dampak**: Setiap sesi kerja diakhiri dengan update PROGRESS.md.
