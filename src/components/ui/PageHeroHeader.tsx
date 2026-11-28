"use client";

import React from "react";
import { cn } from "./Card";

interface PageHeroHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  stats?: { label: string; value: string | number; accent?: "mint" | "blue" | "amber" | "rose" }[];
  variant?: "navy" | "glass";
  className?: string;
}

export function PageHeroHeader({
  eyebrow = "HomePulse Live Telemetry",
  title,
  subtitle,
  actions,
  stats,
  variant = "navy",
  className,
}: PageHeroHeaderProps) {
  const isNavy = variant === "navy";

  return (
    <div
      className={cn(
        "rounded-2xl p-5 sm:p-6 relative overflow-hidden transition-all",
        isNavy ? "hp-navy-command text-white" : "hp-glass-panel text-slate-900",
        className
      )}
    >
      {isNavy && (
        <>
          <div className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-[#6C88FF]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 w-48 h-48 rounded-full bg-[#57EAB6]/15 blur-3xl" />
        </>
      )}

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-[#57EAB6] animate-pulse shrink-0" />
            <span className={isNavy ? "text-[#57EAB6]" : "text-[#3F5BD9]"}>{eyebrow}</span>
          </div>
          <h1
            className={cn(
              "text-xl sm:text-2xl font-bold tracking-tight leading-tight",
              isNavy ? "text-white" : "text-slate-900"
            )}
          >
            {title}
          </h1>
          {subtitle && (
            <p
              className={cn(
                "text-xs sm:text-sm max-w-2xl leading-relaxed",
                isNavy ? "text-slate-300" : "text-slate-500"
              )}
            >
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
        )}
      </div>

      {stats && stats.length > 0 && (
        <div
          className={cn(
            "relative z-10 mt-5 pt-4 grid grid-cols-2 sm:grid-cols-4 gap-3",
            isNavy ? "border-t border-white/10" : "border-t border-slate-200/80"
          )}
        >
          {stats.map((s) => (
            <div
              key={s.label}
              className={cn(
                "rounded-xl px-3.5 py-2.5 backdrop-blur-md",
                isNavy
                  ? "bg-white/[0.06] border border-white/10"
                  : "bg-slate-50/90 border border-slate-200/80"
              )}
            >
              <div
                className={cn(
                  "text-[10px] font-bold uppercase tracking-wider",
                  isNavy ? "text-slate-300" : "text-slate-500"
                )}
              >
                {s.label}
              </div>
              <div
                className={cn(
                  "text-lg sm:text-xl font-extrabold tabular-nums mt-0.5",
                  s.accent === "mint"
                    ? isNavy
                      ? "text-[#57EAB6]"
                      : "text-emerald-600"
                    : s.accent === "amber"
                      ? isNavy
                        ? "text-amber-300"
                        : "text-amber-700"
                      : s.accent === "rose"
                        ? isNavy
                          ? "text-rose-300"
                          : "text-rose-600"
                        : isNavy
                          ? "text-white"
                          : "text-slate-900"
                )}
              >
                {s.value}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
