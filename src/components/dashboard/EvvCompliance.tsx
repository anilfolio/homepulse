"use client";

import React from "react";
import Link from "next/link";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Card } from "@/components/ui/Card";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { AlertCircle } from "lucide-react";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function EvvCompliance() {
  const { state } = useAgencyStore();
  const totalVisits = state.visits.length;
  const exceptionVisits = state.visits.filter(
    (v) => v.evvCompliance === "Exception"
  );
  const compliantCount = totalVisits - exceptionVisits.length;
  const compliance =
    totalVisits > 0 ? Math.round((compliantCount / totalVisits) * 1000) / 10 : 100;

  const data = [{ value: compliance }, { value: Math.max(0, 100 - compliance) }];

  const categoryCounts = exceptionVisits.reduce<Record<string, number>>((acc, v) => {
    const key = v.exceptionCategory && v.exceptionCategory !== "None"
      ? v.exceptionCategory
      : "Geofence / Timing Review";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const topExceptions = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <Card className="flex flex-col h-full">
      <div className="flex justify-between items-start mb-6">
        <h3 className="text-base font-bold text-slate-900">EVV Compliance</h3>
        <Link href="/evv-monitoring">
          <span className="text-[#3F5BD9] text-xs font-semibold cursor-pointer hover:underline">
            Exceptions →
          </span>
        </Link>
      </div>

      <div className="flex items-center gap-6 mb-6">
        <div className="relative w-32 h-32 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <defs>
                <linearGradient id="hpEvvMintGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#57EAB6" />
                </linearGradient>
                <filter id="hpEvvGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#57EAB6" floodOpacity="0.4" />
                </filter>
              </defs>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={64}
                startAngle={90}
                endAngle={-270}
                cornerRadius={6}
                dataKey="value"
                stroke="none"
                animationBegin={40}
                animationDuration={900}
              >
                <Cell fill="url(#hpEvvMintGrad)" filter="url(#hpEvvGlow)" />
                <Cell fill="#E2E6F3" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center font-bold text-xl text-slate-900 tabular-nums">
            <AnimatedCounter value={compliance} decimals={compliance % 1 === 0 ? 0 : 1} suffix="%" />
          </div>
        </div>

        <div className="bg-rose-50/90 border border-rose-200 rounded-xl p-3.5 flex-1 flex items-start gap-2.5 transition-all duration-200 hover:shadow-[0_6px_20px_rgba(239,68,68,0.12)]">
          <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
          <div>
            <div className="text-xs font-bold text-rose-700 tabular-nums">
              <AnimatedCounter value={exceptionVisits.length} /> Visit{exceptionVisits.length === 1 ? "" : "s"} Flagged
            </div>
            <div className="text-[11px] text-rose-600 mt-0.5">
              Held before 837P claims scrub until cleared.
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2.5 mt-auto">
        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          Active Exception Breakdown
        </div>
        {topExceptions.length > 0 ? (
          topExceptions.map(([label, count]) => (
            <div
              key={label}
              className="flex justify-between items-center bg-slate-50/80 border border-slate-200/80 rounded-xl p-2.5 transition-all duration-200 hover:bg-white hover:border-[#6C88FF]/40 hover:translate-x-1 hover:shadow-xs"
            >
              <span className="text-xs font-semibold text-slate-800">{label}</span>
              <span className="w-6 h-6 rounded-full flex items-center justify-center bg-rose-100 text-rose-700 text-xs font-bold tabular-nums">
                <AnimatedCounter value={count} />
              </span>
            </div>
          ))
        ) : (
          <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3 font-medium">
            All scheduled visits currently pass EVV geofence &amp; timestamp rules.
          </div>
        )}
      </div>
    </Card>
  );
}
