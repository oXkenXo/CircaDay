import type { Metadata } from "next";
import { PageTransition } from "@/components/shell/PageTransition";
import { RecoveryClient } from "@/components/recovery/RecoveryClient";

export const metadata: Metadata = {
  title: "Pemulihan",
};

export default function RecoveryPage() {
  return (
    <PageTransition>
      <RecoveryClient />
    </PageTransition>
  );
}
