import type { Metadata } from "next";
import { CaraKerjaStage } from "@/components/how/CaraKerjaStage";
import { PageTransition } from "@/components/shell/PageTransition";
import { Stage } from "@/components/ui/Stage";
import { DEFAULT_CONSTANTS } from "@/lib/engine/engine";
import { FACTORS, FACTOR_ORDER, BIBLIOGRAPHY } from "@/lib/howItWorks";

const TOC = [
  { id: "peraga", label: "Peraga faktor" },
  { id: "faktor", label: "Rumus & 7 faktor" },
  { id: "belum-klaim", label: "Yang belum kami klaim" },
  { id: "pustaka", label: "Daftar pustaka" },
];

export const metadata: Metadata = {
  title: "Cara kerja",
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
        <div id="peraga" className="scroll-mt-24 mt-8 lg:mt-10">
          <Stage
            ariaLabel="Peraga baterai contoh dengan sakelar faktor"
            className="!p-5 sm:!p-6"
          >
            <CaraKerjaStage K={DEFAULT_CONSTANTS} />
          </Stage>
        </div>

        {/* Tata letak 12 kolom seimbang: daftar isi sticky 3/12 kiri + bacaan 9/12 kanan */}
        <div className="mt-12 lg:mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <nav
              aria-label="Daftar isi halaman cara kerja"
              className="flex flex-col gap-1 border-l border-border"
            >
              {TOC.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="pl-4 py-2 text-[15px] text-ink-2 hover:text-ink no-underline transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </aside>

          <div className="lg:col-span-9 max-w-[820px] flex flex-col gap-12">
            {/* Rumus dalam bahasa biasa, satu baris per faktor (#faktor) */}
            <section
              id="faktor"
              aria-labelledby="h-faktor"
              className="scroll-mt-24 flex flex-col gap-4"
            >
              <div className="flex flex-col gap-2 max-w-[64ch]">
                <h2 id="h-faktor" className="text-section-title text-ink">
                  Rumusnya{" "}
                  <span className="font-normal text-ink-2">
                    dalam bahasa biasa
                  </span>
                </h2>
                <p className="text-[15px] text-ink-2 leading-[1.6]">
                  Energi jam ini = energi jam lalu − kuras terjaga − kuras layar
                  − kuras bising − kuras lelah + dorongan kafein + pengisian
                  tidur siang. Rinciannya per faktor:
                </p>
              </div>

              <div className="mt-2 flex flex-col divide-y divide-border border-y border-border">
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
            </section>

            {/* Yang belum kami klaim */}
            <section
              id="belum-klaim"
              aria-labelledby="h-klaim"
              className="scroll-mt-24 flex flex-col gap-3 max-w-[64ch]"
            >
              <h2 id="h-klaim" className="text-section-title text-ink">
                Yang belum{" "}
                <span className="font-normal text-ink-2">kami klaim</span>
              </h2>
              <ul className="flex flex-col gap-2.5 text-[16px] leading-[1.6] text-ink-2 list-disc pl-5">
                <li>
                  Bobot angka di rumus adalah kalibrasi awal dari PRD dan dapat
                  disesuaikan lewat panel Konstanta, bukan ukuran klinis.
                </li>
                <li>
                  Scan wajah membaca kedipan dan menguap (PERCLOS) sebagai
                  sinyal untuk refleksi, bukan ukuran klinis.
                </li>
                <li>
                  Kepala menunduk dan jarak layar di Scan wajah &amp; postur
                  dibaca dari landmark wajah, bukan ukuran klinis.
                </li>
              </ul>
            </section>

            {/* Daftar pustaka — teks biasa (README 4.0) */}
            <section
              id="pustaka"
              aria-labelledby="h-pustaka"
              className="scroll-mt-24 flex flex-col gap-3 max-w-[64ch]"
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
        </div>
      </div>
    </PageTransition>
  );
}
