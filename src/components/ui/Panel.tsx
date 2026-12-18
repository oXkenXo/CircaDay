import type { ReactNode } from "react";
import { BitField } from "@/components/ambient/BitField";
import type {
  AmbientColumnInput,
  AmbientZone,
  BitFieldVariant,
} from "@/lib/ambient";

interface PanelProps {
  id?: string;
  title?: string;
  titleId?: string;
  rightSlot?: ReactNode;
  /** Tanda khas 4.7 opsional: sudut kanan atas terpotong 16px (maks 1 Panel utama per halaman) */
  chamfered?: boolean;
  /** Lapisan Bit ambient opsional (DESIGN 4.10). Default mati agar tidak semua kartu ramai. */
  ambient?: BitFieldVariant;
  /** Zona warna Lapisan Bit (diambil dari energi SEKARANG). */
  ambientZone?: AmbientZone;
  /** Data untuk varian pembawa data (`decay`, `ticks`, `progress`). */
  ambientData?: AmbientColumnInput;
  /** Seed stabil per kartu (default dari `id` atau `title`). */
  ambientSeed?: string | number;
  className?: string;
  children: ReactNode;
}

/**
 * Panel satu tingkat (DESIGN.md v2 revisi 14 Des & 4.10):
 * latar `surface`, garis 1px `border`, radius tegas 4px, tanpa motif dekoratif,
 * dengan Lapisan Bit ambient opsional (bawaan nonaktif).
 */
export function Panel({
  id,
  title,
  titleId,
  rightSlot,
  chamfered = false,
  ambient,
  ambientZone = "segar",
  ambientData,
  ambientSeed,
  className = "",
  children,
}: PanelProps) {
  const headingId = titleId ?? (id ? `${id}-heading` : undefined);
  const resolvedSeed = ambientSeed ?? id ?? title ?? "panel";

  if (chamfered) {
    return (
      <section
        id={id}
        aria-labelledby={title ? headingId : undefined}
        className={`relative p-4 sm:p-6 ${className}`.trim()}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 panel-chamfer-frame z-0 overflow-hidden"
        >
          {ambient ? (
            <BitField
              variant={ambient}
              zone={ambientZone}
              data={ambientData}
              seed={resolvedSeed}
            />
          ) : null}
        </span>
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
      {ambient ? (
        <BitField
          variant={ambient}
          zone={ambientZone}
          data={ambientData}
          seed={resolvedSeed}
        />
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
