"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * Sheet responsif berbasis Radix Dialog (DESIGN.md 8 & FRONTEND.md 2 no. 2, 9.3):
 * mobile muncul dari bawah (radius atas 16px, max-h 90svh, safe-area);
 * desktop tampil sebagai dialog tengah 560px dari scale(0.95) + opacity: 0.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  maxWidthClass = "sm:max-w-[560px]",
  children,
}: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay fixed inset-0 z-50 bg-scrim" />
        <Dialog.Content
          className={`sheet-content fixed z-50 bg-surface shadow-float flex flex-col overscroll-contain
            inset-x-0 bottom-0 max-h-[90svh] rounded-t-[6px] pb-[env(safe-area-inset-bottom)]
            sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[calc(100%-32px)] ${maxWidthClass} sm:rounded-[6px] sm:pb-0`.trim()}
        >
          <div className="sm:hidden flex justify-center pt-2.5 pb-1" aria-hidden="true">
            <span className="h-1 w-9 rounded-full bg-border" />
          </div>

          <div className="flex items-start justify-between gap-4 px-4 pt-3 pb-3 sm:px-6 sm:pt-5 border-b border-border">
            <div>
              <Dialog.Title className="text-section-title text-ink">
                {title}
              </Dialog.Title>
              {description ? (
                <Dialog.Description className="text-[15px] text-ink-2 mt-1">
                  {description}
                </Dialog.Description>
              ) : null}
            </div>
            <Dialog.Close
              aria-label="Tutup"
              className="hit inline-flex items-center justify-center rounded-[4px] text-ink cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </Dialog.Close>
          </div>

          <div
            data-lenis-prevent=""
            className="overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5"
          >
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
