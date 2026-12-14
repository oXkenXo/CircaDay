"use client";

import Link from "next/link";
import { markLandingSeen } from "@/components/landing/LandingTopBar";

export function LandingCtaButton({
  href = "/hari-ini",
  label = "Buka simulator",
  large = false,
}: {
  href?: string;
  label?: string;
  large?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={markLandingSeen}
      className={`btn-press btn-trim inline-flex items-center justify-center rounded-full bg-ink text-on-ink font-medium no-underline whitespace-nowrap ${
        large ? "h-14 px-7 text-[16px]" : "h-12 px-6 text-[15px]"
      }`}
    >
      {label}
    </Link>
  );
}
