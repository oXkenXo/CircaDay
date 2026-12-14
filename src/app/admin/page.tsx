import type { Metadata } from "next";
import { AdminClient } from "@/components/admin/AdminClient";

export const metadata: Metadata = {
  title: "Panel admin",
};

export default function AdminPage() {
  return <AdminClient />;
}
