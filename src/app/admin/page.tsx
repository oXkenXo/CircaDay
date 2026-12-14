import type { Metadata } from "next";
import { AdminClient } from "@/components/admin/AdminClient";
import { PageTransition } from "@/components/shell/PageTransition";

export const metadata: Metadata = {
  title: "Panel admin",
};

export default function AdminPage() {
  return (
    <PageTransition>
      <AdminClient />
    </PageTransition>
  );
}
