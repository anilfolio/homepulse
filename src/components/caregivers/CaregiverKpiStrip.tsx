"use client";

import React from "react";
import { Users, UserPlus, Star, ShieldCheck, CalendarX2 } from "lucide-react";
import { cn } from "@/components/ui/Card";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function CaregiverKpiStrip() {
  const { state } = useAgencyStore();

  const totalRoster = state.caregivers.length;
  const compliantCount = state.caregivers.filter((c) => c.complianceValid).length;
  const compliancePct =
    totalRoster > 0 ? Math.round((compliantCount / totalRoster) * 100) : 100;
  const expiringCount = state.caregivers.filter((c) => c.certExpiresInDays <= 30).length;
  const avgRating =
    totalRoster > 0
      ? (
          state.caregivers.reduce((sum, c) => sum + c.rating, 0) / totalRoster
        ).toFixed(1)
      : "4.8";
  const onboardingCount = state.candidates.filter((c) => c.stage !== "Hired").length;
  const openShiftGaps = state.visits.filter(
    (v) => v.status === "Unfilled" || v.status === "Call-Off"
  ).length;

  const kpiData = [
    {
      label: "Active Caregivers",
      value: String(totalRoster),
      trend: `${compliantCount} dispatch-ready`,
      icon: Users,
      color: "text-brand-teal",
      bg: "bg-brand-teal/20",
      trendColor: "text-brand-teal",
    },
    {
      label: "Onboarding Pipeline",
      value: String(onboardingCount),
      trend: "HR candidate stage",
      icon: UserPlus,
      color: "text-accent-purple",
      bg: "bg-accent-purple/20",
      trendColor: "text-text-secondary",
    },
    {
      label: "Avg. Rating",
      value: avgRating,
      trend: "Verified client feedback",
      icon: Star,
      color: "text-accent-amber",
      bg: "bg-accent-amber/20",
      trendColor: "text-text-secondary",
    },
    {
      label: "Compliance Rate",
      value: `${compliancePct}%`,
      trend: `${expiringCount} expiring ≤ 30d`,
      icon: ShieldCheck,
      color: "text-accent-green",
      bg: "bg-accent-green/20",
      trendColor: "text-amber-600",
    },
    {
      label: "Open Shift Gaps",
      value: String(openShiftGaps),
      trend: "Live unfilled & call-offs",
      icon: CalendarX2,
      color: "text-accent-red",
      bg: "bg-accent-red/20",
      trendColor: "text-text-secondary",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 tabular-nums">
      {kpiData.map((kpi, idx) => {
        const Icon = kpi.icon;
        return (
          <div
            key={idx}
            className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs transition-all flex flex-col h-full group"
          >
            <div className="flex justify-between items-start mb-3">
              <span className="text-[12px] font-medium text-text-secondary leading-tight pr-2">
                {kpi.label}
              </span>
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                  kpi.bg,
                  kpi.color
                )}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-auto">
              <div className="text-xl font-bold text-slate-900 tracking-tight mb-0.5">
                {kpi.value}
              </div>
              <div className={cn("text-[11px] font-medium", kpi.trendColor)}>
                {kpi.trend}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
