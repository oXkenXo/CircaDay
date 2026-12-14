import type { ReactNode } from "react";

interface StageProps {
  id?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  className?: string;
  /** Aktifkan grid 12 kolom di dalam panggung (DESIGN 4.1 & 5.4) */
  withGrid?: boolean;
  /** Motif busur instrumen tipis 1px di sudut kanan atas panggung */
  motif?: "none" | "dial";
  children: ReactNode;
}

/**
 * Lapisan L3 Panggung Instrumen (DESIGN.md v2 bagian 4.1, 5.4, 11, 15):
 * latar `stage` (#18231F / malam #0D1311 + 1px `stage-line`), radius 28px (mobile 20px),
 * padding 32px (mobile 20px), garis cahaya atas `stage-edge`, tanpa bayangan.
 */
export function Stage({
  id,
  ariaLabel,
  ariaLabelledBy,
  className = "",
  withGrid = false,
  motif = "dial",
  children,
}: StageProps) {
  return (
    <section
      id={id}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={`relative stage-surface rounded-[20px] md:rounded-[28px] p-5 md:p-8 ${
        withGrid ? "grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 gap-4 md:gap-6" : ""
      } ${className}`.trim()}
    >
      {motif === "dial" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 rounded-[inherit] overflow-hidden"
        >
          <svg
            width="240"
            height="190"
            viewBox="0 0 240 190"
            fill="none"
            className="absolute top-0 right-0 opacity-45"
          >
            <circle cx="216" cy="24" r="148" stroke="var(--stage-line)" strokeWidth="1" strokeDasharray="3 6" />
            <circle cx="216" cy="24" r="102" stroke="var(--stage-line)" strokeWidth="1" />
            <line x1="216" y1="126" x2="216" y2="140" stroke="var(--stage-line)" strokeWidth="1.25" />
            <line x1="114" y1="24" x2="100" y2="24" stroke="var(--stage-line)" strokeWidth="1.25" />
            <line x1="144" y1="96" x2="134" y2="106" stroke="var(--stage-line)" strokeWidth="1.25" />
          </svg>
        </div>
      ) : null}
      {children}
    </section>
  );
}
