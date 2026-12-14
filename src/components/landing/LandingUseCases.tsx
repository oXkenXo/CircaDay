import Link from "next/link";
import { ChevronRight } from "lucide-react";

const CASES = [
  {
    question: "Jam berapa kopi terakhirku?",
    answer: "Baterai 24 jam menandai batas kopimu, dan Gimana kalau menunjukkan bedanya kalau kopi dipindah lebih pagi.",
    href: "/hari-ini",
    label: "Baterai 24 jam & Gimana kalau",
  },
  {
    question: "Kapan sebaiknya mengerjakan tugas berat?",
    answer: "Atur jadwal otomatis menyusun tugas ke jam-jam energi tertinggi, dan sisakan tugas ringan saat kamu sedang drop.",
    href: "/hari-ini#jadwal",
    label: "Atur jadwal otomatis",
  },
  {
    question: "Bisa tidur nyenyak malam ini?",
    answer: "Angka Kesiapan tidur dan kesiapan tidur yang terlihat di panggung menjawabnya sebelum kamu memindahkan satu kebiasaan.",
    href: "/hari-ini",
    label: "Kesiapan tidur",
  },
  {
    question: "Aku butuh jeda sekarang?",
    answer: "Sesi pemulihan 30 detik mengisi ulang energi dengan peregangan dan napas, diverifikasi singkat di perangkat.",
    href: "/recovery",
    label: "Isi ulang energi",
  },
] as const;

/**
 * Bagian "Bisa dipakai untuk": 4 pertanyaan nyata pengguna, tiap kartu
 * menyebut fiturnya dan tautan ke halamannya. Server component.
 */
export function LandingUseCases() {
  return (
    <section
      id="untuk-apa"
      aria-labelledby="sec-gunakan"
      className="bg-band border-y border-border py-16 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-8">
        <div className="flex flex-col gap-2 max-w-[60ch]">
          <h2 id="sec-gunakan" className="text-page-title text-ink">
            Pertanyaan yang{" "}
            <span className="font-normal text-ink-2">bisa dijawab</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {CASES.map((c) => (
            <article
              key={c.question}
              className="rounded-[18px] border border-border bg-surface p-6 flex flex-col gap-3"
            >
              <h3 className="text-[18px] font-bold text-ink leading-[1.3]">
                {c.question}
              </h3>
              <p className="text-[15px] leading-[1.6] text-ink-2 flex-1">
                {c.answer}
              </p>
              <Link
                href={c.href}
                className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean"
              >
                {c.label}
                <ChevronRight
                  size={16}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  className="btn-chevron"
                  aria-hidden="true"
                />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
