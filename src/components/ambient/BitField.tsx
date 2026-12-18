"use client";

import { useReducedMotion } from "motion/react";
import {
  type CSSProperties,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  type AmbientColumnInput,
  type AmbientZone,
  ambientZoneVar,
  type BitFieldVariant,
  dataToColumns,
  decayCurvePaths,
} from "@/lib/ambient";
import { useTabVisible } from "@/lib/motion";

export interface BitFieldProps {
  /** Zona warna dari energi SEKARANG (token `--cell-*`, tanpa hex). */
  zone?: AmbientZone;
  /** Mode instrumen halus: `idle` (kilau matte), `decay` (kurva kafein), `ticks` (penggaris skala jam), `progress` (bilah hari). */
  variant?: BitFieldVariant;
  /** Data opsional untuk varian pembawa data (`decay`, `ticks`, `progress`). */
  data?: AmbientColumnInput;
  /** Seed stabil per kartu (dipertahankan untuk konsistensi API). */
  seed?: string | number;
  className?: string;
}

const subscribeNoop = () => () => {};

/**
 * Lapisan ambient instrumen tenang di dalam `Panel` (DESIGN.md §4.10):
 * - Bebas bintik-bintik grid & kotak piksel acak agar mata tetap nyaman.
 * - Setiap varian punya bahasa instrumen berbeda sesuai fungsi kartu:
 *   • `idle`     → garis kilau rambut tepi atas + sapuan sudut kanan-bawah super redup
 *   • `progress` → bilah progres 3px di tepi bawah (bangun→sekarang) + ujung bernapas halus
 *   • `decay`    → kurva peluruhan kafein mulus (`caffeineAt`, 12 titik sampel)
 *   • `ticks`    → penggaris skala jam tipis di tepi bawah (tugas berat/pengingat aktif lebih tegas)
 * - Sentuhan kursor desktop (`pointer: fine` saja, rAF-throttled) berupa kilau matte lembut 140px.
 * - Berhenti otomatis di luar viewport (DOM `data-paused`, 0 React re-render), tab tersembunyi, dan reduced motion.
 */
