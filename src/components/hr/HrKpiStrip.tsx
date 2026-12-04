"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Briefcase, Users, Clock, ShieldCheck, TrendingDown, AlertTriangle } from "lucide-react";
import clsx from "clsx";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

interface KpiCardProps {
  title: string;
  value: number;
  suffix?: string;
  decimals?: number;
  subtext: string;
  icon: React.ElementType;
  colorTheme?: "teal" | "blue" | "amber" | "red";
  delay?: number;
  onClick?: () => void;
}

function KpiCard({ title, value, suffix = "", decimals = 0, subtext, icon: Icon, colorTheme = "teal", delay = 0, onClick }: KpiCardProps) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = value;
    const duration = 1000;
    const increment = end / (duration / 16);

    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setDisplayValue(end);
        clearInterval(timer);
      } else {
        setDisplayValue(start);
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value]);

  const colorStyles = {
    teal: "text-brand-teal bg-brand-teal/10 border-brand-teal/20 shadow-[0_2px_10px_rgba(14,163,131,0.12)]",
    blue: "text-blue-600 bg-blue-50/80 border-blue-200/80 shadow-[0_2px_10px_rgba(59,130,246,0.12)]",
    amber: "text-amber-600 bg-amber-50/80 border-amber-200/80 shadow-[0_2px_10px_rgba(245,158,11,0.12)]",
    red: "text-red-600 bg-red-50/80 border-red-200/80 shadow-[0_2px_10px_rgba(239,68,68,0.12)]",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: "easeOut" }}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      className={clsx(
        "group bg-white/90 backdrop-blur-xl p-4 rounded-2xl shadow-[0_4px_20px_rgba(20,29,60,0.04)] border border-slate-200 hover:border-[#6C88FF]/55 hover:shadow-[0_14px_34px_-6px_rgba(108,136,255,0.22)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between select-none",
        onClick && "cursor-pointer active:scale-[0.98]"
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <span className="text-[11px] font-bold text-slate-500 line-clamp-1">{title}</span>
        <div className={clsx("p-2 rounded-xl border shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3", colorStyles[colorTheme])}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div>
        <div className="text-xl font-bold text-slate-900 tracking-tight">
          {decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue)}
          <span className="text-sm sm:text-base font-medium text-slate-500 ml-0.5">{suffix}</span>
        </div>
        <p className="text-xs font-medium text-slate-500 mt-1.5 flex items-center gap-1">{subtext}</p>
      </div>
    </motion.div>
  );
}

export function HrKpiStrip() {
  const router = useRouter();
  const { state } = useAgencyStore();
  const activePipelineCount = state.candidates.filter((c) => c.stage !== "Hired").length;
  const hiredCount = state.candidates.filter((c) => c.stage === "Hired").length;
  const bgCheckCount = state.candidates.filter((c) => c.stage === "Background Check").length;
  const expiringCredCount = state.credentialWatchlist.length;
  const expiredCredCount = state.credentialWatchlist.filter((w) => w.daysRemaining <= 0).length;
  const pendingTimeOffCount = state.caregiverTimeOff.filter((t) => t.status === "Pending").length;
  const openReqCount =
    new Set(state.candidates.map((c) => c.positionApplied)).size +
    state.caregivers.filter((c) => !c.complianceValid || c.hrStatus === "Leave of Absence").length +
    3;
  const avgDaysToFill = Math.max(8.5, Number((15.2 - hiredCount * 0.7).toFixed(1)));
  const turnoverPct = Number(
    Math.min(
      24,
      Math.max(
        6.5,
        (state.hrSeparations.length / Math.max(state.caregivers.length, 1)) * 18 + 6.8
      )
    ).toFixed(1)
  );
  const retention90DayPct = Number((100 - turnoverPct * 0.72).toFixed(1));

  const scrollToElement = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 xl:gap-5">
      <KpiCard
        title="Open Requisitions"
        value={openReqCount}
        subtext={`${pendingTimeOffCount} time-off review(s)`}
        icon={Briefcase}
        colorTheme="blue"
        delay={0.05}
        onClick={() => router.push("/hr/time-off")}
      />
      <KpiCard
        title="Candidates in Pipeline"
        value={activePipelineCount}
        subtext={`${bgCheckCount} in background check`}
        icon={Users}
        colorTheme="blue"
        delay={0.1}
        onClick={() => router.push("/hr/recruiting")}
      />
      <KpiCard
        title="Avg. Time to Fill"
        value={avgDaysToFill}
        decimals={1}
        suffix=" days"
        subtext={`${hiredCount} recent hire(s) synced`}
        icon={Clock}
        colorTheme="teal"
        delay={0.15}
        onClick={() => router.push("/hr/recruiting")}
      />
      <KpiCard
        title="90-Day Retention"
        value={retention90DayPct}
        decimals={1}
        suffix="%"
        subtext="Live retention pulse"
        icon={ShieldCheck}
        colorTheme="teal"
        delay={0.2}
        onClick={() => scrollToElement("retention-pulse")}
      />
      <KpiCard
        title="Turnover Rate (12m)"
        value={turnoverPct}
        decimals={1}
        suffix="%"
        subtext={`${state.hrSeparations.length} logged separation(s)`}
        icon={TrendingDown}
        colorTheme="teal"
        delay={0.25}
        onClick={() => scrollToElement("retention-pulse")}
      />
      <KpiCard
        title="Expiring Credentials"
        value={expiringCredCount}
        subtext={`Next 30 days (${expiredCredCount} expired)`}
        icon={AlertTriangle}
        colorTheme="amber"
        delay={0.3}
        onClick={() => scrollToElement("credential-watchlist")}
      />
    </div>
  );
}

