import type { Metadata } from "next";
import { CaraKerjaStage } from "@/components/how/CaraKerjaStage";
import { PageTransition } from "@/components/shell/PageTransition";
import { Stage } from "@/components/ui/Stage";
import { DEFAULT_CONSTANTS } from "@/lib/engine/engine";
import { FACTORS, FACTOR_ORDER, BIBLIOGRAPHY } from "@/lib/howItWorks";

export const metadata: Metadata = {
  title: "Cara kerja — CircaDay",
  description:
    "Bagaimana CircaDay menghitung baterai energi 24 jam: rumus dalam bahasa biasa, faktor dan sumbernya, serta yang belum kami klaim.",
};

/**
 * Halaman `/cara-kerja` (FR-47, FRONTEND.md 8.11):
 * panggung sakelar faktor → rumus bahasa biasa per faktor (#faktor) → "Yang belum kami klaim" → pustaka.
 * Tanpa tokoh, tanpa vektor (halaman kerja penjelasan). Sitasi dicek ulang tim (README 4.0).
 */
export default function CaraKerjaPage() {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-8 lg:pt-12 pb-20 text-ink">
        <header className="flex flex-col gap-2.5 max-w-[64ch]">
          <h1 className="text-page-title text-ink">
            Cara kerja{" "}
            <span className="font-normal text-ink-2">dan dasar ilmiahnya</span>
          </h1>
          <p className="text-[17px] leading-[1.6] text-ink-2">
            Struktur rumusnya mengikuti riset tidur yang mapan. Bobot angkanya
            masih perkiraan awal dan bisa dikalibrasi — dua hal itu kami
            tuliskan apa adanya.
          </p>
        </header>

        {/* Bintang: panggung sakelar faktor */}
        <div className="mt-8 lg:mt-10">
          <Stage
            ariaLabel="Peraga baterai contoh dengan sakelar faktor"
            className="!p-5 sm:!p-6"
          >
            <CaraKerjaStage K={DEFAULT_CONSTANTS} />
          </Stage>
        </div>

        {/* Rumus dalam bahasa biasa, satu baris per faktor (#faktor) */}
        <section
          id="faktor"
          aria-labelledby="h-faktor"
          className="mt-12 lg:mt-16 flex flex-col gap-2 max-w-[64ch]"
        >
          <h2 id="h-faktor" className="text-section-title text-ink">
            Rumusnya{" "}
            <span className="font-normal text-ink-2">dalam bahasa biasa</span>
          </h2>
          <p className="text-[15px] text-ink-2 leading-[1.6]">
            Energi jam ini = energi jam lalu − kuras terjaga − kuras layar −
            kuras bising − kuras lelah + dorongan kafein + pengisian tidur
            siang. Rinciannya per faktor:
          </p>
        </section>

        <div className="mt-6 flex flex-col divide-y divide-border border-y border-border max-w-[820px]">
          {FACTOR_ORDER.map((id) => {
            const f = FACTORS[id];
            return (
              <article
                key={id}
                id={f.id}
                className="scroll-mt-24 py-6 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6"
              >
                <h3 className="md:col-span-3 text-[17px] font-semibold tracking-[-0.01em] text-ink">
                  {f.label}
                </h3>
                <div className="md:col-span-9 flex flex-col gap-2 min-w-0">
                  <p className="text-[16px] leading-[1.6] text-ink-2">
                    {f.finding}
                  </p>
                  <p className="text-[15px] leading-[1.6] text-ink">
                    CircaDay menghitungnya: {f.how}
                  </p>
                  <p className="text-[14px] text-ink-2 leading-[1.5]">
                    Sumber: {f.sourceFull}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Yang belum kami klaim */}
        <section
          id="belum-klaim"
          aria-labelledby="h-klaim"
          className="mt-12 lg:mt-16 flex flex-col gap-3 max-w-[64ch]"
        >
          <h2 id="h-klaim" className="text-section-title text-ink">
            Yang belum{" "}
            <span className="font-normal text-ink-2">kami klaim</span>
          </h2>
          <ul className="flex flex-col gap-2.5 text-[16px] leading-[1.6] text-ink-2 list-disc pl-5">
            <li>
              Bobot angka di rumus masih perkiraan awal dari PRD, bukan hasil
              pengukuran klinis — admin bisa mengkalibrasi lewat panel Konstanta.
            </li>
            <li>
              Scan wajah menghitung kedipan dan menguap (PERCLOS) sebagai
              indikatif; itu bukan diagnosis apa pun.
            </li>
            <li>
              Kepala menunduk dan jarak layar di Mode kerja adalah proksi kasar
              dari landmark wajah, bukan penilaian postur medis.
            </li>
            <li>
              CircaDay bukan alat medis dan tidak menggantikan saran tenaga
              kesehatan.
            </li>
          </ul>
        </section>

        {/* Daftar pustaka — teks biasa (README 4.0) */}
        <section
          id="pustaka"
          aria-labelledby="h-pustaka"
          className="mt-12 lg:mt-16 flex flex-col gap-3 max-w-[64ch]"
        >
          <h2 id="h-pustaka" className="text-section-title text-ink">
            Daftar pustaka
          </h2>
          <p className="text-[14px] text-ink-2">
            Sitasi diperiksa ulang manual oleh tim sebelum dikumpulkan.
          </p>
          <ol className="flex flex-col gap-2 text-[15px] leading-[1.6] text-ink-2">
            {BIBLIOGRAPHY.map((entry, i) => (
              <li key={i} className="pl-4 -indent-4">
                {entry}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </PageTransition>
  );
}
