import Link from "next/link";
import { Character } from "@/components/battery/Character";
import { LandscapeBackdrop } from "@/components/ui/LandscapeBackdrop";

export default function NotFound() {
  return (
    <div className="relative min-h-[75svh] flex flex-col items-center justify-center px-4 text-center gap-5">
      <LandscapeBackdrop />
      <div className="relative z-10 flex flex-col items-center gap-4">
        <Character
          zone="Stabil"
          fill={42}
          size={96}
          expression="Malu"
          blinking
        />
        <h1 className="text-page-title text-ink">
          Halaman ini{" "}
          <span className="font-normal text-ink-2">tidak ditemukan</span>
        </h1>
        <p className="text-[16px] text-ink-2 max-w-[44ch]">
          Alamat yang kamu buka tidak ada di CircaDay. Kembali ke simulator
          untuk melanjutkan catatanmu.
        </p>
        <Link
          href="/hari-ini"
          className="btn-press btn-trim inline-flex items-center justify-center h-12 px-6 rounded-full bg-ink text-on-ink font-medium text-[15px] no-underline mt-2"
        >
          Ke hari ini
        </Link>
      </div>
    </div>
  );
}
