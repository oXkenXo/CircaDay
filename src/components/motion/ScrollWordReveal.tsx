"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

let registered = false;
function ensureScrollTrigger() {
  if (!registered && typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
}

interface ScrollWordRevealProps {
  /** Bagian judul utama (bobot tebal). */
  primary: string;
  /** Bagian judul kedua opsional (bobot normal redup, tipografi editorial dua bobot). */
  secondary?: string;
  as?: "h1" | "h2" | "h3";
  id?: string;
  className?: string;
  secondaryClassName?: string;
  /** True untuk judul di atas lipatan pertama (hero) agar langsung masuk saat halaman dibuka. */
  immediate?: boolean;
  /** Jeda awal (detik) saat immediate=true. */
  delay?: number;
}

/**
 * Judul muncul per kata dengan GSAP + ScrollTrigger:
 * - Pure GPU (`transform` + `opacity` dengan `force3D: true`), hemat CPU di laptop 60Hz & mulus di 120Hz/HP.
 * - Menggunakan `aria-label` teks penuh sehingga pembaca layar & tes tetap membaca kalimat utuh.
 * - Menghormati `prefers-reduced-motion: reduce` dan aman di lingkungan SSR/jsdom.
 */
export function ScrollWordReveal({
  primary,
  secondary,
  as: Tag = "h2",
  id,
  className = "text-page-title text-ink",
  secondaryClassName = "font-normal text-ink-2",
  immediate = false,
  delay = 0,
}: ScrollWordRevealProps) {
  const rootRef = useRef<HTMLHeadingElement | null>(null);

  const primaryWords = primary.trim().split(/\s+/).filter(Boolean);
  const secondaryWords = secondary
    ? secondary.trim().split(/\s+/).filter(Boolean)
    : [];
  const fullText = secondary ? `${primary} ${secondary}` : primary;

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof window === "undefined") return;

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) return;

    // Lingkungan jsdom tidak memiliki layout engine nyata — biarkan teks tampil penuh langsung.
    if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) {
      return;
    }

    ensureScrollTrigger();

    const ctx = gsap.context(() => {
      const words = el.querySelectorAll<HTMLElement>("[data-word]");
      if (words.length === 0) return;

      const tweenVars: gsap.TweenVars = {
        yPercent: 0,
        opacity: 1,
        duration: 0.62,
        stagger: 0.042,
        ease: "power3.out",
        force3D: true,
        clearProps: "transform,willChange",
      };

      if (immediate) {
        tweenVars.delay = delay;
      } else {
        tweenVars.scrollTrigger = {
          trigger: el,
          start: "top 88%",
          once: true,
        };
      }

      gsap.fromTo(
        words,
        {
          yPercent: 108,
          opacity: 0,
          willChange: "transform, opacity",
        },
        tweenVars,
      );
    }, rootRef);

    return () => ctx.revert();
  }, [immediate, delay, primary, secondary]);

  return (
    <Tag ref={rootRef} id={id} aria-label={fullText} className={className}>
      <span aria-hidden="true">
        {primaryWords.map((word, idx) => (
          <span key={`p-${idx}`}>
            <span className="inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em]">
              <span data-word="" className="inline-block">
                {word}
              </span>
            </span>
            {idx < primaryWords.length - 1 || secondaryWords.length > 0
              ? " "
              : null}
          </span>
        ))}
        {secondaryWords.length > 0 ? (
          <span className={secondaryClassName}>
            {secondaryWords.map((word, idx) => (
              <span key={`s-${idx}`}>
                <span className="inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em]">
                  <span data-word="" className="inline-block">
                    {word}
                  </span>
                </span>
                {idx < secondaryWords.length - 1 ? " " : null}
              </span>
            ))}
          </span>
        ) : null}
      </span>
    </Tag>
  );
}
