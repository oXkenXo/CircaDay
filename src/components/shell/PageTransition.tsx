"use client";

import { type ReactNode, ViewTransition } from "react";
import { useDisablePageViewTransition } from "@/lib/hooks/useDisablePageViewTransition";

interface PageTransitionProps {
  children: ReactNode;
}

/**
 * Pembungkus transisi halaman bawaan React 19.3 / Next.js 16 (`<ViewTransition>`).
 * Aktif di desktop pointer halus; di mobile (< 768px), pointer coarse, atau reduced motion
 * dirender polos tanpa ViewTransition (P0-3).
 */
export function PageTransition({ children }: PageTransitionProps) {
  const disabled = useDisablePageViewTransition();
  if (disabled) {
    return <>{children}</>;
  }
  return (
    <ViewTransition
      enter={{
        maju: "nav-maju",
        mundur: "nav-mundur",
        default: "page-fade",
      }}
      exit={{
        maju: "nav-maju",
        mundur: "nav-mundur",
        default: "page-fade",
      }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
