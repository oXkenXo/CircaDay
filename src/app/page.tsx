import { AudioLines, ScanFace } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BitDivider } from "@/components/ambient/BitDivider";
import { CharacterPlayground } from "@/components/battery/CharacterPlayground";
import { AnnotatedBattery } from "@/components/landing/AnnotatedBattery";
import { EnergyBalance } from "@/components/landing/EnergyBalance";
import { LandingCtaButton } from "@/components/landing/LandingCtaButton";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingFeatures } from "@/components/landing/LandingFeatures";
import { LandingTopBar } from "@/components/landing/LandingTopBar";
import { LandingTrust } from "@/components/landing/LandingTrust";
import { OneDayScroll } from "@/components/landing/OneDayScroll";
import { SensorFlowStage } from "@/components/landing/SensorFlowStage";
import { ScrollWordReveal } from "@/components/motion/ScrollWordReveal";
import { PageTransition } from "@/components/shell/PageTransition";
import { Stage } from "@/components/ui/Stage";

export const metadata: Metadata = {
  title: "CircaDay — Simulator baterai energi 24 jam",
  description:
    "Isi rutinitas harian atau scan wajah 10 detik untuk melihat baterai energi 24 jam dan saran tindakan yang langsung bisa kamu jalankan. Tanpa akun.",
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
      <div className="min-h-[100svh] flex flex-col bg-bg text-ink">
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

          {/* Pemisah Lapisan Bit 1/3 landing: 8 segmen kapsul ramping */}
          <div className="bg-bg py-2">
            <BitDivider zone="segar" variant="pulse" />
          </div>

          {/* BAGIAN 2 (bg): Satu hari, 24 sel (12) */}
          <section
            id="cara-kerja"
            aria-labelledby="sec-24sel"
            className="bg-bg py-16 lg:py-24"
          >
            <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-7">
              <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-end">
                <div className="col-span-4 md:col-span-8 lg:col-span-8 flex flex-col gap-2.5">
                  <ScrollWordReveal
                    id="sec-24sel"
                    primary="Satu hari,"
                    secondary="24 sel"
                  />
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
                  <ScrollWordReveal
                    id="sec-faktor"
                    primary="Yang menguras"
                    secondary="dan mengisi energimu"
                  />
                  <p className="text-[16px] leading-[1.65] text-ink-2 max-w-[40ch]">
                    Arahkan kursor atau pilih satu kebiasaan di neraca untuk
                    melihat seberapa besar dampaknya terhadap baterai 24 jam
                    secara langsung.
                  </p>
                  <p className="text-[15px] leading-[1.6] text-ink-2 max-w-[40ch]">
                    Setiap angka dihitung dengan rumus yang sama seperti di
                    simulator, bukan tebakan.
                  </p>
                </div>

                <div className="col-span-4 md:col-span-8 lg:col-span-8 min-w-0">
                  <EnergyBalance />
                </div>
              </div>
            </div>
          </section>

          {/* BAGIAN 4 (bg): Scrollytelling "Satu hari, satu scroll" (pengganti perbandingan Gimana kalau) */}
          <OneDayScroll />

          {/* Pemisah Lapisan Bit 2/3 landing: skala instrumen waktu */}
          <div className="bg-bg py-2">
            <BitDivider zone="cukup" variant="ruler" />
          </div>

          {/* BAGIAN 5 (band lebar penuh): Lalu apa yang kamu dapat — 3 fitur (7+5) */}
          <LandingFeatures />

          {/* BAGIAN 6 (bg): Scan wajah 10 detik, cek bising 5 detik (7+5) */}
          <section
            id="sensor"
            aria-labelledby="sec-sensor"
            className="relative overflow-hidden bg-bg py-16 lg:py-24"
          >
            <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8">
              <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-8 items-center">
                <div className="col-span-4 md:col-span-8 lg:col-span-7 min-w-0 order-2 lg:order-1">
                  <SensorFlowStage />
                </div>

                <div className="col-span-4 md:col-span-8 lg:col-span-5 flex flex-col gap-4 order-1 lg:order-2">
                  <ScrollWordReveal
                    id="sec-sensor"
                    primary="Scan wajah 10 detik,"
                    secondary="cek bising 5 detik"
                  />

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

          {/* Pemisah Lapisan Bit 3/3 landing: kurva sirkadian tunggal */}
          <div className="bg-bg py-2">
            <BitDivider zone="segar" variant="horizon" />
          </div>

          {/* BAGIAN 7 (band lebar penuh): Kenalan dengan tokohmu (5+7) — setelah sensor, sebelum FAQ */}
          <section
            id="tokoh"
            aria-labelledby="sec-tokoh"
            className="bg-band border-y border-border py-16 lg:py-24"
          >
            <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8">
              <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-8 items-center">
                <div className="col-span-4 md:col-span-8 lg:col-span-5 flex flex-col gap-4">
                  <ScrollWordReveal
                    id="sec-tokoh"
                    primary="Kenalan"
                    secondary="dengan tokohmu"
                  />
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
                  <ScrollWordReveal
                    id="sec-faq"
                    primary="Pertanyaan"
                    secondary="yang sering muncul"
                  />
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
                    <ScrollWordReveal
                      primary="Mulai dari hari ini,"
                      secondary="tanpa akun"
                      className="text-page-title text-on-stage"
                      secondaryClassName="font-normal text-on-stage-2"
                    />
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
