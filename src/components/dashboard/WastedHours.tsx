"use client";

import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function WastedHours() {
  const { state, getCaregiverById } = useAgencyStore();

  const varianceVisits = state.visits.filter(
    (v) => Math.abs(v.timeVarianceMinutes) > 0 || v.status === "Call-Off"
  );

  const totalWastedMins = state.visits.reduce(
    (sum, v) => sum + Math.abs(v.timeVarianceMinutes || 0),
    0
  );
  const totalWastedHrs = Math.round((totalWastedMins / 60) * 10) / 10;
  const estCostImpact = Math.round(totalWastedHrs * 24);

  const lateClockInsHrs = Math.round(
    (state.visits
      .filter((v) => v.timeVarianceMinutes > 0)
      .reduce((s, v) => s + v.timeVarianceMinutes, 0) /
      60) *
      10
  ) / 10;
  const earlyOutsHrs = Math.round(
    (state.visits
      .filter((v) => v.timeVarianceMinutes < 0)
      .reduce((s, v) => s + Math.abs(v.timeVarianceMinutes), 0) /
      60) *
      10
  ) / 10;
  const callOffCount = state.visits.filter((v) => v.status === "Call-Off").length;

  return (
    <Card className="flex flex-col h-full">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Variance &amp; Leakage</h3>
          <p className="text-xs text-slate-500 mt-0.5">Schedule vs actual EVV punches</p>
        </div>
        <div className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-100 text-[11px] font-semibold text-amber-700 shrink-0">
          Cost Leakage
        </div>
      </div>

      <div className="mb-5 tabular-nums">
        <div className="flex items-baseline gap-1.5 mb-1">
          <div className="text-3xl font-bold text-amber-600 tracking-tight">
            <AnimatedCounter value={totalWastedHrs} decimals={1} />
          </div>
          <div className="text-lg text-amber-600 font-semibold">hrs</div>
        </div>
        <div className="text-xs text-slate-500">
          Est. payroll variance <span className="font-bold text-slate-900"><AnimatedCounter value={estCostImpact} prefix="$" /></span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 mb-5 tabular-nums">
        <div className="bg-slate-50/90 rounded-xl p-2.5 border border-slate-200/80 transition-all duration-200 hover:bg-white hover:border-[#6C88FF]/40 hover:-translate-y-0.5">
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
            Late Punches
          </div>
          <div className="text-sm font-bold text-slate-900">
            <AnimatedCounter value={lateClockInsHrs} decimals={1} suffix=" hrs" />
          </div>
        </div>
        <div className="bg-slate-50/90 rounded-xl p-2.5 border border-slate-200/80 transition-all duration-200 hover:bg-white hover:border-[#6C88FF]/40 hover:-translate-y-0.5">
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
            Early Outs
          </div>
          <div className="text-sm font-bold text-slate-900">
            <AnimatedCounter value={earlyOutsHrs} decimals={1} suffix=" hrs" />
          </div>
        </div>
        <div className="bg-slate-50/90 rounded-xl p-2.5 border border-slate-200/80 transition-all duration-200 hover:bg-white hover:border-rose-300 hover:-translate-y-0.5">
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
            Call-Offs
          </div>
          <div className="text-sm font-bold text-rose-600">
            <AnimatedCounter value={callOffCount} suffix=" shifts" />
          </div>
        </div>
      </div>

      <div className="mt-auto space-y-2">
        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          Recent Variance Flags
        </div>
        {varianceVisits.slice(0, 2).map((v) => {
          const cg = getCaregiverById(v.caregiverId);
          return (
            <div
              key={v.id}
              className="flex justify-between items-center bg-white border border-slate-200 rounded-xl p-2.5 transition-all duration-200 hover:border-[#6C88FF]/45 hover:translate-x-1 hover:shadow-xs"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-800 truncate">
                  {cg?.name ?? v.calledOffByName ?? "Unassigned Shift"}
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums truncate">
                  {v.shiftNumber} · {v.scheduledStart} – {v.scheduledEnd}
                </div>
              </div>
              <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-[11px] font-semibold tabular-nums shrink-0">
                {v.timeVarianceMinutes !== 0 ? `${v.timeVarianceMinutes}m` : "Call-Off"}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100">
        <Link href="/evv-monitoring">
          <span className="text-[#3F5BD9] text-xs font-semibold cursor-pointer hover:underline">
            Review time-variance queue →
          </span>
        </Link>
      </div>
    </Card>
  );
}
