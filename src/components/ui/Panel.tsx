import type { ReactNode } from "react";

interface PanelProps {
  id?: string;
  title?: string;
  titleId?: string;
  rightSlot?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * Panel putih satu tingkat (DESIGN.md 4.1 & 8):
 * latar surface, garis 1px border, radius 16px, tanpa bayangan, tanpa panel bersarang.
 */
export function Panel({
  id,
  title,
  titleId,
  rightSlot,
  className = "",
  children,
}: PanelProps) {
  const headingId = titleId ?? (id ? `${id}-heading` : undefined);

  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`bg-surface border border-border rounded-[16px] p-4 sm:p-6 ${className}`.trim()}
    >
      {title ? (
        <div className="flex items-baseline justify-between gap-3 mb-4">
          <h2 id={headingId} className="text-section-title text-ink">
            {title}
          </h2>
          {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
