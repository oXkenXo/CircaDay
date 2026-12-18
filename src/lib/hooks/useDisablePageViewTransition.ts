"use client";

import { useSyncExternalStore } from "react";

const DISABLE_QUERY =
  "(max-width: 767.98px), (pointer: coarse), (prefers-reduced-motion: reduce)";

function subscribe(cb: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia(DISABLE_QUERY);
  const handler = () => cb();
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }
  mq.addListener(handler);
  return () => mq.removeListener(handler);
}

function getSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(DISABLE_QUERY).matches;
}

/**
 * P0-3: Matikan ViewTransition antar halaman di mobile (< 768px), perangkat sentuh
 * (pointer: coarse), atau prefers-reduced-motion agar navigasi mobile polos & stabil.
 */
export function useDisablePageViewTransition(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
