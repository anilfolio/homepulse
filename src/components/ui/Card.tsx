import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { motion, type HTMLMotionProps } from "framer-motion";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CardProps extends Omit<HTMLMotionProps<"div">, "children"> {
  children?: React.ReactNode;
  className?: string;
  noPadding?: boolean;
  interactive?: boolean;
  glow?: "none" | "primary" | "mint" | "navy";
}

const glowStyles: Record<NonNullable<CardProps["glow"]>, string> = {
  none: "",
  primary:
    "hover:border-[#6C88FF]/45 hover:shadow-[0_14px_36px_-8px_rgba(20,29,60,0.08),0_0_24px_-6px_rgba(108,136,255,0.2)]",
  mint:
    "hover:border-[#57EAB6]/60 hover:shadow-[0_14px_36px_-8px_rgba(20,29,60,0.08),0_0_24px_-6px_rgba(87,234,182,0.28)]",
  navy:
    "hover:border-[#6C88FF]/60 hover:shadow-[0_18px_42px_-10px_rgba(20,29,60,0.38),0_0_26px_-6px_rgba(108,136,255,0.28)]",
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, children, noPadding = false, interactive = false, glow = "primary", ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        className={cn(
          "group/card bg-white/95 backdrop-blur-xl rounded-2xl border border-[#E2E6F3]/95 shadow-[0_6px_28px_rgba(20,29,60,0.04)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] relative overflow-hidden hover:-translate-y-0.5",
          glowStyles[glow],
          !noPadding && "p-5",
          interactive && "cursor-pointer active:scale-[0.99]",
          className
        )}
        {...props}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#6C88FF]/40 to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity duration-300"
        />
        {children}
      </motion.div>
    );
  }
);
Card.displayName = "Card";

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 mb-4", className)}>
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-slate-900 tracking-tight truncate">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="text-sm shrink-0">{action}</div>}
    </div>
  );
}
