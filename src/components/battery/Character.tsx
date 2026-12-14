"use client";

import { useEffect, useRef, useState } from "react";
import type { Zone } from "@/lib/engine/engine";
import { ZONE_LABEL } from "@/lib/format";

interface CharacterProps {
  zone: Zone;
  /** Energi 0–100 */
  fill: number;
  /** Tinggi SVG dalam px (mis. 128 desktop, 88 mobile, 96 kosong, 24 logo) */
  size?: number;
  /** Aktifkan efek mata mengikuti kursor (hanya di pita hero desktop >= 64px) */
  followCursor?: boolean;
  className?: string;
}

const ZONE_FILL_VAR: Record<Zone, string> = {
  Puncak: "var(--cell-segar)",
  Stabil: "var(--cell-cukup)",
  Rendah: "var(--cell-lelah)",
  Kritis: "var(--accent)",
};

/**
 * Tokoh baterai CircaDay (DESIGN.md 7 & FRONTEND.md 2.1, 9.3).
 * SVG buatan sendiri: badan 92x128, garis 2.5px ink, wajah garis & titik saja.
 */
export function Character({
  zone,
  fill,
  size = 128,
  followCursor = false,
  className = "",
}: CharacterProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });

  const hideFace = size <= 24;
  const canFollow = followCursor && size >= 64 && zone !== "Kritis";

  useEffect(() => {
    if (!canFollow || typeof window === "undefined") {
      return;
    }

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reducedMotion) return;

    const handleMove = (e: MouseEvent) => {
      const el = svgRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxShift = 2;
      const ratio = Math.min(1, dist / 180);
      setEyeOffset({
        x: Number(((dx / dist) * maxShift * ratio).toFixed(2)),
        y: Number(((dy / dist) * maxShift * ratio).toFixed(2)),
      });
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, [canFollow]);

  const clampedPct = Math.max(8, Math.min(100, fill));
  // Area dalam badan baterai: x=10..82, y=18..120 (tinggi dalam = 102)
  const innerHeight = 96;
  const fillHeight = (clampedPct / 100) * innerHeight;
  const fillY = 18 + (innerHeight - fillHeight);
  const strokeW = size <= 32 ? 4 : 2.5;
  const width = Math.round((size * 92) / 128);
  const eyeTx = canFollow ? eyeOffset.x : 0;
  const eyeTy = canFollow ? eyeOffset.y : 0;

  return (
    <svg
      ref={svgRef}
      width={width}
      height={size}
      viewBox="0 0 92 128"
      fill="none"
      role="img"
      aria-label={`Tokoh baterai, ${ZONE_LABEL[zone].toLowerCase()}`}
      className={`shrink-0 ${className}`.trim()}
    >
      {/* Tutup baterai atas (±35% lebar) */}
      <rect x="30" y="2" width="32" height="9" rx="4" fill="var(--ink)" />

      {/* Badan baterai */}
      <rect
        x="6"
        y="12"
        width="80"
        height="112"
        rx="14"
        fill="var(--surface)"
        stroke="var(--ink)"
        strokeWidth={strokeW}
      />

      {/* Klip area isi baterai */}
      <clipPath id={`char-clip-${size}-${zone}`}>
        <rect x="11" y="17" width="70" height="102" rx="9" />
      </clipPath>

      {/* Isi energi */}
      <g clipPath={`url(#char-clip-${size}-${zone})`}>
        <rect
          x="11"
          y={fillY}
          width="70"
          height={fillHeight + 8}
          rx="6"
          fill={ZONE_FILL_VAR[zone]}
          style={{
            transition:
              "y var(--dur-base) var(--ease-in-out), height var(--dur-base) var(--ease-in-out), fill var(--dur-select) var(--ease-out)",
          }}
        />
      </g>

      {/* Wajah hanya garis dan titik */}
      {!hideFace ? (
        <g
          stroke="var(--ink)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {zone === "Puncak" ? (
            <>
              <g
                style={{
                  transform: `translate(${eyeTx}px, ${eyeTy}px)`,
                  transition: "transform var(--dur-fast) var(--ease-out)",
                }}
              >
                <circle cx="34" cy="54" r="3" fill="var(--ink)" stroke="none" />
                <circle cx="58" cy="54" r="3" fill="var(--ink)" stroke="none" />
              </g>
              <path d="M35 67 Q46 78 57 67" fill="none" />
            </>
          ) : null}

          {zone === "Stabil" ? (
            <>
              <g
                style={{
                  transform: `translate(${eyeTx}px, ${eyeTy}px)`,
                  transition: "transform var(--dur-fast) var(--ease-out)",
                }}
              >
                <circle cx="34" cy="55" r="2.8" fill="var(--ink)" stroke="none" />
                <circle cx="58" cy="55" r="2.8" fill="var(--ink)" stroke="none" />
              </g>
              <path d="M38 68 Q46 74 54 68" fill="none" />
            </>
          ) : null}

          {zone === "Rendah" ? (
            <>
              <g
                style={{
                  transform: `translate(${eyeTx}px, ${eyeTy}px)`,
                  transition: "transform var(--dur-fast) var(--ease-out)",
                }}
              >
                <line x1="29" y1="56" x2="39" y2="56" />
                <line x1="53" y1="56" x2="63" y2="56" />
              </g>
              <line x1="40" y1="70" x2="52" y2="70" />
            </>
          ) : null}

          {zone === "Kritis" ? (
            <>
              <path d="M29 56 Q34 61 39 56" fill="none" />
              <path d="M53 56 Q58 61 63 56" fill="none" />
              <line x1="41" y1="71" x2="51" y2="71" />
              {/* Dua huruf z kecil */}
              <path d="M62 36 H69 L62 43 H69" strokeWidth={1.8} fill="none" />
              <path d="M71 27 H76 L71 32 H76" strokeWidth={1.6} fill="none" />
            </>
          ) : null}
        </g>
      ) : null}
    </svg>
  );
}
