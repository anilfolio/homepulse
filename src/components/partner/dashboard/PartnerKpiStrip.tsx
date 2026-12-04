"use client";

import React from "react";
import { motion } from "framer-motion";
import { Send, CheckCircle2, Clock, Inbox } from "lucide-react";
import { AnimatedMetricText } from "@/components/ui/AnimatedCounter";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function PartnerKpiStrip() {
  const { state } = useAgencyStore();
  const referrals = state.referrals;
  const totalCount = referrals.length;
  const acceptedCount = referrals.filter((r) => r.partnerStatus === "Accepted as Client").length;
  const conversionRate = totalCount > 0 ? Math.round((acceptedCount / totalCount) * 100) : 0;
  const urgentCount = referrals.filter((r) => r.urgency === "High").length;
  const avgResponseHours = urgentCount > 0 ? "0.8h" : "1.4h";
  const openInReview = referrals.filter(
    (r) => r.partnerStatus === "Received" || r.partnerStatus === "Under Review" || r.partnerStatus === "Additional Info Requested"
  ).length;

  const kpis = [
    {
      label: "Referrals Submitted",
      value: totalCount.toString(),
      subtext: "Live in pipeline",
      subtextColor: "text-slate-500",
      icon: Send,
      color: "text-blue-600",
      bg: "bg-blue-100",
    },
    {
      label: "Conversion Rate",
      value: `${conversionRate}%`,
      subtext: "Referred → Active Client",
      subtextColor: "text-brand-teal",
      icon: CheckCircle2,
      color: "text-brand-teal",
      bg: "bg-brand-teal/20",
    },
    {
      label: "Avg. Response Time",
      value: avgResponseHours,
      subtext: "From agency intake",
      subtextColor: "text-slate-500",
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-100",
    },
    {
      label: "Open / In-Review",
      value: openInReview.toString(),
      subtext: "Awaiting update",
      subtextColor: "text-indigo-600",
      icon: Inbox,
      color: "text-indigo-600",
      bg: "bg-indigo-100",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-3 lg:mb-4">
      {kpis.map((kpi, idx) => {
        const Icon = kpi.icon;
        return (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -3 }}
            className="bg-white/95 backdrop-blur-xl rounded-2xl px-4 py-3.5 border border-slate-200 shadow-[0_6px_28px_rgba(20,29,60,0.05)] hover:shadow-[0_14px_34px_-6px_rgba(108,136,255,0.22)] hover:border-[#6C88FF]/55 transition-all duration-300 relative overflow-hidden group flex flex-col justify-between"
          >
            <div className="flex justify-between items-start mb-3">
              <div className="text-[13px] font-medium text-slate-500 tracking-wide">{kpi.label}</div>
              <div className={`p-2.5 rounded-full transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${kpi.bg}`}>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
            </div>
            <div>
              <div className="text-3xl font-bold text-slate-900 tracking-tight mb-1 tabular-nums">
                <AnimatedMetricText value={kpi.value} />
              </div>
              <div className={`text-[11px] font-medium ${kpi.subtextColor}`}>{kpi.subtext}</div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
