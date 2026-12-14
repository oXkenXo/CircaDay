"use client";

import Link from "next/link";
import { markLandingSeen } from "@/components/landing/LandingTopBar";

export function LandingCtaButton({
  href = "/hari-ini",
  label = "Buka simulator",
  large = false,
  surface = "light",
}: {
  href?: string;
  label?: string;
  large?: boolean;
  surface?: "light" | "stage";
}) {
  return (
    <Link
      href={href}
      onClick={markLandingSeen}
      className={`btn-press btn-trim inline-flex items-center justify-center rounded-full font-medium no-underline whitespace-nowrap ${
        surface === "stage"
          ? "bg-on-stage text-stage"
          : "bg-ink text-on-ink"
      } ${large ? "h-14 px-7 text-[16px]" : "h-12 px-6 text-[15px]"}`}
    >
      {label}
    </Link>
  );
}
