"use client";

import React, { useState } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { SessionSecurityGuard } from "./SessionSecurityGuard";
import { PageTransition } from "@/components/ui/PageTransition";

export function AppLayout({
  children,
  topSlot,
}: {
  children: React.ReactNode;
  topSlot?: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-page-bg">
      <SessionSecurityGuard />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden relative">
        <TopBar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 pb-6 custom-scrollbar transition-all duration-300 ease-in-out">
          {topSlot}
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
