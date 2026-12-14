import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Character } from "@/components/battery/Character";
import { AnnotatedBattery } from "@/components/landing/AnnotatedBattery";
import { EnergyBalance } from "@/components/landing/EnergyBalance";
import { LandingCtaButton } from "@/components/landing/LandingCtaButton";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingTopBar } from "@/components/landing/LandingTopBar";
import { PrivacyDiagram } from "@/components/landing/PrivacyDiagram";
import { WhatIfComparison } from "@/components/landing/WhatIfComparison";
import { LandscapeBackdrop } from "@/components/ui/LandscapeBackdrop";
import { SectionDivider } from "@/components/ui/SectionDivider";

export const metadata: Metadata = {
  title: "CircaDay — Simulator baterai energi 24 jam",
  description:
    "CircaDay menghitung baterai energimu dari tidur, kopi, layar, dan tugas. Geser jam kopinya, lihat bedanya.",
  openGraph: {
    title: "CircaDay — Simulator baterai energi 24 jam",
    description:
      "CircaDay menghitung baterai energimu dari tidur, kopi, layar, dan tugas. Geser jam kopinya, lihat bedanya.",
    type: "website",
    locale: "id_ID",
  },
};

/**
 * Halaman Landing `/` (FRONTEND.md 8.0 & DESIGN.md v2):
 * Ritme bergantian: hero 5/7 → lebar penuh `surface` → neraca 4/8 sticky → puncak `band` perbandingan → kolom sempit privasi → penutup bukit + tokoh 96px.
 */
