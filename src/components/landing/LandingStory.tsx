import Link from "next/link";
import {
  BatteryCharging,
  ChevronRight,
  ListChecks,
  ScanFace,
  Coffee,
  Briefcase,
  Users,
} from "lucide-react";
import { Battery24 } from "@/components/battery/Battery24";
import { Stage } from "@/components/ui/Stage";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { applyWhatIf, simulate } from "@/lib/engine/engine";

const PRESET = DEFAULT_SCENARIOS[0].payload;

/** Tiga situasi nyata dari persona README 1.3 (Raka & Dina). */
const PROBLEMS = [
  {
    icon: Coffee,
    title: "Ngopi sore, tidurnya susah",
    text: "Kopi jam 16.00 masih bekerja sampai jam 22.00. Kamu merasa lelah, tapi mata tetap terbuka.",
  },
  {
    icon: Briefcase,
    title: "Tugas berat saat energi habis",
    text: "Tugas paling penting dikerjakan jam 21.00, tepat saat baterai sudah paling kosong. Hasilnya lambat dan banyak koreksi.",
  },
  {
    icon: Users,
    title: "Rapat padat tanpa jeda",
    text: "Rapat berturut-turut di ruangan bising menguras energi tanpa sempat pulih di tengah hari.",
  },
] as const;

const STEPS = [
  {
    icon: ScanFace,
    num: "1",
    title: "KONDISIMU",
    text: "Ceritakan harimu: isi rutinitas ±30 detik, atau scan wajah 10 detik dan cek bising ruangan 5 detik. Diproses di perangkatmu, kamera mati sendiri.",
    href: "/hari-ini",
    linkLabel: "Isi kondisimu",
  },
  {
    icon: BatteryCharging,
    num: "2",
    title: "ENERGIMU",
    text: "Lihat baterai 24 jam: kapan segar, kapan mulai lelah, kapan habis.",
    href: "/hari-ini",
    linkLabel: "Lihat baterai",
  },
  {
    icon: ListChecks,
    num: "3",
    title: "LAKUKAN INI",
    text: "Dapat saran konkret: jam kopi terakhir, jam terbaik untuk tugas berat, sesi pemulihan 30 detik, dan jadwal tugas yang disusun AI.",
    href: "/recovery",
    linkLabel: "Lihat saran",
  },
] as const;

/**
 * Bagian "Masalahnya" (3 situasi persona) + "Cara kerja" (3 langkah
 * KONDISIMU → ENERGIMU → LAKUKAN INI) dengan visual kecil dari komponen ada.
 */
export function LandingStory() {
  const stepResult = simulate(applyWhatIf(PRESET, { lastCaffeineTime: 13 }));

  return (
    <>
      {/* Masalahnya */}
      <section
        id="masalahnya"
        aria-labelledby="sec-masalah"
        className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 py-12 lg:py-20 flex flex-col gap-8"
      >
        <div className="flex flex-col gap-2 max-w-[60ch]">
          <h2 id="sec-masalah" className="text-page-title text-ink">
            Yang sering salah,{" "}
            <span className="font-normal text-ink-2">bukan karena malas</span>
          </h2>
          <p className="text-[16px] leading-[1.6] text-ink-2">
            Tiga situasi yang mungkin terjadi padamu hari ini juga.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {PROBLEMS.map((p) => (
            <div
              key={p.title}
              className="rounded-[18px] border border-border bg-surface p-6 flex flex-col gap-3"
            >
              <p.icon
                size={24}
                strokeWidth={1.75}
                absoluteStrokeWidth
                className="text-ink"
                aria-hidden="true"
              />
              <h3 className="text-[18px] font-bold text-ink leading-[1.3]">
                {p.title}
              </h3>
              <p className="text-[15px] leading-[1.6] text-ink-2">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cara kerja: 3 langkah bernomor dengan visual kecil */}
      <section
        id="cara-pakai"
        aria-labelledby="sec-langkah"
        className="bg-surface border-y border-border py-16 lg:py-24"
      >
        <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-8">
          <div className="flex flex-col gap-2 max-w-[60ch]">
            <h2 id="sec-langkah" className="text-page-title text-ink">
              Tiga langkah,{" "}
              <span className="font-normal text-ink-2">
                kurang dari satu menit
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {STEPS.map((s) => (
              <article
                key={s.num}
                className="rounded-[18px] border border-border bg-bg p-6 flex flex-col gap-4"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="mono-slashed text-[14px] text-ink-2">
                    {s.num}
                  </span>
                  <s.icon
                    size={22}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    className="text-ink-2"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="text-[17px] font-bold tracking-[0.02em] text-ink">
                  {s.title}
                </h3>
                <p className="text-[15px] leading-[1.6] text-ink-2 flex-1">
                  {s.text}
                </p>
                <Link
                  href={s.href}
                  className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean"
                >
                  {s.linkLabel}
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

          {/* Visual kecil langkah 2: baterai contoh di panggung gelap */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <p className="lg:col-span-4 text-[15px] leading-[1.6] text-ink-2">
              Contoh hasil langkah 2. Kalau kopi terakhir dipindah ke jam 13.00,
              energinya saat tidur naik.
            </p>
            <div className="lg:col-span-8">
              <Stage
                ariaLabel="Contoh baterai energi 24 jam"
                className="!p-5 sm:!p-6"
              >
                <Battery24
                  result={stepResult}
                  bedTime={PRESET.bedTime}
                  screenOffTime={PRESET.screenOffTime}
                  lastCaffeineTime={13}
                  variant="stage-hero"
                  hideLegend
                />
              </Stage>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
