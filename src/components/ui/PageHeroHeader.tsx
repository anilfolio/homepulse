"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "./Card";
import { AnimatedMetricText } from "./AnimatedCounter";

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
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "rounded-2xl p-5 sm:p-6 relative overflow-hidden transition-all duration-300",
        isNavy ? "hp-navy-command text-white" : "hp-glass-panel text-slate-900",
        className
      )}
    >
      {isNavy && (
        <>
          <div className="pointer-events-none absolute -top-16 -right-12 w-64 h-64 rounded-full bg-[#6C88FF]/25 blur-3xl hp-orb-float" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 w-56 h-56 rounded-full bg-[#57EAB6]/18 blur-3xl hp-orb-float" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#57EAB6]/45 to-transparent"
          />
        </>
      )}

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#57EAB6] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#57EAB6] shadow-[0_0_10px_#57EAB6]" />
            </span>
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
          {stats.map((s, idx) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.08 + idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -2 }}
              className={cn(
                "rounded-xl px-3.5 py-2.5 backdrop-blur-md transition-all duration-200 group",
                isNavy
                  ? "bg-white/[0.06] border border-white/10 hover:bg-white/[0.11] hover:border-[#57EAB6]/40 hover:shadow-[0_0_20px_rgba(87,234,182,0.12)]"
                  : "bg-slate-50/90 border border-slate-200/80 hover:bg-white hover:border-[#6C88FF]/40 hover:shadow-[0_8px_20px_rgba(108,136,255,0.1)]"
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
                <AnimatedMetricText value={s.value} />
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
