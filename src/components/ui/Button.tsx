"use client";

import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "text" | "toggle";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  variant?: ButtonVariant;
  /** Permukaan tombol: terang (default) atau panggung gelap (DESIGN 11) */
  surface?: "light" | "stage";
  active?: boolean;
  loading?: boolean;
  loadingText?: string;
  children: ReactNode;
}

const BASE =
  "btn-press btn-trim inline-flex items-center justify-center gap-2 font-medium text-[15px] leading-[1.33] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none";

function getVariantClass(
  variant: ButtonVariant,
  surface: "light" | "stage",
  active: boolean,
): string {
  if (surface === "stage") {
    switch (variant) {
      case "primary":
        return "h-12 px-6 rounded-full bg-on-stage text-stage hover:bg-on-stage/90";
      case "secondary":
        return "h-12 px-6 rounded-full bg-transparent border border-stage-line text-on-stage hover:border-on-stage-2";
      case "danger":
        return "h-12 px-6 rounded-full bg-transparent border border-accent text-accent hover:bg-accent/10";
      case "text":
        return "min-h-11 px-1 text-on-stage btn-text-clean bg-transparent rounded-[4px]";
      case "toggle":
        return active
          ? "h-12 px-6 rounded-full border border-on-stage bg-on-stage text-stage"
          : "h-12 px-6 rounded-full border border-stage-line bg-transparent text-on-stage hover:border-on-stage-2";
    }
  }

  switch (variant) {
    case "primary":
      return "h-12 px-6 rounded-full bg-ink text-on-ink hover:bg-ink/90";
    case "secondary":
      return "h-12 px-6 rounded-full bg-surface border border-border text-ink hover:border-ink-2";
    case "danger":
      return "h-12 px-6 rounded-full bg-surface border border-accent-text text-accent-text hover:bg-bg";
    case "text":
      return "min-h-11 px-1 text-ink btn-text-clean bg-transparent rounded-[4px]";
    case "toggle":
      return active
        ? "h-12 px-6 rounded-full border border-ink bg-ink text-on-ink"
        : "h-12 px-6 rounded-full border border-border bg-surface text-ink hover:border-ink-2 hover:bg-band";
  }
}

/**
 * Tombol utama/sekunder/teks/toggle sesuai DESIGN.md v2 bagian 10 & 11:
 * tinggi 48px, padding samping 24px, 6 keadaan lengkap, dukungan konteks `light` & `stage`,
 * serta lebar terkunci saat `loadingText` aktif (inline-grid).
 */
export function Button({
  ref,
  variant = "primary",
  surface = "light",
  active = false,
  loading = false,
  loadingText,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const variantCls = getVariantClass(variant, surface, active);

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-pressed={variant === "toggle" ? active : undefined}
      className={`${BASE} ${variantCls} ${className}`.trim()}
      {...rest}
    >
      {loadingText ? (
        <span className="inline-grid place-items-center">
          <span
            aria-hidden={loading || undefined}
            className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-2 ${
              loading ? "invisible" : ""
            }`}
          >
            {children}
          </span>
          <span
            aria-hidden={!loading || undefined}
            className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-2 ${
              loading ? "" : "invisible"
            }`}
          >
            {loadingText}
          </span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
