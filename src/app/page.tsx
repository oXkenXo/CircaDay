import { AudioLines, ScanFace } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CharacterPlayground } from "@/components/battery/CharacterPlayground";
import { AnnotatedBattery } from "@/components/landing/AnnotatedBattery";
import { EnergyBalance } from "@/components/landing/EnergyBalance";
import { LandingCtaButton } from "@/components/landing/LandingCtaButton";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingFeatures } from "@/components/landing/LandingFeatures";
import { LandingTopBar } from "@/components/landing/LandingTopBar";
import { LandingTrust } from "@/components/landing/LandingTrust";
import { SensorFlowStage } from "@/components/landing/SensorFlowStage";
import { WhatIfComparison } from "@/components/landing/WhatIfComparison";
import { PageTransition } from "@/components/shell/PageTransition";
import { AccentVector } from "@/components/ui/AccentVector";
import { Stage } from "@/components/ui/Stage";

export const metadata: Metadata = {
  title: "CircaDay — Simulator baterai energi 24 jam",
  description:
    "Isi rutinitas harian atau scan wajah 10 detik untuk melihat baterai energi 24 jam dan saran tindakan yang langsung bisa kamu jalankan. Tanpa akun, bukan alat medis.",
  openGraph: {
    title: "CircaDay — Simulator baterai energi 24 jam",
    description:
      "Isi rutinitas harian atau scan wajah 10 detik untuk melihat baterai energi 24 jam dan saran tindakan harian.",
    type: "website",
    locale: "id_ID",
  },
};

/**
 * Halaman Landing `/` (revisi 14 Des: DESIGN 4.2, 4.7, 4.8, 8.4, 9.4–9.6):
 * - Tepat 7 bagian dalam wadah max-w-[1200px] grid 12 kolom bergantian
 * - Pemisah bagian murni lewat pergantian latar lebar penuh bg ↔ band (tanpa SectionDivider, tanpa motif, tanpa nomor indeks)
 * - Tepat 3 tanda khas bentuk 4.7: (1) sudut terpotong kanan atas di semua Stage, (2) blok offset band 12px di Hero Stage,
 *   (3) kutub baterai di CTA penutup Stage (tanpa Battery24 & tanpa tokoh).
 */
