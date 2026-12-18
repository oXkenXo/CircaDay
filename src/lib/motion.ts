"use client";

import type { Transition } from "motion/react";
import { useSyncExternalStore } from "react";

/**
 * Konstanta pegas & kurva gerak resmi DESIGN.md v2 bagian 9.1.
 * Dipakai oleh seluruh komponen Motion agar kepribadian gerak konsisten.
 */
export const SPRING_SNAP: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 36,
};

export const SPRING_BOUNCY: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 20,
};

export const SPRING_SOFT: Transition = {
  type: "spring",
  stiffness: 200,
  damping: 28,
};

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

export const MOTION_SPRINGS = {
  snap: SPRING_SNAP,
  bouncy: SPRING_BOUNCY,
  soft: SPRING_SOFT,
} as const;

function subscribeVisibility(cb: () => void) {
  if (typeof document === "undefined") return () => {};
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

function getTabVisibleSnapshot(): boolean {
  if (typeof document === "undefined") return true;
  return document.visibilityState !== "hidden";
}

function getServerTabVisibleSnapshot(): boolean {
  return true;
}

/**
 * Melacak apakah tab browser sedang terlihat (DESIGN 9.4):
 * seluruh gerak berulang (M10 kedip, M11 napas, lingkaran napas) wajib berhenti saat tab tersembunyi.
 */
export function useTabVisible(): boolean {
  return useSyncExternalStore(
    subscribeVisibility,
    getTabVisibleSnapshot,
    getServerTabVisibleSnapshot,
  );
}

function subscribeCanHover(cb: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getCanHoverSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

function getServerCanHoverSnapshot(): boolean {
  return false;
}

/**
 * Bernilai true hanya pada perangkat pointer halus (mouse/trackpad),
 * sehingga animasi hover kartu tidak menempel/sticky di layar sentuh HP.
 */
export function useCanHover(): boolean {
  return useSyncExternalStore(
    subscribeCanHover,
    getCanHoverSnapshot,
    getServerCanHoverSnapshot,
  );
}
