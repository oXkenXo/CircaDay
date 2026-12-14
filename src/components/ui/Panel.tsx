import type { ReactNode } from "react";

export type PanelMotif = "none" | "dial" | "wave" | "grid-corner";

interface PanelProps {
  id?: string;
  title?: string;
  titleId?: string;
  rightSlot?: ReactNode;
  /** Motif vektor teknis tipis 1px di sudut kartu (selaras bahasa instrumen CircaDay) */
  motif?: PanelMotif;
  className?: string;
  children: ReactNode;
}

function PanelVectorMotif({ motif }: { motif: PanelMotif }) {
  if (motif === "none") return null;

  if (motif === "dial") {
    return (
      <svg
        width="160"
        height="160"
        viewBox="0 0 160 160"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none select-none absolute -top-3 -right-3 opacity-65"
      >
        <circle cx="144" cy="16" r="108" stroke="var(--border)" strokeWidth="1" strokeDasharray="3 5" />
        <circle cx="144" cy="16" r="76" stroke="var(--border)" strokeWidth="1" />
        <circle cx="144" cy="16" r="44" stroke="var(--band)" strokeWidth="1.25" />
        <line x1="144" y1="60" x2="144" y2="72" stroke="var(--border)" strokeWidth="1.25" />
        <line x1="100" y1="16" x2="88" y2="16" stroke="var(--border)" strokeWidth="1.25" />
        <line x1="113" y1="47" x2="104" y2="56" stroke="var(--border)" strokeWidth="1.25" />
        <circle cx="90" cy="70" r="2.5" fill="var(--canvas)" stroke="var(--ink-2)" strokeWidth="1.25" />
      </svg>
    );
  }

  if (motif === "wave") {
    return (
      <svg
        width="220"
        height="68"
        viewBox="0 0 220 68"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-0 right-0 opacity-60"
      >
        <path
          d="M 10 56 C 48 56, 62 24, 102 24 C 142 24, 158 48, 220 42"
          stroke="var(--border)"
          strokeWidth="1.15"
        />
        <path
          d="M 38 66 C 78 66, 94 38, 134 38 C 170 38, 186 58, 220 54"
          stroke="var(--band)"
          strokeWidth="1.25"
        />
        <circle cx="102" cy="24" r="2.4" fill="var(--surface)" stroke="var(--ink-2)" strokeWidth="1.25" />
      </svg>
    );
  }

  // grid-corner: siku ukur instrumen + penanda presisi
  return (
    <svg
      width="136"
      height="92"
      viewBox="0 0 136 92"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none select-none absolute top-0 right-0 opacity-65"
    >
      <path d="M 36 0 V 28 H 136" stroke="var(--border)" strokeWidth="1" />
      <path d="M 86 0 V 58 H 136" stroke="var(--border)" strokeWidth="1" strokeDasharray="3 4" />
      <line x1="86" y1="22" x2="86" y2="34" stroke="var(--ink-2)" strokeWidth="1.25" />
      <line x1="80" y1="28" x2="92" y2="28" stroke="var(--ink-2)" strokeWidth="1.25" />
      <rect x="104" y="10" width="20" height="8" rx="2.5" stroke="var(--border)" strokeWidth="1" />
    </svg>
  );
}

/**
 * Panel putih satu tingkat (DESIGN.md 4.1 & 8):
 * latar surface, garis 1px border, radius 18px, tanpa bayangan, tanpa panel bersarang.
 */
export function Panel({
  id,
  title,
  titleId,
  rightSlot,
  motif = "none",
  className = "",
  children,
}: PanelProps) {
  const headingId = titleId ?? (id ? `${id}-heading` : undefined);

  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`relative bg-surface border border-border rounded-[18px] p-4 sm:p-6 ${className}`.trim()}
    >
      {motif !== "none" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 rounded-[inherit] overflow-hidden"
        >
          <PanelVectorMotif motif={motif} />
        </div>
      ) : null}
      <div className="relative z-10 flex flex-col flex-1 h-full">
        {title ? (
          <div className="flex items-baseline justify-between gap-3 mb-4">
            <h2 id={headingId} className="text-section-title text-ink">
              {title}
            </h2>
            {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}
