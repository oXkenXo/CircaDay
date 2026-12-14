import { type ReactNode, ViewTransition } from "react";

interface PageTransitionProps {
  children: ReactNode;
}

/**
 * Pembungkus transisi halaman bawaan React 19.3 / Next.js 16 (`<ViewTransition>`).
 * Harus berada sebagai elemen terluar di tiap `page.tsx` (bukan di `layout.tsx`)
 * agar animasi enter/exit berarah (`maju` / `mundur`) dan `page-fade` aktif.
 */
export function PageTransition({ children }: PageTransitionProps) {
  return (
    <ViewTransition
      enter={{
        maju: "nav-maju",
        mundur: "nav-mundur",
        default: "page-fade",
      }}
      exit={{
        maju: "nav-maju",
        mundur: "nav-mundur",
        default: "page-fade",
      }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
