"use client";

import React from "react";
import { Plus, AlertCircle } from "lucide-react";
import clsx from "clsx";

interface HeaderProps {
  viewMode: "Day" | "Week" | "Month";
  setViewMode: (mode: "Day" | "Week" | "Month") => void;
  openShiftsCount: number;
  totalShiftsCount?: number;
  onCreateShift?: () => void;
}

export function Header({
  viewMode,
  setViewMode,
  openShiftsCount,
  totalShiftsCount,
  onCreateShift,
}: HeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Scheduling &amp; Shift Board
          </h1>
          {totalShiftsCount !== undefined && (
            <span className="bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-slate-200 tabular-nums">
              {totalShiftsCount} Shifts
            </span>
          )}
          {openShiftsCount > 0 && (
            <span className="bg-red-50 text-red-600 text-xs font-semibold px-2 py-0.5 rounded-full border border-red-200/60 inline-flex items-center gap-1 tabular-nums">
              <AlertCircle className="w-3.5 h-3.5" />
              {openShiftsCount} Open
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Real-time dispatch, caregiver coverage, and smart compliance guardrails.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
        <div className="flex bg-white backdrop-blur-xl rounded-full p-1 border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)] hover:border-brand-teal/40 transition-all duration-300">
          {(["Day", "Week", "Month"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={clsx(
                "px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer",
                viewMode === mode
                  ? "bg-brand-teal text-white shadow-md"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              )}
            >
              {mode}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onCreateShift}
          className="flex items-center justify-center gap-2 bg-brand-teal text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-full hover:bg-teal-700 transition-all duration-200 shadow-[0_6px_32px_rgba(0,0,0,0.08)] active:scale-95 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Shift</span>
        </button>
      </div>
    </div>
  );
}
