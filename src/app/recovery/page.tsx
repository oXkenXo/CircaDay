import type { Metadata } from "next";
import { RecoveryClient } from "@/components/recovery/RecoveryClient";

export const metadata: Metadata = {
  title: "Pemulihan",
};

export default function RecoveryPage() {
  return <RecoveryClient />;
}
