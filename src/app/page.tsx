import type { Metadata } from "next";
import Link from "next/link";
import { MiniBattery } from "@/components/battery/Battery24";
import { AnnotatedBattery } from "@/components/landing/AnnotatedBattery";
import { LandingCtaButton } from "@/components/landing/LandingCtaButton";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingTopBar } from "@/components/landing/LandingTopBar";
import { PrivacyDiagram } from "@/components/landing/PrivacyDiagram";
import { LandscapeBackdrop } from "@/components/ui/LandscapeBackdrop";
import {
  DEFAULT_RECOVERY_PROTOCOLS,
  DEFAULT_SCENARIOS,
} from "@/lib/cms/fallback";
import {
  applyWhatIf,
  DEFAULT_CONSTANTS,
  simulate,
} from "@/lib/engine/engine";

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

function scaleToCells(value: number, maxRef: number): number {
  return Math.min(4, Math.max(1, Math.round((value / maxRef) * 4)));
}

function MiniFactorCells({
  filled,
  tone,
}: {
  filled: number;
  tone: "drain" | "fill";
}) {
  const fillClass = tone === "drain" ? "bg-cell-habis border-accent-text/40" : "bg-cell-segar border-ink/20";
  return (
    <span
      className="inline-flex items-center gap-1 shrink-0"
      aria-label={`Pengaruh ${filled} dari 4`}
    >
      {[1, 2, 3, 4].map((idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`w-3.5 h-5 rounded-[3px] border ${
            idx <= filled ? fillClass : "bg-bg border-border"
          }`}
        />
      ))}
    </span>
  );
}

/**
 * Halaman Landing `/` (FRONTEND.md 8.0):
 * Server Component dengan hanya hero sebagai Client Component.
 * Semua angka perbandingan dihitung langsung dari mesin energi saat build.
 */
