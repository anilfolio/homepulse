import React from "react";
import { cn } from "./Card";

type BadgeVariant = "success" | "warning" | "error" | "info" | "default" | "neutral" | "brand";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  pulse?: boolean;
  glow?: boolean;
  children: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, string> = {
  success: "bg-emerald-50 text-emerald-700 border border-emerald-200/90",
  warning: "bg-amber-50 text-amber-800 border border-amber-200/90",
  error: "bg-rose-50 text-rose-700 border border-rose-200/90",
  info: "bg-indigo-50 text-indigo-700 border border-indigo-200/90",
  default: "bg-slate-100 text-slate-700 border border-slate-200/80",
  neutral: "bg-slate-100 text-slate-600 border border-slate-200/80",
  brand: "bg-[#EEF2FF] text-[#3F5BD9] border border-[#C7D2FE]/90",
};

const dotColors: Record<BadgeVariant, string> = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  error: "bg-rose-500",
  info: "bg-[#6C88FF]",
  default: "bg-slate-500",
  neutral: "bg-slate-400",
  brand: "bg-[#6C88FF]",
};

const glowColors: Record<BadgeVariant, string> = {
  success: "shadow-[0_0_14px_rgba(87,234,182,0.35)]",
  warning: "shadow-[0_0_14px_rgba(245,158,11,0.28)]",
  error: "shadow-[0_0_14px_rgba(239,68,68,0.28)]",
  info: "shadow-[0_0_14px_rgba(108,136,255,0.28)]",
  default: "",
  neutral: "",
  brand: "shadow-[0_0_14px_rgba(108,136,255,0.3)]",
};

export function Badge({
  variant = "default",
  pulse = false,
  glow = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-tight transition-all duration-200 hover:scale-[1.03]",
        variantStyles[variant],
        glow && glowColors[variant],
        className
      )}
      {...props}
    >
      {pulse && (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          <span
            className={cn(
              "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
              dotColors[variant]
            )}
          />
          <span className={cn("relative inline-flex rounded-full h-1.5 w-1.5", dotColors[variant])} />
        </span>
      )}
      {children}
    </span>
  );
}
