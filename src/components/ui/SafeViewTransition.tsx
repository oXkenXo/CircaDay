"use client";

import { type ComponentProps, type ReactNode, ViewTransition } from "react";
import { useDisablePageViewTransition } from "@/lib/hooks/useDisablePageViewTransition";

type SafeViewTransitionProps = ComponentProps<typeof ViewTransition> & {
  children: ReactNode;
};

/**
 * Pembungkus `<ViewTransition>` yang otomatis dimatikan di HP (< 768px),
 * perangkat sentuh (`pointer: coarse`), atau `prefers-reduced-motion` (P0-3).
 */
export function SafeViewTransition({
  children,
  ...props
}: SafeViewTransitionProps) {
  const disabled = useDisablePageViewTransition();
  if (disabled) {
    return <>{children}</>;
  }
  return <ViewTransition {...props}>{children}</ViewTransition>;
}
