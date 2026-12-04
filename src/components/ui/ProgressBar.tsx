"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "./Card";

interface ProgressBarProps {
  progress: number; // 0 to 100
  color?: string; // e.g., "bg-brand-teal"
  className?: string;
  height?: string;
  shimmer?: boolean;
  glow?: boolean;
}

export function ProgressBar({
  progress,
  color = "bg-gradient-to-r from-[#6C88FF] to-[#57EAB6]",
  className,
  height = "h-2",
  shimmer = true,
  glow = true,
}: ProgressBarProps) {
  const clamped = Math.min(Math.max(progress, 0), 100);

  return (
    <div
      className={cn(
        "w-full bg-slate-100/90 rounded-full overflow-hidden shadow-[inset_0_1px_2px_rgba(20,29,60,0.06)]",
        height,
        className
      )}
    >
      <motion.div
        className={cn(
          "h-full rounded-full relative",
          color,
          shimmer && "hp-shimmer-sweep",
          glow && "shadow-[0_0_10px_rgba(108,136,255,0.35)]"
        )}
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}
