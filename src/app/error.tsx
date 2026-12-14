"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Character } from "@/components/battery/Character";
import { Button } from "@/components/ui/Button";
import { LandscapeBackdrop } from "@/components/ui/LandscapeBackdrop";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Jangan catat data sensitif; hanya pesan generik di dev console
    if (process.env.NODE_ENV === "development") {
      console.error("[CircaDay] Batas error:", error.message);
    }
  }, [error]);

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
          Ada kendala{" "}
          <span className="font-normal text-ink-2">di halaman ini</span>
        </h1>
        <p className="text-[16px] text-ink-2 max-w-[44ch]">
          Datamu di perangkat tetap aman. Muat ulang bagian ini atau kembali ke
          halaman Hari ini.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button variant="primary" onClick={reset}>
            Coba lagi
          </Button>
          <Link
            href="/hari-ini"
            className="btn-press btn-trim inline-flex items-center justify-center h-12 px-5 rounded-full border border-border bg-surface text-ink font-medium text-[15px] no-underline"
          >
            Ke hari ini
          </Link>
        </div>
      </div>
    </div>
  );
}
