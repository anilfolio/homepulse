"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { 
  PhoneIncoming, 
  Hourglass, 
  CalendarCheck, 
  PercentSquare, 
  TrendingUp, 
  Clock 
} from "lucide-react";
import { cn } from "@/components/ui/Card";
import { AnimatedMetricText } from "@/components/ui/AnimatedCounter";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function IntakeKpiStrip() {
  const { state } = useAgencyStore();

  const referrals = state.referrals;
  const awaitingContact = referrals.filter(
    (r) => r.stage === "Referral Received" || r.stage === "Contact Attempted"
  ).length;
  const scheduledAssessments = referrals.filter(
    (r) => r.stage === "Initial Assessment Scheduled"
  ).length + state.supervisoryVisits.filter((v) => v.visitType === "initial_30").length;
  const admitted = referrals.filter(
    (r) => r.stage === "Admitted" || r.stage === "Converted"
  ).length;
  const progressedToClinical = referrals.filter(
    (r) =>
      r.stage === "Initial Assessment Scheduled" ||
      r.stage === "Clinical Review" ||
      r.stage === "Admitted" ||
      r.stage === "Converted"
  ).length;
  const inqToAssessRate =
    referrals.length > 0 ? Math.round((progressedToClinical / referrals.length) * 100) : 0;
  const conversionPct =
    referrals.length > 0 ? Math.round((admitted / referrals.length) * 100) : 0;
  const avgDaysStage =
    referrals.length > 0
      ? (referrals.reduce((sum, r) => sum + (r.daysInStage || 1), 0) / referrals.length).toFixed(1)
      : "1.5";
  const slaWindow = state.intakeSettings.pipelineUrgency || "24";

  const kpiData = [
    { 
      label: "New Inquiries & Referrals", 
      value: String(referrals.length), 
      trend: `${referrals.filter((r) => r.urgency === "High").length} urgent discharges`, 
      href: "/intake/referrals",
      icon: PhoneIncoming, 
      color: "text-brand-teal", 
      bg: "bg-brand-teal/20", 
      trendColor: "text-brand-teal" 
    },
    { 
      label: "Awaiting First Contact", 
      value: String(awaitingContact), 
      trend: awaitingContact > 0 ? `SLA active (<${slaWindow}h)` : "Queue clear", 
      href: "/intake/referrals",
      icon: Hourglass, 
      color: "text-accent-red", 
      bg: "bg-accent-red/20", 
      trendColor: "text-accent-red" 
    },
    { 
      label: "Assessments Scheduled", 
      value: String(scheduledAssessments), 
      trend: "Synced with Clinical RN", 
      href: "/intake/pipeline",
      icon: CalendarCheck, 
      color: "text-accent-blue", 
      bg: "bg-accent-blue/20", 
      trendColor: "text-text-secondary" 
    },
    { 
      label: "Inq → Clinical Rate", 
      value: `${inqToAssessRate}%`, 
      trend: "Target: 70-80%", 
      href: "/intake/reports",
      icon: PercentSquare, 
      color: "text-accent-amber", 
      bg: "bg-accent-amber/20", 
      trendColor: "text-brand-teal" 
    },
    { 
      label: "Admission Conversion", 
      value: `${conversionPct}%`, 
      trend: `${admitted} active admissions`, 
      href: "/intake/patients",
      icon: TrendingUp, 
      color: "text-brand-teal", 
      bg: "bg-brand-teal/20", 
      trendColor: "text-brand-teal" 
    },
    { 
      label: "Avg. Stage Dwell Time", 
      value: `${avgDaysStage} Days`, 
      trend: `${state.clients.length} Active Census`, 
      href: "/intake/discharge",
      icon: Clock, 
      color: "text-accent-purple", 
      bg: "bg-accent-purple/20", 
      trendColor: "text-text-secondary" 
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {kpiData.map((kpi, idx) => {
        const Icon = kpi.icon;
        return (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -3 }}
          >
            <Link
              href={kpi.href}
              className="bg-white/95 backdrop-blur-xl rounded-2xl px-4 py-4 border border-slate-200 shadow-[0_6px_28px_rgba(20,29,60,0.05)] hover:shadow-[0_14px_34px_-6px_rgba(108,136,255,0.22)] hover:border-[#6C88FF]/55 transition-all duration-300 relative overflow-hidden group block h-full"
            >
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-semibold text-text-secondary leading-tight pr-2">{kpi.label}</span>
                <div className={cn("w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 shrink-0", kpi.bg, kpi.color)}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-auto">
                <div className="text-2xl font-bold text-slate-800 tracking-tight mb-1 tabular-nums">
                  <AnimatedMetricText value={kpi.value} />
                </div>
                <div className={cn("text-[11px] font-medium", kpi.trendColor)}>
                  {kpi.trend}
                </div>
              </div>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