export default function LandingPage() {
  const preset = DEFAULT_SCENARIOS[0].payload;
  const baseSim = simulate(preset);
  const shiftedSim = simulate(applyWhatIf(preset, { lastCaffeineTime: 13 }));

  const c = DEFAULT_CONSTANTS;
  const avgRecoveryBoost =
    DEFAULT_RECOVERY_PROTOCOLS.reduce((sum, p) => sum + p.energy_boost, 0) /
    DEFAULT_RECOVERY_PROTOCOLS.length;

  const drainFactors = [
    {
      name: "Kurang tidur",
      desc: "Setiap jam kurang dari target langsung menurunkan kapasitas awal baterai sejak bangun.",
      level: scaleToCells(c.k_tidur * 3, 30),
    },
    {
      name: "Layar sampai larut",
      desc: "Durasi layar panjang menguras pelan tiap jam dan menekan kesiapan tidur di malam hari.",
      level: scaleToCells(c.w_layar * c.I_layar.tinggi * 10 + c.P_layar_0 / 2, 30),
    },
    {
      name: "Tugas berat",
      desc: "Pekerjaan dengan beban fokus tinggi mengambil daya lebih besar daripada tugas ringan.",
      level: scaleToCells(c.w_tugas.heavy * 2, 20),
    },
    {
      name: "Ruangan bising",
      desc: "Suara latar yang keras menambah beban kognitif pada jam saat kamu bekerja.",
      level: scaleToCells(c.P_bising.Bising * c.dur_bising, 18),
    },
  ];

  const fillFactors = [
    {
      name: "Tidur cukup",
      desc: "Memenuhi target tidur membuat pagi dimulai dari daya penuh tanpa utang energi.",
      level: scaleToCells(c.R_tidur * 8, 100),
      note: null,
    },
    {
      name: "Tidur siang",
      desc: "Istirahat pendek di tengah hari meredam penurunan alami di sore hari.",
      level: scaleToCells(c.R_nap_max, 24),
      note: null,
    },
    {
      name: "Sesi pemulihan 30 detik",
      desc: "Peregangan leher, senam mata, atau napas kotak memberi dorongan daya singkat.",
      level: scaleToCells(avgRecoveryBoost, 40),
      note: null,
    },
    {
      name: "Kopi (sementara)",
      desc: "Menahan kantuk dalam waktu dekat, tetapi sisa kafein di malam hari mengganggu tidur.",
      level: scaleToCells(c.cap_kafein * 3, 24),
      note: "naik, lalu turun lagi",
    },
  ];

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
        {/* 1. Hero interaktif */}
        <LandingHero />

        {/* 2. Satu hari, 24 sel */}
        <section
          id="cara-kerja"
          aria-labelledby="sec-24sel"
          className="mx-auto w-full max-w-[1120px] px-4 md:px-6 lg:px-8 py-14 lg:py-20 flex flex-col gap-6"
        >
          <div className="flex flex-col gap-2 max-w-[60ch]">
            <h2 id="sec-24sel" className="text-page-title text-ink">
              Satu hari, 24 sel
            </h2>
            <p className="text-[16px] text-ink-2">
              Tidak perlu membaca grafik rumit. Satu batang baterai merangkum
              seluruh harimu dari jam bangun sampai tidur lagi.
            </p>
          </div>
          <AnnotatedBattery />
        </section>

        {/* 3. Yang menguras dan mengisi energimu */}
        <section
          aria-labelledby="sec-faktor"
          className="mx-auto w-full max-w-[1120px] px-4 md:px-6 lg:px-8 py-12 lg:py-16 flex flex-col gap-6 border-t border-border"
        >
          <h2 id="sec-faktor" className="text-page-title text-ink">
            Yang menguras dan mengisi energimu
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <article className="rounded-[16px] bg-surface border border-border p-5 md:p-6 flex flex-col gap-4">
              <h3 className="text-section-title text-ink">Menguras</h3>
              <ul className="divide-y divide-border">
                {drainFactors.map((item) => (
                  <li key={item.name} className="py-3.5 first:pt-0 last:pb-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[16px] font-medium text-ink">
                        {item.name}
                      </span>
                      <MiniFactorCells filled={item.level} tone="drain" />
                    </div>
                    <p className="text-[15px] text-ink-2">{item.desc}</p>
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-[16px] bg-surface border border-border p-5 md:p-6 flex flex-col gap-4">
              <h3 className="text-section-title text-ink">Mengisi</h3>
              <ul className="divide-y divide-border">
                {fillFactors.map((item) => (
                  <li key={item.name} className="py-3.5 first:pt-0 last:pb-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[16px] font-medium text-ink">
                        {item.name}
                      </span>
                      <div className="flex items-center gap-2.5">
                        <MiniFactorCells filled={item.level} tone="fill" />
                        {item.note ? (
                          <span className="text-[13px] text-ink-2">
                            {item.note}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <p className="text-[15px] text-ink-2">{item.desc}</p>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* 4. Gimana kalau (perbandingan nyata dari mesin saat build) */}
        <section
          aria-labelledby="sec-whatif"
          className="mx-auto w-full max-w-[1120px] px-4 md:px-6 lg:px-8 py-12 lg:py-16 flex flex-col gap-6 border-t border-border"
        >
          <h2 id="sec-whatif" className="text-page-title text-ink">
            Satu perubahan kecil, malamnya beda
          </h2>

          <div className="rounded-[16px] bg-surface border border-border p-5 md:p-6 flex flex-col divide-y divide-border">
            <div className="py-4 first:pt-0 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <span className="text-[16px] font-medium text-ink md:w-56 shrink-0">
                Hari ini
              </span>
              <MiniBattery result={baseSim} />
              <span className="text-[15px] text-ink-2 tabular md:text-right md:ml-auto">
                <strong className="font-medium text-accent-text">
                  {Math.round(baseSim.energyAtBed)}%
                </strong>{" "}
                saat tidur · kesiapan{" "}
                <strong className="font-medium text-ink">
                  {Math.round(baseSim.sleepReadiness)}
                </strong>
              </span>
            </div>

            <div className="py-4 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <span className="text-[16px] font-medium text-ink md:w-56 shrink-0">
                Kalau kopi jam 1 siang
              </span>
              <MiniBattery result={baseSim} compareResult={shiftedSim} />
              <span className="text-[15px] text-ink-2 tabular md:text-right md:ml-auto">
                <strong className="font-medium text-ink">
                  {Math.round(shiftedSim.energyAtBed)}%
                </strong>{" "}
                saat tidur · kesiapan{" "}
                <strong className="font-medium text-ink">
                  {Math.round(shiftedSim.sleepReadiness)}
                </strong>
              </span>
            </div>
          </div>

          <p className="text-[14px] text-ink-2">
            Sel bergaris putus menandai jam yang membaik. Angka dari mesin
            CircaDay untuk contoh hari yang sama.
          </p>
        </section>

        {/* 5. Privasi & AI fallback */}
        <section
          aria-labelledby="sec-privasi"
          className="mx-auto w-full max-w-[1120px] px-4 md:px-6 lg:px-8 py-12 lg:py-16 flex flex-col gap-6 border-t border-border"
        >
          <h2 id="sec-privasi" className="text-page-title text-ink">
            Kamera dan mikrofon tetap di perangkatmu
          </h2>

          <PrivacyDiagram />

          <div className="flex flex-col gap-3 max-w-[65ch] text-[16px] text-ink-2">
            <p>
              Scan wajah untuk kelelahan dan cek kebisingan ruangan diolah
              sepenuhnya di browser. Video dan suara tidak pernah dikirim atau
              disimpan di server; catatan singkat hanya ikut dipakai jika kamu
              mengaktifkannya.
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
        </section>

        {/* 6. Penutup (band + lanskap bukit satu hue) */}
        <section
          aria-labelledby="sec-penutup"
          className="relative overflow-hidden bg-band border-t border-border pt-14 pb-32 sm:pb-44"
        >
          <div className="relative z-10 mx-auto max-w-[1120px] px-4 md:px-6 lg:px-8 flex flex-col items-start gap-5">
            <h2 id="sec-penutup" className="text-page-title text-ink">
              Mulai dari hari ini. Tanpa akun.
            </h2>
            <LandingCtaButton href="/hari-ini" label="Buka simulator" large />
          </div>
          <LandscapeBackdrop position="absolute" />
        </section>
      </main>

      <footer className="bg-surface border-t border-border py-5 px-4 md:px-6 lg:px-8">
        <div className="mx-auto max-w-[1120px] text-[14px] text-ink-2">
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
