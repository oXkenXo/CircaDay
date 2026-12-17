import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BatteryDevShowcase } from "@/components/dev/BatteryDevShowcase";

export const metadata: Metadata = {
  title: "Uji baterai (E1)",
  description:
    "Halaman uji sementara Epic E1 untuk memverifikasi Battery24, garis waktu, penanda seret, Character, dan komponen dasar.",
};

/**
 * Halaman uji sementara /dev/baterai untuk Epic E1 (dihapus di E8).
 */
export default function DevBatteryPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1120px] px-4 md:px-6 lg:px-8 py-12">
          <div className="h-[112px] rounded-[16px] bg-border" />
        </div>
      }
    >
      <BatteryDevShowcase />
    </Suspense>
  );
}
