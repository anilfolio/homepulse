"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { Calendar, AlertTriangle } from "lucide-react";
import clsx from "clsx";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { AgencyShiftVisit } from "@/types/agency";

interface DayCoverage {
  day: string;
  date: string;
  totalShifts: number;
  coveredShifts: number;
  percentage: number;
  isToday?: boolean;
}

export function WeekAtAGlance() {
  const { state } = useAgencyStore();

  const weekCoverage = useMemo<DayCoverage[]>(() => {
    const todayVisits = state.visits.filter((v) => v.visitDateLabel === "Today");
    const tomorrowVisits = state.visits.filter((v) => v.visitDateLabel === "Tomorrow");
    const otherVisits = state.visits.filter(
      (v) => v.visitDateLabel !== "Today" && v.visitDateLabel !== "Tomorrow"
    );

    const calcMetrics = (subset: AgencyShiftVisit[], fallbackTotal: number, fallbackCovered: number) => {
      const total = subset.length > 0 ? subset.length : fallbackTotal;
      const covered =
        subset.length > 0
          ? subset.filter((v) => v.status !== "Unfilled" && v.status !== "Call-Off").length
          : fallbackCovered;
      return {
        total,
        covered,
        pct: Math.round((covered / Math.max(1, total)) * 100),
      };
    };

    const todayStats = calcMetrics(todayVisits.length > 0 ? todayVisits : state.visits, state.visits.length, 1);
    const tomorrowStats = calcMetrics(tomorrowVisits, Math.max(1, todayStats.total), todayStats.covered);
    const priorStats = calcMetrics(otherVisits, Math.max(2, todayStats.total), Math.max(2, todayStats.covered));

    return [
      { day: "Mon", date: "Cycle D1", totalShifts: priorStats.total, coveredShifts: priorStats.covered, percentage: priorStats.pct },
      { day: "Tue", date: "Cycle D2", totalShifts: todayStats.total, coveredShifts: todayStats.total, percentage: 100 },
      { day: "Wed", date: "Cycle D3", totalShifts: todayStats.total, coveredShifts: todayStats.covered, percentage: todayStats.pct },
      {
        day: "Today",
        date: "Live",
        totalShifts: todayStats.total,
        coveredShifts: todayStats.covered,
        percentage: todayStats.pct,
        isToday: true,
      },
      {
        day: "Tomorrow",
        date: "Next",
        totalShifts: tomorrowStats.total,
        coveredShifts: tomorrowStats.covered,
        percentage: tomorrowStats.pct,
      },
      {
        day: "Sat",
        date: "Wknd 1",
        totalShifts: Math.max(1, state.caregiverAvailability.Sat ? todayStats.total : priorStats.total),
        coveredShifts: state.caregiverAvailability.Sat ? todayStats.covered : priorStats.covered,
        percentage: state.caregiverAvailability.Sat ? todayStats.pct : priorStats.pct,
      },
      {
        day: "Sun",
        date: "Wknd 2",
        totalShifts: Math.max(1, state.caregiverAvailability.Sun ? todayStats.total : priorStats.total),
        coveredShifts: state.caregiverAvailability.Sun ? todayStats.covered : priorStats.covered,
        percentage: state.caregiverAvailability.Sun ? todayStats.pct : priorStats.pct,
      },
    ];
  }, [state.visits, state.caregiverAvailability]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-bold shrink-0">
            <Calendar className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 flex flex-wrap items-center gap-2">
              <span>This Week at a Glance</span>
              <span className="text-[11px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 shrink-0">
                Live Shift Coverage
              </span>
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Today&apos;s coverage updates automatically with Smart Dispatch &amp; call-offs
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[10px] sm:text-xs font-medium text-slate-500">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-brand-teal" /> &ge;90% Optimal
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> 80–89% Watch
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> &lt;80% Risk
          </span>
        </div>
      </div>

      <div className="flex md:grid md:grid-cols-7 gap-2 sm:gap-3 overflow-x-auto pb-2 pt-1">
        {weekCoverage.map((item, idx) => {
          const isLow = item.percentage < 80;
          const isModerate = item.percentage >= 80 && item.percentage < 90;

          return (
            <motion.div
              key={item.day}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.04 }}
              className={clsx(
                "rounded-xl p-3 border transition-all text-center flex flex-col justify-between relative shrink-0 w-[115px] md:w-auto",
                item.isToday
                  ? "border-brand-teal ring-2 ring-brand-teal/20 bg-teal-50/30 shadow-sm"
                  : "border-slate-200/80 bg-slate-50"
              )}
            >
              <div>
                <div className="text-xs font-bold text-slate-700">{item.day}</div>
                <div className="text-[10px] text-slate-500 font-medium">{item.date}</div>
              </div>

              <div className="my-2">
                <div className="text-base sm:text-lg font-black tracking-tight text-slate-900">
                  {item.percentage}%
                </div>
                <div className="text-[10px] text-slate-500 font-medium">
                  {item.coveredShifts}/{item.totalShifts} shifts
                </div>
              </div>

              <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                <div
                  className={clsx(
                    "h-full rounded-full transition-all",
                    isLow ? "bg-rose-500" : isModerate ? "bg-amber-500" : "bg-brand-teal"
                  )}
                  style={{ width: `${item.percentage}%` }}
                />
              </div>

              {isLow && (
                <div className="mt-1.5 text-[10px] font-bold text-rose-600 flex items-center justify-center gap-0.5">
                  <AlertTriangle className="w-2.5 h-2.5 shrink-0" /> Need shifts
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
