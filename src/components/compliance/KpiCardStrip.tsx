"use client";

import React from "react";
import { motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, XCircle, Clock, Bell, Calendar } from "lucide-react";
import { toast } from "sonner";
import { AnimatedMetricText } from "@/components/ui/AnimatedCounter";
import { KpiSummaryData } from "@/types/compliance";

interface KpiCardStripProps {
  data: KpiSummaryData;
}

export function KpiCardStrip({ data }: KpiCardStripProps) {
  const cards = [
    {
      title: "Fully Compliant Staff",
      value: data.fullyCompliantCount,
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-400/60",
    },
    {
      title: "Expiring Within 30 Days",
      value: data.expiringCount,
      icon: AlertTriangle,
      color: "text-amber-600",
      bg: "bg-amber-400/60",
    },
    {
      title: "Expired / Overdue",
      value: data.expiredCount,
      icon: XCircle,
      color: "text-red-600",
      bg: "bg-red-400/60",
    },
    {
      title: "Pending Verification",
      value: data.pendingCount,
      icon: Clock,
      color: "text-blue-600",
      bg: "bg-blue-400/60",
    },
    {
      title: "Automated Reminders",
      value: data.remindersSent,
      icon: Bell,
      color: "text-purple-600",
      bg: "bg-purple-400/60",
    },
    {
      title: "Avg Days to Renewal",
      value: data.avgDaysToRenewal.toFixed(1),
      icon: Calendar,
      color: "text-brand-teal",
      bg: "bg-brand-teal/60",
    },
  ];

  return (
    <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card, idx) => (
        <motion.div
          key={card.title}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -3 }}
          onClick={() => toast.info(`Viewing details for: ${card.title}`)}
          className="group bg-white/95 backdrop-blur-xl rounded-2xl p-4 border border-slate-200 shadow-[0_6px_28px_rgba(20,29,60,0.05)] hover:shadow-[0_14px_34px_-6px_rgba(108,136,255,0.22)] hover:border-[#6C88FF]/55 transition-all duration-300 relative overflow-hidden cursor-pointer active:scale-95 flex flex-col justify-between"
        >
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-xs font-medium text-slate-500">{card.title}</h3>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${card.bg}`}>
              <card.icon className={`w-4 h-4 ${card.color}`} />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-auto tabular-nums">
            <AnimatedMetricText value={card.value} />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
