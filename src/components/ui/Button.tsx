"use client";

import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "text" | "toggle";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  variant?: ButtonVariant;
  active?: boolean;
  loading?: boolean;
  loadingText?: string;
  children: ReactNode;
}

const BASE =
  "btn-press btn-trim inline-flex items-center justify-center gap-2 font-medium text-[15px] leading-[1.33] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "h-12 px-5 rounded-full bg-ink text-on-ink",
  secondary: "h-12 px-5 rounded-full bg-surface border border-border text-ink",
  danger: "h-12 px-5 rounded-full bg-surface border border-accent-text text-accent-text",
  text: "min-h-11 px-1 text-ink link-clean bg-transparent rounded-[6px]",
  toggle: "h-12 px-5 rounded-full border",
};

export function Button({
  ref,
  variant = "primary",
  active = false,
  loading = false,
  loadingText,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const toggleStyle =
    variant === "toggle"
      ? active
        ? "bg-ink text-on-ink border-ink"
        : "bg-surface text-ink border-border"
      : "";

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-pressed={variant === "toggle" ? active : undefined}
      className={`${BASE} ${VARIANT_CLASS[variant]} ${toggleStyle} ${className}`.trim()}
      {...rest}
    >
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
