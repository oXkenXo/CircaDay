import { CameraOff, MicOff } from "lucide-react";

/**
 * Diagram privasi garis sederhana (FRONTEND.md 8.0 Bagian 5):
 * [Perangkatmu] --angka saja--> [Saran AI]
 * Garis video & suara berhenti di tepi perangkat dengan ikon camera-off & mic-off.
 */
export function PrivacyDiagram() {
  return (
    <div className="rounded-[16px] bg-surface border border-border p-5 sm:p-6">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-5">
        {/* Kotak 1: Perangkatmu */}
        <div className="rounded-[10px] border-[1.5px] border-ink bg-bg p-4 flex flex-col gap-1.5">
          <p className="text-[15px] font-medium text-ink">Perangkatmu</p>
          <p className="text-[14px] text-ink-2">
            Kamera, mikrofon, dan simulator energi berjalan lokal. Hasilnya
            hanya angka lelah dan kategori bising.
          </p>
        </div>

        {/* Penghubung tengah */}
        <div className="flex flex-col items-center justify-center gap-3 px-1">
          {/* Jalur yang dikirim: angka saja */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[13px] font-medium text-ink">angka saja</span>
            <svg
              width="120"
              height="16"
              viewBox="0 0 120 16"
              aria-hidden="true"
              className="hidden md:block"
            >
              <line
                x1="2"
                y1="8"
                x2="110"
                y2="8"
                stroke="var(--ink)"
                strokeWidth="1.5"
              />
              <polyline
                points="104,3 112,8 104,13"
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

          {/* Jalur yang terputus: video & suara */}
          <div className="flex items-center gap-2 rounded-[8px] border border-dashed border-accent-text px-2.5 py-1.5 text-[13px] text-accent-text">
            <CameraOff className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <MicOff className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>video &amp; suara berhenti di sini</span>
          </div>
        </div>

        {/* Kotak 2: Saran AI */}
        <div className="rounded-[10px] border-[1.5px] border-ink bg-bg p-4 flex flex-col gap-1.5">
          <p className="text-[15px] font-medium text-ink">Saran AI</p>
          <p className="text-[14px] text-ink-2">
            Hanya menerima ringkasan angka harian. Jika layanan AI sedang sibuk,
            saran tetap muncul dari mesin lokal.
          </p>
        </div>
      </div>
    </div>
  );
}
