import { CameraOff, MicOff } from "lucide-react";

/**
 * Diagram privasi garis sederhana (FRONTEND.md 8.0 Bagian 5 & DESIGN.md 12):
 * [Perangkatmu] --angka saja--> [Saran AI]
 * Semua label wajib >= 15px (bukan 13px). Garis video & suara berhenti di tepi perangkat.
 */
export function PrivacyDiagram() {
  return (
    <div className="rounded-[18px] bg-surface border border-border p-5 sm:p-6">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-5">
        {/* Kotak 1: Perangkatmu */}
        <div className="rounded-[10px] border-[1.5px] border-ink bg-bg p-4 flex flex-col gap-1.5">
          <p className="text-[16px] font-medium text-ink">Perangkatmu</p>
          <p className="text-[15px] text-ink-2 leading-[1.55]">
            Kamera, mikrofon, dan simulator energi berjalan lokal. Hasilnya
            hanya angka lelah dan kategori bising.
          </p>
        </div>

        {/* Penghubung tengah */}
        <div className="flex flex-col items-center justify-center gap-3 px-1">
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-[15px] font-medium text-ink whitespace-nowrap">
              angka saja
            </span>
            <svg
              width="128"
              height="16"
              viewBox="0 0 128 16"
              aria-hidden="true"
              className="hidden md:block"
            >
              <line
                x1="2"
                y1="8"
                x2="118"
                y2="8"
                stroke="var(--ink)"
                strokeWidth="1.5"
              />
              <polyline
                points="112,3 120,8 112,13"
                fill="none"
                stroke="var(--ink)"
                strokeWidth="1.5"
              />
            </svg>
            <svg
              width="16"
              height="36"
              viewBox="0 0 16 36"
              aria-hidden="true"
              className="md:hidden"
            >
              <line
                x1="8"
                y1="2"
                x2="8"
                y2="28"
                stroke="var(--ink)"
                strokeWidth="1.5"
              />
              <polyline
                points="3,23 8,30 13,23"
                fill="none"
                stroke="var(--ink)"
                strokeWidth="1.5"
              />
            </svg>
          </div>

          <div className="flex items-center gap-2 rounded-[10px] border border-dashed border-accent-text px-3 py-2 text-[15px] text-accent-text">
            <CameraOff
              size={16}
              strokeWidth={1.75}
              absoluteStrokeWidth
              className="shrink-0"
              aria-hidden="true"
            />
            <MicOff
              size={16}
              strokeWidth={1.75}
              absoluteStrokeWidth
              className="shrink-0"
              aria-hidden="true"
            />
            <span>video &amp; suara berhenti di sini</span>
          </div>
        </div>

        {/* Kotak 2: Saran AI */}
        <div className="rounded-[10px] border-[1.5px] border-ink bg-bg p-4 flex flex-col gap-1.5">
          <p className="text-[16px] font-medium text-ink">Saran AI</p>
          <p className="text-[15px] text-ink-2 leading-[1.55]">
            Hanya menerima ringkasan angka harian. Jika layanan AI sedang sibuk,
            saran tetap muncul dari mesin lokal.
          </p>
        </div>
      </div>
    </div>
  );
}
