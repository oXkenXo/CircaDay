import Link from "next/link";
import { Character } from "@/components/battery/Character";
import { LandscapeBackdrop } from "@/components/ui/LandscapeBackdrop";

export default function NotFound() {
  return (
    <div className="relative min-h-[75svh] flex flex-col items-center justify-center px-4 text-center gap-5">
      <LandscapeBackdrop />
      <div className="relative z-10 flex flex-col items-center gap-4">
        <Character zone="Rendah" fill={30} size={96} />
        <h1 className="text-page-title text-ink">Halaman ini tidak ada.</h1>
        <p className="text-[16px] text-ink-2">
          Alamat yang kamu buka tidak ditemukan di CircaDay.
        </p>
        <Link
          href="/hari-ini"
          className="btn-press btn-trim inline-flex items-center justify-center h-12 px-5 rounded-full bg-ink text-on-ink font-medium text-[15px] no-underline mt-2"
        >
          Ke hari ini
        </Link>
      </div>
    </div>
  );
}
