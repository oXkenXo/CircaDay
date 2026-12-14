import type { Metadata } from "next";
import { PageTransition } from "@/components/shell/PageTransition";
import { HistoryClient } from "@/components/history/HistoryClient";

export const metadata: Metadata = {
  title: "Riwayat",
};

export default function HistoryPage() {
  return (
    <PageTransition>
      <HistoryClient />
    </PageTransition>
  );
}
