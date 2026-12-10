"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AppLayout } from "@/components/layout/AppLayout";
import { HRNavHeader } from "@/components/caregivers/HRNavHeader";

const HR_TAB_ROUTES = new Set([
  "/caregivers",
  "/caregivers/recruiting",
  "/caregivers/onboarding",
  "/caregivers/time-off",
]);

export default function CaregiversLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const normalizedPath = pathname ? pathname.replace(/\/+$/, "") || "/" : "/caregivers";
  const showHrHeader = HR_TAB_ROUTES.has(normalizedPath);

  return <AppLayout topSlot={showHrHeader ? <HRNavHeader /> : undefined}>{children}</AppLayout>;
}
