"use client";

import React from "react";
import { motion } from "framer-motion";
import { CalendarCheck, CalendarX, Clock, ShieldCheck } from "lucide-react";
import { TimeOffTable } from "@/components/caregivers/time-off/TimeOffTable";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export default function HrTimeOffPage() {
  const { state } = useAgencyStore();
  const pendingCount = state.caregiverTimeOff.filter((r) => r.status === "Pending").length;
  const approvedCount = state.caregiverTimeOff.filter((r) => r.status === "Approved").length;
  const onLeaveCount = state.caregivers.filter(
    (c) => c.hrStatus === "Leave of Absence" || !c.complianceValid
  ).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="w-full mx-auto space-y-6"
    >
      {/* Header Banner */}
      <div className="bg-white/80 backdrop-blur-xl p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-[0_4px_24px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Caregiver Time-Off &amp; Leave Approvals
            </h1>
            <span className="inline-flex items-center gap-1 bg-brand-teal/10 text-brand-teal text-xs font-medium px-3 py-1 rounded-full border border-brand-teal/20">
              <ShieldCheck className="w-3.5 h-3.5" />
              Synced with Scheduler Dispatch
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review PTO, sick leave, and coverage holds submitted from the Caregiver Portal. Decisions sync directly with Scheduler availability.
          </p>
        </div>
      </div>

      {/* Live KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-800">{pendingCount}</div>
            <div className="text-sm text-slate-500 font-medium">Pending HR Review</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-800">{approvedCount}</div>
            <div className="text-sm text-slate-500 font-medium">Approved Leaves</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
            <CalendarX className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-800">{onLeaveCount}</div>
            <div className="text-sm text-slate-500 font-medium">Caregivers Hold / Leave</div>
          </div>
        </div>
      </div>

      <TimeOffTable />
    </motion.div>
  );
}
