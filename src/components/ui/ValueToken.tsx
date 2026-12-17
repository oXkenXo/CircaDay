"use client";

import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export interface ValueTokenProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  /** Keadaan terpilih saat popover terbuka (DESIGN 10) */
  selected?: boolean;
  /** Nilai belum diisi pengguna (FR-46): tampil pucat + garis putus-putus lembut */
  unfilled?: boolean;
  children: ReactNode;
}

/**
 * Token nilai interaktif untuk “Kalimat hari ini” dan kalimat profil (DESIGN.md v2 bagian 10 & 11):
 * 6 keadaan lengkap: diam (garis bawah putus-putus 1,5px offset 4px), hover (bg-band + garis penuh + M2),
 * tekan (M1 scale 0.97), fokus (cincin 2px), nonaktif, terpilih (bg-ink text-on-ink), belum diisi (ink-2).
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
    ? "bg-ink text-on-ink no-underline"
    : unfilled
      ? "bg-band/55 text-ink-2 underline decoration-[1.5px] decoration-dotted underline-offset-[4px] hover:bg-band hover:text-ink hover:decoration-solid"
      : "bg-band/70 text-ink underline decoration-[1.5px] decoration-dashed decoration-ink/45 underline-offset-[4px] hover:bg-band hover:decoration-solid hover:decoration-ink";
  return (
    <button
      ref={ref}
      type={type}
      aria-expanded={selected}
      className={`btn-press lift-hover inline-flex items-baseline rounded-[4px] px-1.5 py-0.5 font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${stateCls} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