export function BitField({
  zone = "segar",
  variant = "idle",
  data,
  className = "",
}: BitFieldProps) {
  const reducedHook = useReducedMotion();
  const [mediaReduced, setMediaReduced] = useState(false);
  const reduced = Boolean(reducedHook) || mediaReduced;
  const tabVisible = useTabVisible();
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inViewportRef = useRef(true);
  const gradId = useId().replace(/:/g, "");

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMediaReduced(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  // Sinkronkan atribut data-paused langsung ke DOM agar scroll tidak memicu React re-render
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const applyPaused = () => {
      if (reduced || !tabVisible || !inViewportRef.current) {
        el.dataset.paused = "true";
      } else {
        delete el.dataset.paused;
      }
    };
    applyPaused();

    if (reduced || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        inViewportRef.current = entry.isIntersecting;
        applyPaused();
      },
      { rootMargin: "60px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced, tabVisible]);

  // Sentuhan kursor desktop (`pointer: fine` saja, rAF-throttled, kilau matte halus tanpa bintik)
  useEffect(() => {
    if (
      reduced ||
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!finePointer.matches) return;

    const wrap = wrapRef.current;
    const host = wrap?.parentElement;
    if (!wrap || !host) return;

    let rafId: number | null = null;
    let lastX = -200;
    let lastY = -200;

    const flush = () => {
      rafId = null;
      wrap.style.setProperty("--mx", `${lastX}px`);
      wrap.style.setProperty("--my", `${lastY}px`);
      wrap.dataset.cursorActive = "true";
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = host.getBoundingClientRect();
      lastX = Math.round(e.clientX - rect.left);
      lastY = Math.round(e.clientY - rect.top);
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const onLeave = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      delete wrap.dataset.cursorActive;
    };

    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [reduced]);

  const isPaused = reduced || !tabVisible;
  const zoneColor = ambientZoneVar(zone);

  const dataColumns = useMemo(() => {
    if (!mounted || !data) return [];
    if (variant === "decay" && data.kind === "decay") return dataToColumns(data);
    if (variant === "ticks" && data.kind === "ticks") return dataToColumns(data);
    if (variant === "progress" && data.kind === "progress")
      return dataToColumns(data);
    return [];
  }, [mounted, variant, data]);

  const decayCurve = useMemo(
    () =>
      variant === "decay" && dataColumns.length > 1
        ? decayCurvePaths(dataColumns, 240, 40)
        : { linePath: "", areaPath: "", hasData: false },
    [variant, dataColumns],
  );

  const progressPct = useMemo(() => {
    if (variant !== "progress" || dataColumns.length === 0) return 0;
    const headIdx = dataColumns.findIndex((c) => c.head);
    if (headIdx < 0) return 0;
    return Number((((headIdx + 1) / dataColumns.length) * 100).toFixed(1));
  }, [variant, dataColumns]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-ambient="bit-field"
      data-ambient-variant={variant}
      data-ambient-zone={zone}
      data-paused={isPaused ? "true" : undefined}
      style={{ "--bit-zone-color": zoneColor } as CSSProperties}
      className={`cd-ambient-layer pointer-events-none select-none absolute inset-0 overflow-hidden rounded-[inherit] z-0 ${className}`.trim()}
    >
      {/* Sentuhan kursor permukaan matte halus (desktop pointer: fine saja) */}
      <div className="cd-card-cursor-sheen absolute inset-0" />

      {/* Varian 1: idle — kilau tepi rambut atas & sapuan sudut kanan-bawah super tenang */}
      {variant === "idle" ? (
        <>
          <div className="cd-card-top-hairline absolute top-0 inset-x-0 h-px" />
          <div className="cd-card-idle-wash absolute inset-0" />
        </>
      ) : null}

      {/* Varian 2: decay (Kafein) — kurva peluruhan mulus mengikuti sisa kafein sekarang→tidur */}
      {variant === "decay" && decayCurve.hasData ? (
        <svg
          viewBox="0 0 240 40"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full h-10"
        >
          <defs>
            <linearGradient
              id={`cd-decay-grad-${gradId}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={zoneColor} stopOpacity="0.14" />
              <stop offset="100%" stopColor={zoneColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d={decayCurve.areaPath}
            fill={`url(#cd-decay-grad-${gradId})`}
            style={{
              transition: reduced ? "none" : "opacity 320ms var(--ease-out)",
            }}
          />
          <path
            d={decayCurve.linePath}
            fill="none"
            stroke={zoneColor}
            strokeWidth="1.25"
            strokeOpacity="0.34"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ) : null}

      {/* Varian 3: ticks (Jadwal & Pengingat) — penggaris skala jam tipis di tepi bawah */}
      {variant === "ticks" && dataColumns.length > 0 ? (
        <div className="absolute inset-x-4 bottom-0 h-3 flex items-end">
          <span className="absolute inset-x-0 bottom-0 h-px bg-border/50" />
          <div className="relative w-full h-full flex items-end justify-between">
            {dataColumns.map((col, idx) => {
              const isMajor = idx % 6 === 0;
              const isLit = col.intensity > 0;
              const hClass = col.heavy
                ? "h-2.5"
                : isLit
                  ? "h-2"
                  : isMajor
                    ? "h-1.5"
                    : "h-1";
              return (
                <span
                  key={col.index}
                  className={`w-[1.5px] rounded-t-[1px] ${hClass}`}
                  style={{
                    backgroundColor: isLit ? zoneColor : "var(--ink-3)",
                    opacity: col.heavy
                      ? 0.52
                      : isLit
                        ? 0.34
                        : isMajor
                          ? 0.16
                          : 0.08,
                    transition: reduced
                      ? "none"
                      : "opacity 260ms var(--ease-out), height 260ms var(--ease-out)",
                  }}
                />
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Varian 4: progress (Kalimat hari ini) — bilah tipis 3px tepi bawah bangun→sekarang */}
      {variant === "progress" && mounted && progressPct > 0 ? (
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-border/35">
          <div
            className="relative h-full rounded-r-full"
            style={{
              width: `${progressPct}%`,
              background: `linear-gradient(90deg, transparent 0%, ${zoneColor} 100%)`,
              opacity: 0.42,
              transition: reduced ? "none" : "width 360ms var(--ease-out)",
            }}
          >
            <span
              className={`absolute right-0 top-0 h-full w-3 rounded-full ${
                reduced ? "" : "cd-bit-pulse"
              }`}
              style={
                {
                  backgroundColor: zoneColor,
                  opacity: reduced ? 0.6 : undefined,
                  "--bit-dur": "3.6s",
                  "--bit-peak": "0.85",
                } as CSSProperties
              }
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
