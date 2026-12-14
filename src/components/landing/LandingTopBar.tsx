"use client";

import Link from "next/link";
import { useEffect, useState, ViewTransition } from "react";
import { Character } from "@/components/battery/Character";
import { ThemeToggleButton } from "@/components/ui/ThemeToggleButton";

export function markLandingSeen() {
  if (typeof document !== "undefined") {
    document.cookie = "cd_seen=1; max-age=31536000; path=/; SameSite=Lax";
  }
}

/**
 * Top bar khusus landing (FRONTEND.md 7 & 8.0):
 * posisi & tinggi sejajar header aplikasi, berubah mulus lewat <ViewTransition name="header">.
 * Latar `bg`, garis bawah 1px `border` saat di-scroll, tanpa bayangan atau blur.
 */
export function LandingTopBar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <ViewTransition name="header" share="morph" default="none">
      <header
        data-vt-chrome="1"
        className={`sticky top-0 z-30 h-14 md:h-16 bg-bg transition-colors duration-[var(--dur-select)] ease-[var(--ease-out)] ${
          scrolled ? "border-b border-border" : "border-b border-transparent"
        }`}
      >
        <div className="mx-auto max-w-[1200px] h-full px-4 md:px-6 lg:px-8 flex items-center justify-between gap-4">
          <Link
            href="/?tentang=1"
            className="inline-flex items-center gap-2.5 text-ink no-underline min-h-11"
          >
            <Character
              zone="Puncak"
              fill={85}
              size={24}
              blinking={false}
              reactiveLiquid={false}
            />
            <span className="text-wordmark text-ink">CircaDay</span>
          </Link>

          <nav
            aria-label="Navigasi halaman utama"
            className="flex items-center gap-4 sm:gap-6"
          >
            <a
              href="#cara-kerja"
              className="hidden sm:inline-flex items-center min-h-11 text-[15px] text-ink-2 hover:text-ink no-underline transition-colors"
            >
              Cara kerja
            </a>
            <a
              href="#sensor"
              className="hidden lg:inline-flex items-center min-h-11 text-[15px] text-ink-2 hover:text-ink no-underline transition-colors"
            >
              Sensor
            </a>
            <Link
              href="/privacy"
              className="hidden sm:inline-flex items-center min-h-11 text-[15px] text-ink-2 hover:text-ink no-underline transition-colors"
            >
              Privasi
            </Link>
            <Link
              href="/hari-ini"
              onClick={markLandingSeen}
              className="btn-press btn-trim inline-flex items-center justify-center h-10 sm:h-11 px-4 sm:px-5 rounded-full bg-ink text-on-ink font-medium text-[14px] sm:text-[15px] no-underline whitespace-nowrap"
            >
              <span className="sm:hidden">Coba</span>
              <span className="hidden sm:inline">Coba simulatornya</span>
            </Link>
            <ThemeToggleButton />
          </nav>
        </div>
      </header>
    </ViewTransition>
  );
}
