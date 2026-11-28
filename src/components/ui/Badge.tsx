import React from "react";
import { cn } from "./Card";

type BadgeVariant = "success" | "warning" | "error" | "info" | "default" | "neutral" | "brand";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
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

export function Badge({ variant = "default", className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-tight",
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
