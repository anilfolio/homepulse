import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { motion, type HTMLMotionProps } from "framer-motion";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CardProps extends HTMLMotionProps<"div"> {
  className?: string;
  noPadding?: boolean;
  interactive?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, children, noPadding = false, interactive = false, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        className={cn(
          "bg-white/95 backdrop-blur-xl rounded-2xl border border-[#E2E6F3]/95 shadow-[0_6px_28px_rgba(20,29,60,0.04)] transition-all duration-200 relative overflow-hidden",
          !noPadding && "p-5",
          interactive &&
            "cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(20,29,60,0.08)] hover:border-[#6C88FF]/50",
          className
        )}
        {...props}
      >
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
