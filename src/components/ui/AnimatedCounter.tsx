"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "./Card";

interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  durationMs?: number;
  formatNumber?: boolean;
  className?: string;
}

/**
 * Smoothly animates numeric KPI values on mount and live updates using cubic ease-out.
 */
export function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  durationMs = 850,
  formatNumber = true,
  className,
}: AnimatedCounterProps) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState<number>(prefersReducedMotion ? value : 0);
  const currentRef = useRef<number>(prefersReducedMotion ? value : 0);

  useEffect(() => {
    const target = Number.isFinite(value) ? value : 0;
    if (prefersReducedMotion) {
      const raf = requestAnimationFrame(() => {
        currentRef.current = target;
        setDisplay(target);
      });
      return () => cancelAnimationFrame(raf);
    }

    const from = currentRef.current;
    const delta = target - from;
    if (Math.abs(delta) < 0.0001) {
      const raf = requestAnimationFrame(() => {
        currentRef.current = target;
        setDisplay(target);
      });
      return () => cancelAnimationFrame(raf);
    }

    let rafId = 0;
    let startTime: number | null = null;

    const tick = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + delta * eased;
      currentRef.current = next;
      setDisplay(next);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, prefersReducedMotion]);

  const rounded =
    decimals > 0
      ? Number(display.toFixed(decimals))
      : Math.round(display);

  const formatted = formatNumber
    ? rounded.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : rounded.toFixed(decimals);

  return (
    <span className={cn("tabular-nums", className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

interface ParsedMetric {
  animatable: boolean;
  prefix: string;
  target: number;
  decimals: number;
  suffix: string;
  hasCommas: boolean;
}

function parseMetricString(raw: string | number): ParsedMetric {
  if (typeof raw === "number") {
    const str = String(raw);
    const dotIdx = str.indexOf(".");
    return {
      animatable: Number.isFinite(raw),
      prefix: "",
      target: raw,
      decimals: dotIdx >= 0 ? str.length - dotIdx - 1 : 0,
      suffix: "",
      hasCommas: true,
    };
  }

  const trimmed = raw.trim();
  const match = /^([^0-9\-]*)(-?[\d,]+(?:\.\d+)?)(.*)$/.exec(trimmed);
  if (!match) {
    return {
      animatable: false,
      prefix: "",
      target: 0,
      decimals: 0,
      suffix: trimmed,
      hasCommas: false,
    };
  }

  const [, prefix, numPart, suffix] = match;
  // Avoid animating compound strings like "12/24" or timestamps "08:30 AM"
  if (suffix.startsWith("/") || suffix.startsWith(":")) {
    return {
      animatable: false,
      prefix: "",
      target: 0,
      decimals: 0,
      suffix: trimmed,
      hasCommas: false,
    };
  }

  const normalized = numPart.replace(/,/g, "");
  const numeric = Number(normalized);
  if (!Number.isFinite(numeric)) {
    return {
      animatable: false,
      prefix: "",
      target: 0,
      decimals: 0,
      suffix: trimmed,
      hasCommas: false,
    };
  }

  const dotIdx = normalized.indexOf(".");
  return {
    animatable: true,
    prefix,
    target: numeric,
    decimals: dotIdx >= 0 ? normalized.length - dotIdx - 1 : 0,
    suffix,
    hasCommas: numPart.includes(",") || Math.abs(numeric) >= 1000,
  };
}

/**
 * Parses and animates pre-formatted metric strings such as "$48,250", "96.4%", or "4.2 days".
 */
export function AnimatedMetricText({
  value,
  durationMs = 850,
  className,
}: {
  value: string | number;
  durationMs?: number;
  className?: string;
}) {
  const parsed = parseMetricString(value);
  if (!parsed.animatable) {
    return <span className={cn("tabular-nums", className)}>{String(value)}</span>;
  }

  return (
    <AnimatedCounter
      value={parsed.target}
      prefix={parsed.prefix}
      suffix={parsed.suffix}
      decimals={parsed.decimals}
      formatNumber={parsed.hasCommas}
      durationMs={durationMs}
      className={className}
    />
  );
}
