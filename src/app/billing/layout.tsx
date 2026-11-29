import React from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthGuard } from "@/components/auth/AuthGuard";

export default function BillingLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={["BILLING_FINANCE_STAFF", "ADMIN"]}>
      <AppLayout>{children}</AppLayout>
    </AuthGuard>
  );
}
