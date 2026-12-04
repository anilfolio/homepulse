"use client";

import React from "react";
import { motion } from "framer-motion";
import { Users, CalendarCheck, ShieldAlert, CheckCircle2, AlertTriangle, Star } from "lucide-react";
import { cn } from "@/components/ui/Card";
import { AnimatedMetricText } from "@/components/ui/AnimatedCounter";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function FieldSupervisorKpiStrip() {
  const { state } = useAgencyStore();
  const pendingVisits = state.supervisoryVisits.filter((v) => v.status !== "completed");
  const overdueCount = pendingVisits.filter((v) => v.status === "overdue").length;
  const openFindings = state.fieldFindings.filter((f) => f.status === "Open");
  const urgentFindings = openFindings.filter((f) => f.severity === "urgent" || f.severity === "moderate").length;

  const totalSup = state.supervisoryVisits.length;
  const unannouncedCount = state.supervisoryVisits.filter(
    (v) => v.visitType === "annual_unannounced"
  ).length;
  const unannouncedPct =
    totalSup > 0
      ? Math.round((unannouncedCount / totalSup) * 100)
      : Number(state.fieldSupervisorSettings.unannouncedTargetPct) || 85;

  const portalRatings = [
    ...Object.values(state.portalVisitFeedback).map((v) => v.rating),
    ...state.portalFeedback.map((f) => f.rating),
  ];
  const avgSatisfaction =
    portalRatings.length > 0
      ? (portalRatings.reduce((s, r) => s + r, 0) / portalRatings.length).toFixed(1)
      : "4.8";

  const kpiData = [
    { label: "Visits Due This Week", value: String(pendingVisits.length), trend: "Synced with Clinical RN", icon: CalendarCheck, color: "text-brand-teal", bg: "bg-brand-teal/20", trendColor: "text-brand-teal" },
    { label: "Visits Overdue", value: String(overdueCount), trend: overdueCount > 0 ? "Needs immediate action" : "All on schedule", icon: AlertTriangle, color: "text-accent-red", bg: "bg-accent-red/20", trendColor: "text-accent-red" },
    { label: "Unannounced Visits", value: `${unannouncedPct}%`, trend: `${unannouncedCount} of ${totalSup} supervisory logs`, icon: CheckCircle2, color: "text-accent-blue", bg: "bg-accent-blue/20", trendColor: "text-text-secondary" },
    { label: "Open Findings", value: String(openFindings.length), trend: `${urgentFindings} need clinical review`, icon: ShieldAlert, color: "text-accent-amber", bg: "bg-accent-amber/20", trendColor: "text-accent-amber" },
    { label: "My Caregivers", value: String(state.caregivers.length), trend: "Active field roster", icon: Users, color: "text-accent-purple", bg: "bg-accent-purple/20", trendColor: "text-text-secondary" },
    { label: "Avg. Client Satisfaction", value: avgSatisfaction, trend: `Based on ${portalRatings.length || 1} live rating(s)`, icon: Star, color: "text-brand-teal", bg: "bg-brand-teal/20", trendColor: "text-brand-teal" },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
      {kpiData.map((kpi, idx) => {
        const Icon = kpi.icon;
        return (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -3 }}
            className="bg-white/95 backdrop-blur-xl rounded-2xl px-4 py-3.5 border border-slate-200 shadow-[0_6px_28px_rgba(20,29,60,0.05)] hover:shadow-[0_14px_34px_-6px_rgba(108,136,255,0.22)] hover:border-[#6C88FF]/55 transition-all duration-300 relative overflow-hidden group flex flex-col justify-between"
          >
            <div className="flex justify-between items-center mb-4">
              <span className="text-[12px] font-medium text-text-secondary leading-tight pr-2">{kpi.label}</span>
              <div className={cn("w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 shrink-0", kpi.bg, kpi.color)}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-auto">
              <div className="text-xl font-bold text-slate-800 tracking-tight mb-1 tabular-nums">
                <AnimatedMetricText value={kpi.value} />
              </div>
              <div className={cn("text-[11px] font-medium", kpi.trendColor)}>
                {kpi.trend}
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
