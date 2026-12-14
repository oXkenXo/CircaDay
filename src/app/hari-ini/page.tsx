import type { Metadata } from "next";
import { TodayClient } from "@/components/today/TodayClient";

export const metadata: Metadata = {
  title: "Hari ini",
};

export default function HariIniPage() {
  return <TodayClient />;
}