export default function LandingPage() {
  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col bg-bg text-ink">
        <a
          href="#isi"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:text-on-ink focus:px-4 focus:py-2 focus:text-[15px] focus:font-medium"
        >
          Lewati ke isi
        </a>

        <LandingTopBar />

        <main id="isi" className="flex-1 flex flex-col">
          {/* BAGIAN 1 (bg): Hero 5+7 + 1 baris alur anchor tanpa nomor */}
          <LandingHero />

          {/* BAGIAN 2 (bg): Satu hari, 24 sel (12) */}
          <section
            id="cara-kerja"
            aria-labelledby="sec-24sel"
            className="bg-bg py-16 lg:py-24"
          >
            <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-7">
              <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-end">
                <div className="col-span-4 md:col-span-8 lg:col-span-8 flex flex-col gap-2.5">
                  <h2 id="sec-24sel" className="text-page-title text-ink">
                    Satu hari,{" "}
                    <span className="font-normal text-ink-2">24 sel</span>
                  </h2>
                  <p className="text-[16px] leading-[1.65] text-ink-2 max-w-[64ch]">
                    Satu batang baterai merangkum seluruh harimu dari jam bangun
                    sampai tidur lagi tanpa grafik yang rumit. Semua sel dihitung
                    dari jam tidur, kopi, durasi layar, daftar tugas, serta hasil
                    scan wajah atau cek bising bila kamu menyalakannya.
                  </p>
                </div>
              </div>

              <AnnotatedBattery />
            </div>
          </section>

          {/* BAGIAN 3 (band lebar penuh): Yang menguras dan mengisi sebagai neraca (4+8) */}
          <section
            id="neraca"
            aria-labelledby="sec-faktor"
            className="bg-band border-y border-border py-16 lg:py-24"
          >
            <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8">
              <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-8 items-start">
                <div className="col-span-4 md:col-span-8 lg:col-span-4 lg:sticky lg:top-24 flex flex-col gap-3">
                  <h2 id="sec-faktor" className="text-page-title text-ink">
                    Yang menguras{" "}
                    <span className="font-normal text-ink-2">
                      dan mengisi energimu
                    </span>
                  </h2>
                  <p className="text-[16px] leading-[1.65] text-ink-2 max-w-[40ch]">
                    Arahkan kursor atau pilih satu kebiasaan di neraca untuk
                    melihat seberapa besar dampaknya terhadap baterai 24 jam
                    secara langsung.
                  </p>
                  <p className="text-[15px] leading-[1.6] text-ink-2 max-w-[40ch]">
                    Setiap angka dihitung dengan rumus yang sama seperti di
                    simulator, bukan perkiraan kasar.
                  </p>
                </div>

                <div className="col-span-4 md:col-span-8 lg:col-span-8 min-w-0">
                  <EnergyBalance />
                </div>
              </div>
            </div>
          </section>

          {/* BAGIAN 4 (bg): Satu perubahan kecil (12) */}
          <section
            id="perubahan"
            aria-labelledby="sec-whatif"
            className="bg-bg py-16 lg:py-24"
          >
            <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-7">
              <div className="flex flex-col gap-2 max-w-[64ch]">
                <h2 id="sec-whatif" className="text-page-title text-ink">
                  Satu perubahan kecil,{" "}
                  <span className="font-normal text-ink-2">malamnya beda</span>
                </h2>
                <p className="text-[16px] leading-[1.65] text-ink-2">
                  Bandingkan contoh hari yang sama sebelum dan sesudah menggeser
                  satu kebiasaan.
                </p>
              </div>

              <WhatIfComparison />
            </div>
          </section>

          {/* BAGIAN 5 (band lebar penuh): Lalu apa yang kamu dapat — 3 fitur (7+5) */}
          <LandingFeatures />

          {/* BAGIAN 6 (bg): Scan wajah 10 detik, cek bising 5 detik (7+5) */}
          <section
            id="sensor"
            aria-labelledby="sec-sensor"
            className="relative overflow-hidden bg-bg py-16 lg:py-24"
          >
            {/* Vektor kreatif ruang sepi 2/2 (DESIGN 4.9): rasi-wajah di ruang kosong kanan bawah, di luar panggung & tidak di belakang teks */}
            <AccentVector
              variant="rasi-wajah"
              className="hidden lg:block absolute right-6 xl:right-14 bottom-4 w-[176px] xl:w-[196px] z-0"
            />
            <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8">
              <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-8 items-center">
                <div className="col-span-4 md:col-span-8 lg:col-span-7 min-w-0 order-2 lg:order-1">
                  <SensorFlowStage />
                </div>

                <div className="col-span-4 md:col-span-8 lg:col-span-5 flex flex-col gap-4 order-1 lg:order-2">
                  <h2 id="sec-sensor" className="text-page-title text-ink">
                    Scan wajah 10 detik,{" "}
                    <span className="font-normal text-ink-2">
                      cek bising 5 detik
                    </span>
                  </h2>

                  <p className="text-[16px] leading-[1.65] text-ink-2 max-w-[52ch]">
                    Malas menebak sendiri seberapa lelah kamu hari ini? Scan
                    wajah 10 detik membaca kedipan dan menguap dari kamera,
                    langsung di browser, sementara cek mikrofon mengukur tingkat
                    bising ruangan selama 5 detik.
                  </p>

                  <p className="text-[16px] leading-[1.65] text-ink-2 max-w-[52ch]">
                    Kamera dan mikrofon mati otomatis begitu selesai. Video dan
                    suara tidak pernah keluar dari perangkatmu, dan keduanya
                    opsional karena mode manual selalu tersedia.
                  </p>

                  <p className="text-[14px] leading-[1.55] text-ink-2 max-w-[52ch]">
                    Teknologi di belakangnya: model MediaPipe untuk wajah dan Web
                    Audio untuk suara, keduanya berjalan di perangkatmu.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href="/hari-ini?scan=wajah"
                      className="btn-press btn-trim inline-flex items-center gap-2 h-12 px-5 rounded-full bg-ink text-on-ink font-medium text-[15px] no-underline whitespace-nowrap"
                    >
                      <ScanFace
                        size={18}
                        strokeWidth={1.75}
                        absoluteStrokeWidth
                        aria-hidden="true"
                      />
                      <span>Coba scan wajah</span>
                    </Link>
                    <Link
                      href="/hari-ini?scan=bising"
                      className="btn-press btn-trim inline-flex items-center gap-2 h-12 px-5 rounded-full border border-border bg-surface text-ink hover:border-ink-2 font-medium text-[15px] no-underline whitespace-nowrap transition-colors"
                    >
                      <AudioLines
                        size={18}
                        strokeWidth={1.75}
                        absoluteStrokeWidth
                        aria-hidden="true"
                      />
                      <span>Coba cek bising</span>
                    </Link>
                  </div>

                  <div>
                    <Link
                      href="/privacy"
                      className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean"
                    >
                      Baca rincian privasi
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* BAGIAN 7 (band lebar penuh): Kenalan dengan tokohmu (5+7) — setelah sensor, sebelum FAQ */}
          <section
            id="tokoh"
            aria-labelledby="sec-tokoh"
            className="bg-band border-y border-border py-16 lg:py-24"
          >
            <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8">
              <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-8 items-center">
                <div className="col-span-4 md:col-span-8 lg:col-span-5 flex flex-col gap-4">
                  <h2 id="sec-tokoh" className="text-page-title text-ink">
                    Kenalan{" "}
                    <span className="font-normal text-ink-2">
                      dengan tokohmu
                    </span>
                  </h2>
                  <p className="text-[16px] leading-[1.65] text-ink-2 max-w-[48ch]">
                    Tokoh baterai ini ikut bereaksi terhadap kondisi energimu
                    sepanjang hari: stabil saat segar, kaget ketika energi turun
                    tajam, dan lega setelah sesi pemulihan selesai.
                  </p>
                  <p className="text-[16px] leading-[1.65] text-ink-2 max-w-[48ch]">
                    Di dalam aplikasi, tokoh ini hanya muncul di panggung utama
                    Hari ini dan saat sesi Pemulihan agar perhatianmu tetap
                    tertuju pada data.
                  </p>
                </div>

                <div className="col-span-4 md:col-span-8 lg:col-span-7 min-w-0">
                  <Stage
                    ariaLabel="Pemilih ekspresi tokoh baterai CircaDay"
                    className="!p-5 sm:!p-7"
                  >
                    <CharacterPlayground size={148} />
                  </Stage>
                </div>
              </div>
            </div>
          </section>

          {/* BAGIAN 8 (bg): Kenapa bisa dipercaya (7+5, FR-47) */}
          <LandingTrust />

          {/* BAGIAN 9 (bg): FAQ (4+8) + CTA akhir Stage lebar penuh dengan kutub baterai & TANPA tokoh */}
          <section
            id="faq"
            aria-labelledby="sec-faq"
            className="bg-band border-y border-border py-16 lg:py-24"
          >
            <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-16 lg:gap-24">
              <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-8 items-start">
                <div className="col-span-4 md:col-span-8 lg:col-span-4 lg:sticky lg:top-24 flex flex-col gap-3">
                  <h2 id="sec-faq" className="text-page-title text-ink">
                    Pertanyaan{" "}
                    <span className="font-normal text-ink-2">
                      yang sering muncul
                    </span>
                  </h2>
                  <p className="text-[16px] leading-[1.65] text-ink-2 max-w-[38ch]">
                    Jawaban singkat tentang cara kerja mesin energi, privasi
                    sensor, dan batas penggunaan aplikasi.
                  </p>
                </div>

                <div className="col-span-4 md:col-span-8 lg:col-span-8 min-w-0">
                  <LandingFaq />
                </div>
              </div>

              {/* CTA akhir: Stage lebar penuh + kutub baterai 4.7 (tanpa Battery24 & tanpa tokoh) */}
              <Stage
                ariaLabel="Mulai memakai simulator CircaDay"
                batteryTerminal
                className="!p-7 sm:!p-10 lg:!p-12"
              >
                <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-center">
                  <div className="col-span-4 md:col-span-8 lg:col-span-8 flex flex-col gap-3">
                    <h2 className="text-page-title text-on-stage">
                      Mulai dari hari ini,{" "}
                      <span className="font-normal text-on-stage-2">
                        tanpa akun
                      </span>
                    </h2>
                    <p className="text-[16px] leading-[1.65] text-on-stage-2 max-w-[54ch]">
                      Isi jam tidur dan kopimu dalam kurang dari semenit, lihat
                      kapan baterai energimu turun, lalu pilih satu kebiasaan
                      yang paling masuk akal untuk digeser hari ini.
                    </p>
                  </div>

                  <div className="col-span-4 md:col-span-8 lg:col-span-4 flex flex-wrap lg:flex-col items-start lg:items-end gap-3">
                    <LandingCtaButton
                      href="/hari-ini"
                      label="Coba simulatornya"
                      large
                      surface="stage"
                    />
                    <Link
                      href="/hari-ini?demo=1"
                      className="inline-flex items-center min-h-11 text-[15px] font-medium text-on-stage-2 hover:text-on-stage link-clean"
                    >
                      Lihat contoh hari
                    </Link>
                  </div>
                </div>
              </Stage>
            </div>
          </section>
        </main>

        <footer className="bg-surface border-t border-border py-5 px-4 md:px-6 lg:px-8">
          <div className="mx-auto max-w-[1200px] flex flex-wrap items-center justify-between gap-3 text-[14px] text-ink-2">
            <span>CircaDay · Techcomfest 2027 · Bukan alat medis.</span>
            <div className="flex items-center gap-4">
              <Link href="/privacy" className="text-ink link-clean">
                Privasi
              </Link>
              <Link href="/hari-ini" className="text-ink link-clean">
                Simulator
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
}
