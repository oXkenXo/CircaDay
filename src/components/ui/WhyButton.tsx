"use client";

import * as Popover from "@radix-ui/react-popover";
import { HelpCircle } from "lucide-react";
import Link from "next/link";
import { whyPopoverText, type FactorId } from "@/lib/howItWorks";

/**
 * Tombol "Kenapa?" (FR-47, FRONTEND 8.11): ikon HelpCircle 16px di samping faktor.
 * Popover 2 kalimat + sumber + "Selengkapnya →" menuju /cara-kerja#faktor. Radius 4px.
 */
export function WhyButton({ factor, label }: { factor: FactorId; label?: string }) {
  const info = whyPopoverText(factor);
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Kenapa: ${label ?? factor}`}
          title={`Kenapa: ${label ?? FACTOR_LABELS[factor]}`}
          className="btn-press inline-flex items-center justify-center w-5 h-5 rounded-[4px] text-ink-2 hover:text-ink cursor-pointer align-middle shrink-0"
        >
          <HelpCircle
            size={16}
            strokeWidth={1.75}
            absoluteStrokeWidth
            aria-hidden="true"
          />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-[300px] max-w-[calc(100vw-24px)] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-2"
        >
          <span className="text-[14px] font-medium text-ink">
            Kenapa? {label ?? FACTOR_LABELS[factor]}
          </span>
          <p className="text-[14px] text-ink-2 leading-[1.55]">{info.body}</p>
          <p className="text-[14px] text-ink-2 leading-[1.5]">
            Sumber: {info.source}
          </p>
          <Link
            href={`/cara-kerja#${factor}`}
            className="text-[14px] font-medium text-ink link-clean"
          >
            Selengkapnya →
          </Link>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

const FACTOR_LABELS: Record<FactorId, string> = {
  "kurang-tidur": "Kurang tidur",
  ritme: "Ritme tubuh",
  kafein: "Kafein",
  layar: "Layar malam",
  bising: "Bising",
  kelelahan: "Kelelahan",
  "tidur-siang": "Tidur siang & aktivitas ringan",
};
