import Link from "next/link";
import { Character } from "@/components/battery/Character";
import { AccentVector } from "@/components/ui/AccentVector";
import { LandscapeBackdrop } from "@/components/ui/LandscapeBackdrop";

export default function NotFound() {
  return (
    <div className="relative min-h-[75svh] flex flex-col items-center justify-center px-4 text-center gap-5 overflow-hidden">
      <LandscapeBackdrop />

      <div className="relative z-10 flex flex-col items-center gap-4">
        {/* Vektor berjangkar (DESIGN 4.9 revisi 15 Des): sel-terurai berserakan di sekitar tokoh Malu, seolah tumpah dari badannya */}
        <div className="relative inline-flex items-center justify-center px-16 sm:px-24 pt-2 pb-1">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 opacity-85 z-0">
            <AccentVector variant="sel-terurai" />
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
