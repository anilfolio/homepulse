"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Sidebar } from "@/components/layout/Sidebar";
import { SessionSecurityGuard } from "@/components/layout/SessionSecurityGuard";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { PortalTopBar } from "./PortalTopBar";
import { FeedbackFAB } from "./FeedbackFAB";
import { PageTransition } from "@/components/ui/PageTransition";

export function PortalLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { state } = useAgencyStore();
  const prefs = state.portalPreferences;

  const fontScaleClass =
    prefs.fontSize === "Extra Large"
      ? "text-[17px]"
      : prefs.fontSize === "Large (High Readability)"
        ? "text-[15.5px]"
        : "";

  return (
    <div
      className={clsx(
        "flex h-screen overflow-hidden bg-page-bg",
        fontScaleClass,
        prefs.highContrast && "contrast-125"
      )}
    >
      <SessionSecurityGuard />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden relative">
        <PortalTopBar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto px-4 lg:px-6 py-4 pb-24 md:pb-10 custom-scrollbar transition-all duration-300 ease-in-out">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <FeedbackFAB />
      <MobileBottomNav />
    </div>
  );
}