export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <a
        href="#isi"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:text-on-ink focus:px-4 focus:py-2 focus:text-[15px] focus:font-medium"
      >
        Lewati ke isi
      </a>

      <LandingTopBar />

      <main id="isi" className="flex-1 flex flex-col">
        {/* 1. Hero 5/7 dengan panggung instrumen stage-hero */}
        <LandingHero />

        {/* 1b. Satu baris alur (E3c): bukan kartu, tinggi maks ±64px, tiap langkah anchor */}
        <nav
          aria-label="Alur singkat menggunakan CircaDay"
          className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pb-6 lg:pb-8"
        >
          <ol className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-4 text-[15px] text-ink-2">
            <li className="flex items-center gap-2.5">
              <span className="mono-slashed text-[14px] text-ink-2">01</span>
              <a
                href="#cara-kerja"
                className="text-ink link-clean whitespace-nowrap"
              >
                Ceritakan harimu
              </a>
              <span className="hidden md:inline" aria-hidden="true">
                (isi rutinitas atau scan wajah)
              </span>
            </li>
            <li className="flex items-center gap-2.5" aria-hidden="true">
              <ArrowRight size={15} strokeWidth={1.5} absoluteStrokeWidth className="text-border hidden md:block" />
              <span className="text-border md:hidden">↓</span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="mono-slashed text-[14px] text-ink-2">02</span>
              <a
                href="#sec-24sel"
                className="text-ink link-clean whitespace-nowrap"
              >
                Lihat baterai 24 jam
              </a>
            </li>
            <li className="flex items-center gap-2.5" aria-hidden="true">
              <ArrowRight size={15} strokeWidth={1.5} absoluteStrokeWidth className="text-border hidden md:block" />
              <span className="text-border md:hidden">↓</span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="mono-slashed text-[14px] text-ink-2">03</span>
              <a
                href="#sec-whatif"
                className="text-ink link-clean whitespace-nowrap"
              >
                Lakukan sarannya
              </a>
            </li>
          </ol>
        </nav>

        <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8">
          <SectionDivider variant="ticks" accentDot />
        </div>

        {/* 2. Satu hari, 24 sel (lebar penuh surface + stage-annotated) */}
        <section
          id="cara-kerja"
          aria-labelledby="sec-24sel"
          className="bg-surface border-y border-border py-16 lg:py-24"
        >
          <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-8">
            <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-end">
              <div className="col-span-4 md:col-span-8 lg:col-span-6 flex flex-col gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="mono-slashed text-[14px] text-ink-2">01</span>
                  <h2 id="sec-24sel" className="text-page-title text-ink">
                    Satu hari,{" "}
                    <span className="font-normal text-ink-2">24 sel</span>
                  </h2>
                </div>
                <p className="text-[16px] leading-[1.6] text-ink-2 max-w-[56ch]">
                  Tidak perlu membaca grafik rumit. Satu batang baterai
                  merangkum seluruh harimu dari jam bangun sampai tidur lagi.
                  Isinya dihitung dari jam tidur, kopi, waktu layar, tugas, dan
                  hasil scan wajah atau cek bising.
                </p>
              </div>
            </div>

            <AnnotatedBattery />
          </div>
        </section>

        <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 py-4">
          <SectionDivider variant="wave" />
        </div>

        {/* 3. Neraca energi (4/8 sticky desktop, semua nilai dari DEFAULT_CONSTANTS) */}
        <section
          aria-labelledby="sec-faktor"
          className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 py-12 lg:py-20"
        >
          <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-8 items-start">
            <div className="col-span-4 md:col-span-8 lg:col-span-4 lg:sticky lg:top-24 flex flex-col gap-3">
              <div className="flex items-baseline gap-2.5">
                <span className="mono-slashed text-[14px] text-ink-2">02</span>
                <h2 id="sec-faktor" className="text-page-title text-ink">
                  Yang menguras{" "}
                  <span className="font-normal text-ink-2">
                    dan mengisi energimu
                  </span>
                </h2>
              </div>
              <p className="text-[16px] leading-[1.6] text-ink-2 max-w-[40ch]">
                Dihitung dari rumus yang sama untuk semua orang, lalu
                disesuaikan dengan profilmu.
              </p>
            </div>

            <div className="col-span-4 md:col-span-8 lg:col-span-8">
              <EnergyBalance />
            </div>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 py-4">
          <SectionDivider variant="notch" />
        </div>

        {/* 4. Satu perubahan kecil, malamnya beda (puncak halaman di pita band) */}
        <section
          aria-labelledby="sec-whatif"
          className="bg-band border-y border-border py-16 lg:py-24"
        >
          <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-8">
            <div className="flex flex-col gap-2 max-w-[60ch]">
              <div className="flex items-baseline gap-2.5">
                <span className="mono-slashed text-[14px] text-ink-2">03</span>
                <h2 id="sec-whatif" className="text-page-title text-ink">
                  Satu perubahan kecil,{" "}
                  <span className="font-normal text-ink-2">malamnya beda</span>
                </h2>
              </div>
              <p className="text-[16px] leading-[1.6] text-ink-2">
                Bandingkan contoh hari yang sama sebelum dan sesudah menggeser
                satu kebiasaan.
              </p>
            </div>

            <WhatIfComparison />

            {/* E3c: satu baris penjelasan fitur simulator */}
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 max-w-[64ch]">
              <p className="text-[16px] leading-[1.6] text-ink-2">
                Di simulator kamu juga dapat jadwal tugas yang disusun AI dan
                sesi pemulihan 30 detik.
              </p>
              <LandingCtaButton href="/hari-ini" label="Coba sendiri" />
            </div>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 py-4">
          <SectionDivider variant="ticks" />
        </div>

        {/* 5. Privasi & AI fallback (kolom sempit 760px) */}
        <section
          aria-labelledby="sec-privasi"
          className="mx-auto w-full max-w-[820px] px-4 md:px-6 lg:px-8 py-12 lg:py-20 flex flex-col gap-6"
        >
          <div className="flex items-baseline gap-2.5">
            <span className="mono-slashed text-[14px] text-ink-2">04</span>
            <h2 id="sec-privasi" className="text-page-title text-ink">
              Scan wajah 10 detik,{" "}
              <span className="font-normal text-ink-2">
                cek bising 5 detik. Semuanya di perangkatmu.
              </span>
            </h2>
          </div>

          <PrivacyDiagram />

          <div className="flex flex-col gap-3 max-w-[64ch] text-[16px] leading-[1.65] text-ink-2">
            <p>
              Pengenalan titik wajah (MediaPipe) membaca tanda lelah seperti
              kedipan dan menguap. Mikrofon mengukur tingkat bising ruangan.
              Keduanya berjalan di browser; video dan suara tidak pernah dikirim
              atau disimpan di server — yang tersimpan hanya angka. Catatan
              singkat hanya ikut dipakai jika kamu mengaktifkannya.
            </p>
            <p>
              Saran tetap muncul walau AI sedang sibuk, ditandai “Saran lokal”.
            </p>
            <div>
              <Link
                href="/privacy"
                className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean"
              >
                Baca halaman privasi
              </Link>
            </div>
          </div>

          {/* E3c: FAQ ringkas satu kolom accordion */}
          <div className="flex flex-col gap-4 pt-2">
            <h3 className="text-[18px] font-bold text-ink">
              Pertanyaan yang{" "}
              <span className="font-normal text-ink-2">sering muncul</span>
            </h3>
            <LandingFaq />
          </div>
        </section>

        {/* 6. Penutup (band + lanskap bukit satu hue + tokoh 96px berdiri tepat di puncak bukit) */}
        <section
          aria-labelledby="sec-penutup"
          className="relative overflow-hidden bg-band border-t border-border pt-16 pb-40 sm:pb-52"
        >
          <div className="relative z-10 mx-auto max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col items-start gap-5">
            <h2 id="sec-penutup" className="text-page-title text-ink">
              Mulai dari hari ini.{" "}
              <span className="font-normal text-ink-2">Tanpa akun.</span>
            </h2>
            <LandingCtaButton
              href="/hari-ini"
              label="Buka simulator"
              large
            />
          </div>

          {/* Tokoh 96px Segar berdiri di puncak bukit (DESIGN 12) */}
          <div className="pointer-events-none absolute right-6 sm:right-14 lg:right-28 bottom-[82px] sm:bottom-[118px] z-10">
            <Character
              zone="Puncak"
              fill={92}
              size={96}
              expression="Segar"
              blinking
              reactiveLiquid={false}
            />
          </div>
          <LandscapeBackdrop position="absolute" />
        </section>
      </main>

      <footer className="bg-surface border-t border-border py-5 px-4 md:px-6 lg:px-8">
        <div className="mx-auto max-w-[1200px] text-[14px] text-ink-2">
          CircaDay · Techcomfest 2027 ·{" "}
          <Link href="/privacy" className="text-ink link-clean">
            Privasi
          </Link>{" "}
          · Bukan alat medis.
        </div>
      </footer>
    </div>
  );
}
