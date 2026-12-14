import type { Metadata } from "next";
import { PageTransition } from "@/components/shell/PageTransition";
import { TodayClient } from "@/components/today/TodayClient";

export const metadata: Metadata = {
  title: "Hari ini",
};

export default function HariIniPage() {
  return (
    <PageTransition>
      <TodayClient />
    </PageTransition>
  );
}
