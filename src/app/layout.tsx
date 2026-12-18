import type { Metadata, Viewport } from "next";
import { Gabarito, Lexend } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { SmoothScrollProvider } from "@/components/shell/SmoothScrollProvider";
import "./globals.css";

const gabarito = Gabarito({
  variable: "--font-gabarito",
  subsets: ["latin"],
  weight: ["700"],
  display: "swap",
});

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "Hari ini — CircaDay",
    template: "%s — CircaDay",
  },
  description:
    "Simulator baterai energi 24 jam berbasis rutinitas harian, kafein, beban tugas, dan sensor perangkat. Bukan alat medis.",
  openGraph: {
    title: "CircaDay — Simulator Baterai Energi 24 Jam",
    description:
      "Lihat baterai energimu jam demi jam, coba skenario Gimana kalau, dan atur jadwal tugas sesuai kapasitas harianmu.",
    type: "website",
    locale: "id_ID",
  },
  twitter: {
    card: "summary_large_image",
    title: "CircaDay — Simulator Baterai Energi 24 Jam",
    description:
      "Simulator baterai energi 24 jam berbasis rutinitas harian dan sensor perangkat.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#141A1C",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-theme="dark"
      suppressHydrationWarning
      className={`${gabarito.variable} ${lexend.variable}`}
    >
      <head>
        {/* Skrip blocking untuk mencegah kedipan tema sebelum render (FRONTEND.md 4 no. 3 & 14) */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme-init.js" />
      </head>
      <body>
        <SmoothScrollProvider />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
