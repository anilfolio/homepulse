"use client";

import React from "react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function CaregiverOvertime() {
  const { state } = useAgencyStore();

  const overtimeList = state.caregivers
    .filter((cg) => cg.weeklyHoursScheduled > cg.maxWeeklyHours)
    .map((cg) => ({
      ...cg,
      otHours: Math.round((cg.weeklyHoursScheduled - cg.maxWeeklyHours) * 10) / 10,
    }));

  const approachingCount = state.caregivers.filter(
    (cg) =>
      cg.weeklyHoursScheduled <= cg.maxWeeklyHours &&
      cg.weeklyHoursScheduled >= cg.maxWeeklyHours * 0.9
  ).length;

  const totalOtHours = overtimeList.reduce((acc, c) => acc + c.otHours, 0);
  const estOtCost = overtimeList.reduce(
    (acc, c) => acc + c.otHours * c.hourlyRate * 1.5,
    0
  );
  const underLimitPct =
    state.caregivers.length > 0
      ? Math.round(
          ((state.caregivers.length - overtimeList.length) / state.caregivers.length) *
            100
        )
      : 100;

  return (
    <Card className="flex flex-col h-full">
      <CardHeader
        title="Caregiver Overtime"
        action={
          <Link href="/scheduler/caregivers/availability">
            <span className="text-[#3F5BD9] text-xs font-semibold hover:underline cursor-pointer">
              Matrix →
            </span>
          </Link>
        }
      />

      <div className="flex-1 space-y-2.5">
        {overtimeList.length > 0 ? (
          overtimeList.slice(0, 3).map((cg) => (
            <div
              key={cg.id}
              className="bg-rose-50/70 border border-rose-200 rounded-xl p-3 flex gap-3 items-center"
            >
              <Avatar src={cg.avatarUrl || ""} fallback={cg.name.charAt(0)} size="sm" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-slate-900 truncate">{cg.name}</div>
                <div className="text-xs text-rose-600 flex items-center gap-1 tabular-nums">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {cg.weeklyHoursScheduled} hrs ({cg.otHours} hrs OT)
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-emerald-50 border border-emerald-200/80 text-emerald-700 rounded-xl p-3.5 flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Zero overtime breaches active across roster
          </div>
        )}

        <div className="bg-[#EEF2FF] text-[#3F5BD9] rounded-xl p-3 flex items-center gap-2 text-xs font-semibold tabular-nums">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {underLimitPct}% of staff under {state.caregivers[0]?.maxWeeklyHours ?? 40}h threshold
        </div>
      </div>

      <div className="space-y-2 mt-5 pt-4 border-t border-slate-100 text-xs tabular-nums">
        <div className="flex justify-between">
          <span className="text-slate-500">Total OT Hours</span>
          <AnimatedCounter value={totalOtHours} decimals={1} suffix=" hrs" className="font-bold text-slate-900" />
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Est. OT Cost (1.5x)</span>
          <AnimatedCounter value={estOtCost} decimals={2} prefix="$" className="font-bold text-rose-600" />
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Approaching OT (90%+)</span>
          <AnimatedCounter value={approachingCount} suffix=" staff" className="font-bold text-amber-600" />
        </div>
      </div>
    </Card>
  );
}
