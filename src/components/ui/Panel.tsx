import type { ReactNode } from "react";

interface PanelProps {
  id?: string;
  title?: string;
  titleId?: string;
  rightSlot?: ReactNode;
  /** Tanda khas 4.7 opsional: sudut kanan atas terpotong 16px (maks 1 Panel utama per halaman) */
  chamfered?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Panel putih satu tingkat (DESIGN.md v2 revisi 14 Des: 4.1, 4.2, 4.7, 11):
 * latar `surface`, garis 1px `border`, radius tegas 4px, tanpa bayangan, tanpa motif vektor.
 */
export function Panel({
  id,
  title,
  titleId,
  rightSlot,
  chamfered = false,
  className = "",
  children,
}: PanelProps) {
  const headingId = titleId ?? (id ? `${id}-heading` : undefined);

  if (chamfered) {
    return (
      <section
        id={id}
        aria-labelledby={title ? headingId : undefined}
        className={`relative p-4 sm:p-6 ${className}`.trim()}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 panel-chamfer-frame z-0"
        />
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

  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`relative bg-surface border border-border rounded-[4px] shadow-[var(--shadow-panel)] p-4 sm:p-6 ${className}`.trim()}
    >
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
