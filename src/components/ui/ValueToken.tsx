"use client";

import { ChevronDown } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export interface ValueTokenProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  /** Keadaan terpilih saat popover terbuka (DESIGN 10) */
  selected?: boolean;
  /** Nilai belum diisi pengguna (FR-46): tampil sebagai kontrol berbingkai putus-putus */
  unfilled?: boolean;
  children: ReactNode;
}

/**
 * Kontrol nilai interaktif untuk “Kalimat hari ini” dan kalimat profil (P1-4, DESIGN 10 & 11):
 * - Tampil seperti kontrol nyata (latar band + bingkai tegas + ikon kecil), bukan sekadar teks bergaris.
 * - Area ketuk >= 44px lewat kelas `.hit` dan padding nyaman tanpa membesarkan ukuran huruf.
 */
export function ValueToken({
  ref,
  selected = false,
  unfilled = false,
  className = "",
  type = "button",
  children,
  ...rest
}: ValueTokenProps) {
  const stateCls = selected
    ? "bg-ink text-on-ink border-ink"
    : unfilled
      ? "bg-band/70 text-ink border-dashed border-ink-2 hover:bg-band hover:border-ink"
      : "bg-band text-ink border-border hover:border-ink-2";
  return (
    <button
      ref={ref}
      type={type}
      aria-expanded={selected}
      className={`hit btn-press lift-hover inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1.5 sm:px-2 sm:py-1 font-medium leading-[1.2] align-baseline cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${stateCls} ${className}`.trim()}
      {...rest}
    >
      <span>{children}</span>
      <ChevronDown
        size={13}
        strokeWidth={2}
        absoluteStrokeWidth
        aria-hidden="true"
        className={`shrink-0 transition-transform duration-[var(--dur-fast)] ${
          selected ? "rotate-180 opacity-90" : "opacity-65"
        }`}
      />
    </button>
  );
}
