import Link from "next/link";
import {
  CameraOff,
  ChevronRight,
  MicOff,
  ScanFace,
} from "lucide-react";

/**
 * Bagian "Sensor di perangkatmu": scan wajah & cek bising sebagai fitur utama,
 * dengan penjelasan teknologi sekali, bahasa biasa. Server component.
 */
export function LandingSensors() {
  return (
    <section
      id="sensor"
      aria-labelledby="sec-sensor"
      className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 py-12 lg:py-20 flex flex-col gap-8"
    >
      <div className="grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-6 items-end">
        <div className="col-span-4 md:col-span-8 lg:col-span-6 flex flex-col gap-2">
          <h2 id="sec-sensor" className="text-page-title text-ink">
            Ada sensor di{" "}
            <span className="font-normal text-ink-2">perangkatmu</span>
          </h2>
          <p className="text-[16px] leading-[1.6] text-ink-2 max-w-[56ch]">
            Pengenalan titik wajah (MediaPipe) membaca tanda lelah seperti
            kedipan dan menguap. Mikrofon mengukur tingkat bising ruangan.
            Keduanya berjalan di browser; yang tersimpan hanya angka.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Scan wajah */}
        <article className="rounded-[18px] border border-border bg-surface p-6 flex flex-col gap-5">
          <div className="rounded-[14px] border border-stage-line bg-stage overflow-hidden relative p-5 flex flex-col justify-end min-h-[180px]">
            {/* Bingkai sudut kamera seperti di dialog scan (E4) */}
            <span
              aria-hidden="true"
              className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-on-stage-2 rounded-tl-[4px]"
            />
            <span
              aria-hidden="true"
              className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-on-stage-2 rounded-tr-[4px]"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-on-stage-2 rounded-bl-[4px]"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-on-stage-2 rounded-br-[4px]"
            />
            <ScanFace
              size={44}
              strokeWidth={1.5}
              absoluteStrokeWidth
              className="text-on-stage mx-auto"
              aria-hidden="true"
            />
            <p className="text-stage-label text-on-stage-2 mt-3">
              10 detik · di perangkat
            </p>
          </div>
          <h3 className="text-[18px] font-bold text-ink leading-[1.3]">
            Scan wajah, hitung tanda lelah
          </h3>
          <p className="text-[15px] leading-[1.6] text-ink-2 flex-1">
            Kamera menyala 10 detik. Titik-titik wajah dibaca di browser untuk
            menghitung kedipan dan menguap. Setelah selesai, kamera mati
            sendiri; video tidak pernah keluar dari perangkat.
          </p>
          <Link
            href="/hari-ini#cek-kondisi"
            className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean"
          >
            Coba scan wajah
            <ChevronRight
              size={16}
              strokeWidth={1.75}
              absoluteStrokeWidth
              className="btn-chevron"
              aria-hidden="true"
            />
          </Link>
        </article>

        {/* Cek bising */}
        <article className="rounded-[18px] border border-border bg-surface p-6 flex flex-col gap-5">
          <div className="rounded-[14px] border border-stage-line bg-stage overflow-hidden relative p-5 flex flex-col justify-end min-h-[180px]">
            {/* Batang meter bising hidup seperti di dialog cek bising (E4) */}
            <div
              className="flex items-end justify-center gap-2 h-[84px]"
              aria-hidden="true"
            >
              {[0.35, 0.6, 0.9, 0.55, 0.4].map((h, i) => (
                <span
                  key={i}
                  className="w-8 rounded-[4px] bg-stage-segar cell-sheen"
                  style={{ height: `${h * 100}%` }}
                />
              ))}
            </div>
            <p className="text-stage-label text-on-stage-2 mt-3">
              5 detik · di perangkat
            </p>
          </div>
          <h3 className="text-[18px] font-bold text-ink leading-[1.3]">
            Cek bising ruangan
          </h3>
          <p className="text-[15px] leading-[1.6] text-ink-2 flex-1">
            Mikrofon mendengarkan 5 detik dan mengukur tingkat bising sekitar.
            Ruangan bising menguras energi lebih cepat di baterai 24 jam.
            Rekaman tidak disimpan.
          </p>
          <Link
            href="/hari-ini#cek-kondisi"
            className="inline-flex items-center min-h-11 text-[15px] font-medium text-ink link-clean"
          >
            Coba cek bising
            <ChevronRight
              size={16}
              strokeWidth={1.75}
              absoluteStrokeWidth
              className="btn-chevron"
              aria-hidden="true"
            />
          </Link>
        </article>
      </div>

      {/* Baris jaminan kecil */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px] text-ink-2">
        <span className="inline-flex items-center gap-1.5">
          <CameraOff size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
          Kamera mati otomatis setelah scan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MicOff size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />
          Mikrofon mati otomatis setelah cek
        </span>
        <span>Tanpa sensor pun tetap bisa pakai mode manual.</span>
      </div>
    </section>
  );
}
