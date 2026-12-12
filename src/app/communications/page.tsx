import React from "react";
import { CommunicationsLayout } from "@/components/communications/CommunicationsLayout";

export default function CommunicationsPage() {
  return (
    <div className="w-full mx-auto space-y-5 flex flex-col min-h-[580px] lg:h-[calc(100vh-140px)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Communications</h1>
          <p className="text-xs text-slate-500 mt-1">Unified messaging across your agency</p>
        </div>
      </div>

      {/* Main Layout Area */}
      <div className="flex-1 min-h-0">
        <CommunicationsLayout />
      </div>
    </div>
  );
}
