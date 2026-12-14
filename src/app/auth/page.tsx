import type { Metadata } from "next";
import { AuthClient } from "@/components/auth/AuthClient";
import { PageTransition } from "@/components/shell/PageTransition";

export const metadata: Metadata = {
  title: "Masuk",
};

export default function AuthPage() {
  return (
    <PageTransition>
      <AuthClient />
    </PageTransition>
  );
}
