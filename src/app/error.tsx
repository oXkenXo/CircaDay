"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-[520px] px-4 py-16 flex flex-col items-center text-center gap-5">
      <h1 className="text-page-title text-ink">
        Ada yang tidak beres saat memuat halaman ini.
      </h1>
      <p className="text-[16px] text-ink-2">
        Data lokalmu tetap aman di perangkat ini.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <Button variant="primary" onClick={() => reset()}>
          Coba lagi
        </Button>
        <Link href="/hari-ini" className="text-[15px] font-medium text-ink link-clean">
          Ke hari ini
        </Link>
      </div>
    </div>
  );
}
