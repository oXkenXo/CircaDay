import Link from "next/link";
import { BitConstellation } from "@/components/ambient/BitConstellation";
import { Character } from "@/components/battery/Character";
import { EnergySplash } from "@/components/ui/EnergySplash";
import { LandscapeBackdrop } from "@/components/ui/LandscapeBackdrop";

export default function NotFound() {
  return (
    <div className="relative min-h-[75svh] flex flex-col items-center justify-center px-4 text-center gap-5 overflow-hidden">
      <LandscapeBackdrop />

      <div className="relative z-10 flex flex-col items-center gap-4">
        {/* Percikan energi (DESIGN 4.9): satu percikan zona habis di belakang tokoh Malu, bebas dari teks */}
        <div className="relative inline-flex items-center justify-center px-16 sm:px-24 py-4">
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-0">
            <div className="relative w-[54vw] max-w-[220px] md:w-[270px]">
              <EnergySplash zone="habis" seed={41} className="w-full" />
              <BitConstellation
                zone="habis"
                seed={41}
                count={24}
                className="absolute inset-0 flex items-center"
              />
            </div>
          </div>
          <div className="relative z-10">
            <Character
              zone="Stabil"
              fill={42}
              size={112}
              expression="Malu"
              blinking
            />
          </div>
        </div>
        <h1 className="text-page-title text-ink">
          Halaman ini{" "}
          <span className="font-normal text-ink-2">tidak ditemukan</span>
        </h1>
        <p className="text-[16px] text-ink-2 max-w-[44ch]">
          Alamat yang kamu buka tidak ada di CircaDay. Kembali ke simulator
          untuk melanjutkan catatanmu.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
          <Link
            href="/hari-ini"
            className="btn-press btn-trim inline-flex items-center justify-center h-12 px-6 rounded-full bg-ink text-on-ink font-medium text-[15px] no-underline"
          >
            Ke hari ini
          </Link>
          <Link
            href="/"
            className="btn-press btn-trim inline-flex items-center justify-center h-12 px-6 rounded-full bg-surface border border-border text-ink font-medium text-[15px] no-underline"
          >
            Ke halaman awal
          </Link>
        </div>
      </div>
    </div>
  );
}
