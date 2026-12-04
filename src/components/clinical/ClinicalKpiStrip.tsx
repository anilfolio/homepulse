"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FileText, ShieldAlert, AlertTriangle, UserPlus, FileCheck, Pill } from "lucide-react";
import { cn } from "@/components/ui/Card";
import { AnimatedMetricText } from "@/components/ui/AnimatedCounter";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { filterClinicalSupervisorIncidents } from "@/lib/clinical/clinicalScope";

interface KpiData {
  label: string;
  value: string;
  trend: string;
  href: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  trendColor: string;
}

export function ClinicalKpiStrip() {
  const { state } = useAgencyStore();

  const plansDue = state.carePlanReviews.filter((c) => c.status !== "completed").length;
  const openIncidents = filterClinicalSupervisorIncidents(state.incidents).filter(
    (i) => i.status !== "Closed"
  );
  const restrictedOpen = openIncidents.filter((i) => i.isRestricted).length;
  const supVisits = state.supervisoryVisits.filter((v) => v.status !== "completed");
  const overdueSup = supVisits.filter((v) => v.status === "overdue").length;
  const pendingAssessments = state.referrals.filter(
    (r) =>
      r.stage !== "Admitted" &&
      r.stage !== "Converted" &&
      r.partnerStatus !== "Not a Fit" &&
      r.partnerStatus !== "Referred Elsewhere"
  ).length;
  const marDeclinedCount = state.visits.reduce(
    (acc, v) => acc + v.medications.filter((m) => m.status === "declined").length,
    0
  );
  const medFlags =
    openIncidents.filter((i) => i.type === "Medication Error").length + marDeclinedCount;

  const kpiData: KpiData[] = [
    { label: "Plans Due For Review", value: String(plansDue), trend: "Care Plan Queue", href: "/clinical/assessments", icon: FileText, color: "text-amber-600", bg: "bg-amber-100", trendColor: "text-slate-500" },
    { label: "Clinical Incidents", value: String(openIncidents.length), trend: "Awaiting Sign-off", href: "/clinical/incidents", icon: ShieldAlert, color: "text-blue-600", bg: "bg-blue-100", trendColor: "text-slate-500" },
    { label: "Restricted Incidents", value: String(restrictedOpen), trend: "HIPAA / Abuse - URGENT", href: "/clinical/incidents", icon: AlertTriangle, color: "text-rose-600", bg: "bg-rose-100", trendColor: "text-rose-600" },
    { label: "Supervisory Visits", value: String(supVisits.length), trend: `${overdueSup} Overdue`, href: "/clinical/supervisory-visits", icon: UserPlus, color: "text-amber-600", bg: "bg-amber-100", trendColor: "text-amber-600" },
    { label: "Pending Assessments", value: String(pendingAssessments), trend: "From Intake Queue", href: "/clinical/pending-assessments", icon: FileCheck, color: "text-brand-teal", bg: "bg-brand-teal/20", trendColor: "text-slate-500" },
    { label: "Medication Flags", value: String(medFlags), trend: "MAR & Med Errors", href: "/clinical/visit-notes", icon: Pill, color: "text-rose-600", bg: "bg-rose-100", trendColor: "text-rose-600" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-3 lg:gap-4">
      {kpiData.map((kpi, idx) => {
        const Icon = kpi.icon;
        const isRestricted = kpi.label === "Restricted Incidents";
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
              className={cn(
                "group bg-white/95 backdrop-blur-xl rounded-2xl px-4 py-3 border border-slate-200 shadow-[0_6px_28px_rgba(20,29,60,0.05)] hover:shadow-[0_14px_34px_-6px_rgba(108,136,255,0.22)] hover:border-[#6C88FF]/55 transition-all duration-300 relative overflow-hidden flex flex-col justify-between h-[110px]",
                isRestricted && restrictedOpen > 0 ? "border-rose-300 bg-rose-50/50 hover:border-rose-400 hover:shadow-[0_12px_30px_rgba(239,68,68,0.18)]" : "border-slate-200"
              )}
            >
              {isRestricted && restrictedOpen > 0 && (
                <div className="absolute top-0 right-0 p-1">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-medium text-slate-600 leading-tight pr-2">{kpi.label}</span>
                <div className={cn("w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3", kpi.bg, kpi.color)}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-auto">
                <div className="text-2xl font-bold text-slate-900 tracking-tight leading-none mb-1 tabular-nums">
                  <AnimatedMetricText value={kpi.value} />
                </div>
                <div className={cn("text-[10px] sm:text-[11px]", kpi.trendColor)}>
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
