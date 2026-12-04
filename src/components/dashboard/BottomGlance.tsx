"use client";

import React from "react";
import { Card } from "@/components/ui/Card";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function BottomGlance() {
  const { state } = useAgencyStore();

  const totalScheduledHrs = state.caregivers.reduce(
    (s, c) => s + c.weeklyHoursScheduled,
    0
  );
  const totalMaxHrs = state.caregivers.reduce((s, c) => s + c.maxWeeklyHours, 0);
  const utilPct =
    totalMaxHrs > 0 ? Math.min(100, Math.round((totalScheduledHrs / totalMaxHrs) * 100)) : 0;

  const nonCompliantCgs = state.caregivers.filter((c) => !c.complianceValid).length;
  const openIncidents = state.incidents.filter((i) => i.status !== "Closed").length;
  const complianceAlerts = nonCompliantCgs + openIncidents;

  const totalVisits = state.visits.length;
  const verifiedVisits = state.visits.filter((v) => v.evvCompliance === "Verified").length;
  const evvPct = totalVisits > 0 ? Math.round((verifiedVisits / totalVisits) * 1000) / 10 : 100;

  const heldVisits = state.visits.filter(
    (v) => v.billingStatus === "Hold" || v.status === "Incomplete"
  );
  const heldAmount = state.claims
    .filter((c) => c.scrubStatus === "Blocked" || c.status === "Denied")
    .reduce((s, c) => s + c.amount, 0);

  return (
    <Card className="flex flex-col p-4 shrink-0">
      <div className="text-sm font-bold text-slate-900 mb-3">Agency At a Glance</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-3.5 items-stretch tabular-nums">
        <div className="flex items-center gap-3 bg-slate-50/70 border border-slate-200/80 rounded-2xl p-3.5 transition-all duration-200 hover:bg-white hover:border-[#6C88FF]/45 hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(108,136,255,0.12)]">
          <div className="relative w-16 h-16 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <defs>
                  <linearGradient id="hpGlanceUtilGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#6C88FF" />
                    <stop offset="100%" stopColor="#57EAB6" />
                  </linearGradient>
                </defs>
                <Pie
                  data={[{ value: utilPct }, { value: Math.max(0, 100 - utilPct) }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={22}
                  outerRadius={30}
                  startAngle={90}
                  endAngle={-270}
                  cornerRadius={4}
                  dataKey="value"
                  stroke="none"
                  animationDuration={850}
                >
                  <Cell fill="url(#hpGlanceUtilGrad)" />
                  <Cell fill="#E2E6F3" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center font-bold text-xs text-slate-800">
              <AnimatedCounter value={utilPct} suffix="%" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-slate-500 truncate">Roster Utilization</div>
            <div className="font-bold text-xl text-slate-900 leading-tight">
              <AnimatedCounter value={utilPct} suffix="%" />
            </div>
            <div className="text-[11px] font-semibold text-slate-600">Target: 85%</div>
          </div>
        </div>

        <div className="flex items-center bg-slate-50/70 border border-slate-200/80 rounded-2xl p-3.5 transition-all duration-200 hover:bg-white hover:border-amber-300/70 hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(245,158,11,0.1)]">
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-slate-500 truncate">Compliance Alerts</div>
            <div className="font-bold text-xl text-slate-900 leading-tight">
              <AnimatedCounter value={complianceAlerts} /> <span className="text-xs text-slate-500 font-medium">active</span>
            </div>
            <div className="text-[11px] font-semibold text-amber-700 mt-1">
              {nonCompliantCgs} credential · {openIncidents} incident
            </div>
          </div>
        </div>

        <div className="flex items-center bg-slate-50/70 border border-slate-200/80 rounded-2xl p-3.5 transition-all duration-200 hover:bg-white hover:border-[#57EAB6]/70 hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(87,234,182,0.14)]">
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-slate-500 truncate">EVV Verification Rate</div>
            <div className="font-bold text-xl text-slate-900 leading-tight">
              <AnimatedCounter value={evvPct} decimals={evvPct % 1 === 0 ? 0 : 1} suffix="%" />
            </div>
            <div className="text-[11px] font-semibold text-emerald-700 mt-1">
              {verifiedVisits} of {totalVisits} verified
            </div>
          </div>
        </div>

        <div className="flex items-center bg-slate-50/70 border border-slate-200/80 rounded-2xl p-3.5 transition-all duration-200 hover:bg-white hover:border-rose-300/70 hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(239,68,68,0.1)]">
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-slate-500 truncate">Held / Unbilled Visits</div>
            <div className="font-bold text-xl text-slate-900 leading-tight">
              <AnimatedCounter value={heldVisits.length} />
            </div>
            <div className="text-[11px] font-semibold text-rose-600 mt-1">
              <AnimatedCounter value={heldAmount} prefix="$" /> blocked claims
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
