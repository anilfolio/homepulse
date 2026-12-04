"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { PageTransition } from "@/components/ui/PageTransition";

export default function SchedulerLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  // Standalone tabs for Tracker
  if (
    pathname?.startsWith("/scheduler/tracker")
  ) {
    return (
      <AuthGuard allowedRoles={["SCHEDULER", "ADMIN"]}>
        <div className="h-screen w-full overflow-hidden bg-page-bg font-sans">{children}</div>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard allowedRoles={["SCHEDULER", "ADMIN"]}>
      <div className="flex h-screen overflow-hidden bg-page-bg font-sans">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden relative">
          <TopBar onMenuClick={() => setSidebarOpen(true)} />
          <main className="flex-1 overflow-y-auto px-4 lg:px-6 py-4 sm:py-6 pb-24 md:pb-12 transition-all duration-300 ease-in-out">
            <PageTransition>{children}</PageTransition>
          </main>
          <MobileBottomNav />
        </div>
      </div>
    </AuthGuard>
  );
}

