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
  variant?: "light" | "glass" | "navy";
  className?: string;
}

const STAT_ACCENT_BAR: Record<"mint" | "blue" | "amber" | "rose" | "default", string> = {
  mint: "bg-gradient-to-r from-emerald-500 to-[#57EAB6]",
  blue: "bg-gradient-to-r from-[#6C88FF] to-[#5371F3]",
  amber: "bg-gradient-to-r from-amber-500 to-amber-400",
  rose: "bg-gradient-to-r from-rose-500 to-rose-400",
  default: "bg-gradient-to-r from-slate-400 to-slate-300",
};

export function PageHeroHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  stats,
  variant = "light",
  className,
}: PageHeroHeaderProps) {
  const isNavy = variant === "navy";
  const isCompact = !eyebrow && !subtitle && (!stats || stats.length === 0);

  if (isCompact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4",
          className
        )}
      >
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#141D3C] leading-tight min-w-0">
          {title}
        </h1>
        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "rounded-2xl p-5 sm:p-6 relative overflow-hidden transition-all duration-300",
        isNavy ? "hp-navy-command text-white" : "hp-light-hero text-slate-900",
        className
      )}
    >
      {isNavy ? (
        <>
          <div className="pointer-events-none absolute -top-16 -right-12 w-64 h-64 rounded-full bg-[#6C88FF]/25 blur-3xl hp-orb-float" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 w-56 h-56 rounded-full bg-[#57EAB6]/18 blur-3xl hp-orb-float" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#57EAB6]/45 to-transparent"
          />
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#6C88FF] via-[#57EAB6] to-[#6C88FF] opacity-85"
          />
          <div className="pointer-events-none absolute -top-20 -right-12 w-72 h-72 rounded-full bg-[#6C88FF]/12 blur-3xl hp-orb-float" />
          <div className="pointer-events-none absolute -bottom-24 left-1/4 w-64 h-64 rounded-full bg-[#57EAB6]/15 blur-3xl hp-orb-float" />
        </>
      )}

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className={cn("min-w-0", !isCompact && "space-y-1.5")}>
          {eyebrow && (
            <div
              className={cn(
                "inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full",
                isNavy
                  ? "text-[#57EAB6] bg-white/[0.06] border border-white/10"
                  : "text-[#3F5BD9] bg-[#EEF2FF]/90 border border-[#C7D2FE]/80 shadow-2xs"
              )}
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span
                  className={cn(
                    "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                    isNavy ? "bg-[#57EAB6]" : "bg-emerald-400"
                  )}
                />
                <span
                  className={cn(
                    "relative inline-flex rounded-full h-2 w-2",
                    isNavy
                      ? "bg-[#57EAB6] shadow-[0_0_10px_#57EAB6]"
                      : "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]"
                  )}
                />
              </span>
              <span>{eyebrow}</span>
            </div>
          )}
          <h1
            className={cn(
              "text-xl sm:text-2xl font-extrabold tracking-tight leading-tight",
              isNavy ? "text-white" : "text-[#141D3C]"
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
            isNavy ? "border-t border-white/10" : "border-t border-slate-200/75"
          )}
        >
          {stats.map((s, idx) => {
            const barClass = STAT_ACCENT_BAR[s.accent ?? "default"];
            return (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.08 + idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -2 }}
                className={cn(
                  "rounded-xl px-3.5 py-2.5 backdrop-blur-md transition-all duration-200 group relative overflow-hidden",
                  isNavy
                    ? "bg-white/[0.06] border border-white/10 hover:bg-white/[0.11] hover:border-[#57EAB6]/40 hover:shadow-[0_0_20px_rgba(87,234,182,0.12)]"
                    : "bg-white/90 border border-slate-200/85 shadow-[0_3px_14px_rgba(20,29,60,0.04)] hover:bg-white hover:border-[#6C88FF]/45 hover:shadow-[0_10px_24px_rgba(108,136,255,0.14)]"
                )}
              >
                {!isNavy && (
                  <span
                    aria-hidden="true"
                    className={cn("absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full", barClass)}
                  />
                )}
                <div
                  className={cn(
                    "text-[10px] font-bold uppercase tracking-wider",
                    !isNavy && "pl-1.5",
                    isNavy ? "text-slate-300" : "text-slate-500"
                  )}
                >
                  {s.label}
                </div>
                <div
                  className={cn(
                    "text-lg sm:text-xl font-extrabold tabular-nums mt-0.5",
                    !isNavy && "pl-1.5",
                    s.accent === "mint"
                      ? isNavy
                        ? "text-[#57EAB6]"
                        : "text-emerald-600"
                      : s.accent === "amber"
                        ? isNavy
                          ? "text-amber-300"
                          : "text-amber-600"
                        : s.accent === "rose"
                          ? isNavy
                            ? "text-rose-300"
                            : "text-rose-600"
                          : s.accent === "blue"
                            ? isNavy
                              ? "text-white"
                              : "text-[#3F5BD9]"
                            : isNavy
                              ? "text-white"
                              : "text-[#141D3C]"
                  )}
                >
                  <AnimatedMetricText value={s.value} />
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
