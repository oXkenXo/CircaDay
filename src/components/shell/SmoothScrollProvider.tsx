"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

let gsapRegistered = false;
function ensureGsapPlugins() {
  if (!gsapRegistered && typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
    gsapRegistered = true;
  }
}

/**
 * Smooth scroll lintas refresh-rate (60Hz / 120Hz / mobile):
 * - Lenis disinkronkan langsung ke `gsap.ticker` dengan `lagSmoothing(0)` sehingga
 *   interpolasi frame-rate-independent mulus di 60Hz maupun 120Hz tanpa drift terhadap ScrollTrigger.
 * - `syncTouch: false` menjaga scroll sentuh bawaan HP tetap responsif 120Hz tanpa lag input.
 * - Nonaktif otomatis saat `prefers-reduced-motion: reduce`, dan otomatis jeda saat modal/tur mengunci scroll body.
 */
export function SmoothScrollProvider() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    ensureGsapPlugins();

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.095,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4,
      autoRaf: false,
    });
    lenisRef.current = lenis;

    // Sinkronisasi Lenis → ScrollTrigger pada setiap frame scroll
    lenis.on("scroll", ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Pause Lenis ketika Sheet / Dialog / Tur Betra mengunci scroll body
    const syncBodyLock = () => {
      const locked =
        document.body.style.overflow === "hidden" ||
        document.body.hasAttribute("data-scroll-locked");
      if (locked) {
        lenis.stop();
      } else {
        lenis.start();
      }
    };

    const bodyObserver = new MutationObserver(syncBodyLock);
    bodyObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["style", "data-scroll-locked"],
    });
    syncBodyLock();

    // Smooth scroll untuk tautan anchor internal (#cara-kerja, #neraca, dll.)
    const onAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const hash = anchor.getAttribute("href");
      if (!hash || hash.length <= 1) return;
      const el = document.querySelector(hash);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el as HTMLElement, { offset: -72 });
    };
    document.addEventListener("click", onAnchorClick);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      bodyObserver.disconnect();
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Segarkan ukuran Lenis & posisi ScrollTrigger setiap pindah halaman
  useEffect(() => {
    if (typeof window === "undefined") return;
    ensureGsapPlugins();
    const raf = requestAnimationFrame(() => {
      lenisRef.current?.resize();
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(raf);
  }, [pathname]);

  return null;
}
