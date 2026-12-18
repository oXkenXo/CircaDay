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
  idleBitSlots,
} from "@/lib/ambient";
import { useTabVisible } from "@/lib/motion";

export interface BitFieldProps {
  /** Zona warna dari energi SEKARANG (token `--cell-*`, tanpa hex). */
  zone?: AmbientZone;
  /** Mode latar: `idle` (bernapas), `decay` (kafein), `ticks` (pengingat/tugas), `progress` (hari berjalan). */
  variant?: BitFieldVariant;
  /** Data opsional untuk varian pembawa data (`decay`, `ticks`, `progress`). */
  data?: AmbientColumnInput;
  /** Seed stabil per kartu agar posisi bit deterministik dan bebas hydration mismatch. */
  seed?: string | number;
  className?: string;
}

const subscribeNoop = () => () => {};

/**
 * Latar kartu "bernapas" turunan matriks bit LED baterai 24 sel (DESIGN.md §4.10).
 * - Titik dasar via CSS radial-gradient (tanpa ribuan node DOM).
 * - Bit menyala maks 8 elemen absolut per kartu pada varian `idle` (dihitung klien setelah mount).
 * - Varian `decay`, `ticks`, dan `progress` membawa data nyata dari mesin energi.
 * - Sentuhan kursor desktop (`pointer: fine` saja, rAF-throttled) menerangi bit dalam radius ±80px.
 * - Berhenti otomatis di luar viewport (`IntersectionObserver`), tab tersembunyi, dan `prefers-reduced-motion`.
 */
export function BitField({
  zone = "segar",
  variant = "idle",
  data,
  seed = "panel",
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
  const patternId = useId().replace(/:/g, "");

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

  // Sentuhan kursor desktop (`pointer: fine` saja, rAF-throttled, 0 React re-render)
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

  // Posisi bit varian idle dihitung deterministik di klien setelah mount (hindari hydration mismatch)
  const idleSlots = useMemo(
    () => (mounted && variant === "idle" ? idleBitSlots(seed) : []),
    [mounted, variant, seed],
  );

  // Kolom pembawa data (decay / ticks / progress)
  const dataColumns = useMemo(() => {
    if (!mounted || !data) return [];
    if (variant === "decay" && data.kind === "decay") return dataToColumns(data);
    if (variant === "ticks" && data.kind === "ticks") return dataToColumns(data);
    if (variant === "progress" && data.kind === "progress")
      return dataToColumns(data);
    return [];
  }, [mounted, variant, data]);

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
      {/* Lapisan dasar: grid titik LED 2px (12px desktop / 14px mobile) dipudarkan di area teks */}
      <div className="cd-bit-grid absolute inset-0" />

      {/* Sentuhan kursor desktop: menerangi titik sekitar ±80px dari kursor */}
      <div className="cd-bit-cursor absolute inset-0" />

      {/* Varian 1: idle — 5–8 bit acak deterministik menyala-padam tenang */}
      {variant === "idle" && mounted
        ? (reduced ? idleSlots.slice(0, 3) : idleSlots).map((slot) => (
            <span
              key={slot.id}
              className={`absolute rounded-[1px] ${
                reduced ? "" : "cd-bit-pulse"
              }`}
              style={
                {
                  left: `${slot.xPct}%`,
                  top: `${slot.yPct}%`,
                  width: `${slot.sizePx}px`,
                  height: `${slot.sizePx}px`,
                  backgroundColor: zoneColor,
                  opacity: reduced ? 0.16 : undefined,
                  "--bit-dur": `${slot.durationSec}s`,
                  "--bit-delay": `${slot.delaySec}s`,
                } as CSSProperties
              }
            />
          ))
        : null}

      {/* Varian 2: decay (Kafein) — 12 kolom bit menurun kiri→kanan sesuai sisa kafein */}
      {variant === "decay" && dataColumns.length > 0 ? (
        <svg
          viewBox="0 0 240 44"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full h-11"
        >
          <defs>
            <pattern
              id={`cd-decay-pat-${patternId}`}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
            >
              <rect width="2.2" height="2.2" rx="0.5" fill={zoneColor} />
            </pattern>
          </defs>
          {dataColumns.map((col) => {
            const colW = 240 / dataColumns.length;
            const barH = Math.max(4, Math.round(col.intensity * 38));
            const opacity =
              col.intensity <= 0.01
                ? 0
                : Number((0.08 + col.intensity * 0.28).toFixed(3));
            return (
              <rect
                key={col.index}
                x={col.index * colW + 1}
                y={44 - barH}
                width={Math.max(2, colW - 2)}
                height={barH}
                fill={`url(#cd-decay-pat-${patternId})`}
                style={{
                  opacity,
                  transition: reduced
                    ? "none"
                    : "opacity 320ms var(--ease-out)",
                }}
              />
            );
          })}
        </svg>
      ) : null}

      {/* Varian 3: ticks (Pengingat / Jadwal tugas) — kolom samar pada jam aktif, tugas berat lebih terang */}
      {variant === "ticks" && dataColumns.length > 0 ? (
        <svg
          viewBox="0 0 240 28"
          preserveAspectRatio="none"
          className="absolute inset-x-3 bottom-1.5 w-[calc(100%-24px)] h-7"
        >
          <defs>
            <pattern
              id={`cd-ticks-pat-${patternId}`}
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <rect width="2.2" height="2.2" rx="0.5" fill={zoneColor} />
            </pattern>
          </defs>
          {dataColumns.map((col) => {
            if (col.intensity <= 0) return null;
            const colW = 240 / dataColumns.length;
            const barH = col.heavy ? 22 : 14;
            const opacity = col.heavy
              ? Math.min(0.38, 0.2 + col.intensity * 0.18)
              : Math.min(0.28, 0.12 + col.intensity * 0.14);
            return (
              <rect
                key={col.index}
                x={col.index * colW + 1}
                y={28 - barH}
                width={Math.max(3, colW - 2)}
                height={barH}
                rx="1"
                fill={`url(#cd-ticks-pat-${patternId})`}
                style={{
                  opacity: Number(opacity.toFixed(3)),
                  transition: reduced
                    ? "none"
                    : "opacity 260ms var(--ease-out)",
                }}
              />
            );
          })}
        </svg>
      ) : null}

      {/* Varian 4: progress (Kalimat hari ini) — satu baris bit tepi bawah terisi bangun→sekarang, ujung berkedip */}
      {variant === "progress" && dataColumns.length > 0 ? (
        <div className="absolute inset-x-4 bottom-2 flex items-center gap-[3px]">
          {dataColumns.map((col) => (
            <span
              key={col.index}
              className={`h-[4px] flex-1 rounded-[1px] ${
                col.head && !reduced ? "cd-bit-pulse" : ""
              }`}
              style={
                {
                  backgroundColor:
                    col.intensity > 0.2 ? zoneColor : "var(--ink-3)",
                  opacity: col.head
                    ? reduced
                      ? 0.36
                      : undefined
                    : col.intensity > 0.2
                      ? Number((0.12 + col.intensity * 0.2).toFixed(3))
                      : 0.1,
                  transition: reduced
                    ? "none"
                    : "opacity 280ms var(--ease-out), background-color 280ms var(--ease-out)",
                  "--bit-dur": "2.8s",
                  "--bit-delay": "0s",
                  "--bit-peak": "0.4",
                } as CSSProperties
              }
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
