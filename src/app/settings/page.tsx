import type { Metadata } from "next";
import { PageTransition } from "@/components/shell/PageTransition";
import { SettingsClient } from "@/components/settings/SettingsClient";

export const metadata: Metadata = {
  title: "Pengaturan",
};

export default function SettingsPage() {
  return (
    <PageTransition>
      <SettingsClient />
    </PageTransition>
  );
}
