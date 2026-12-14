import type { Metadata } from "next";
import { AuthClient } from "@/components/auth/AuthClient";

export const metadata: Metadata = {
  title: "Masuk",
};

export default function AuthPage() {
  return <AuthClient />;
}
