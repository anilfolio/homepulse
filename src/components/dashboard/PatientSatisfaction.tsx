"use client";

import React from "react";
import Link from "next/link";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Card, CardHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Star } from "lucide-react";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function PatientSatisfaction() {
  const { state } = useAgencyStore();

  const avgRating =
    state.caregivers.length > 0
      ? Math.round(
          (state.caregivers.reduce((acc, c) => acc + c.rating, 0) /
            state.caregivers.length) *
            10
        ) / 10
      : 4.8;
  const maxScore = 5.0;
  const percentage = Math.min(100, (avgRating / maxScore) * 100);

  const onTimePct =
    state.visits.length > 0
      ? Math.round(
          (state.visits.filter((v) => Math.abs(v.timeVarianceMinutes || 0) <= 10).length /
            state.visits.length) *
            100
        )
      : 96;
  const carePlanPct =
    state.carePlanReviews.length > 0
      ? Math.round(
          (state.carePlanReviews.filter((r) => r.status === "completed").length /
            state.carePlanReviews.length) *
            100
        )
      : 94;
  const commScore = Math.min(5, Math.round((avgRating - 0.1) * 10) / 10);

  const data = [{ value: percentage }, { value: Math.max(0, 100 - percentage) }];

  return (
    <Card className="flex flex-col h-full">
      <CardHeader
        title="Patient Satisfaction"
        action={
          <Link href="/quality-assurance">
            <span className="text-[#3F5BD9] text-xs font-semibold hover:underline cursor-pointer">
              View QA →
            </span>
          </Link>
        }
      />

      <div className="relative h-[145px] flex items-end justify-center mb-4">
        <div className="absolute inset-0 top-2">
          <ResponsiveContainer width="100%" height="200%">
            <PieChart>
              <defs>
                <linearGradient id="hpSatisfactionGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6C88FF" />
                  <stop offset="100%" stopColor="#57EAB6" />
                </linearGradient>
                <filter id="hpSatisfactionGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#6C88FF" floodOpacity="0.32" />
                </filter>
              </defs>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                startAngle={180}
                endAngle={0}
                innerRadius={75}
                outerRadius={95}
                cornerRadius={8}
                dataKey="value"
                stroke="none"
                animationBegin={50}
                animationDuration={900}
              >
                <Cell fill="url(#hpSatisfactionGrad)" filter="url(#hpSatisfactionGlow)" />
                <Cell fill="#E2E6F3" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="text-center z-10 flex flex-col items-center translate-y-2">
          <div className="text-3xl font-bold text-slate-900 tracking-tight tabular-nums">
            <AnimatedCounter value={avgRating} decimals={1} />
          </div>
          <div className="flex items-center gap-1 text-amber-400 mt-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className="w-3.5 h-3.5 fill-current drop-shadow-[0_0_4px_rgba(251,191,36,0.45)] transition-transform duration-200 hover:scale-125"
              />
            ))}
          </div>
          <div className="text-[11px] font-medium text-slate-500 mt-0.5">
            out of {maxScore.toFixed(1)}
          </div>
        </div>
      </div>

      <div className="space-y-3.5 mt-auto">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600">On-Time Arrival</span>
            <AnimatedCounter value={onTimePct} suffix="%" className="font-bold text-slate-900" />
          </div>
          <ProgressBar progress={onTimePct} />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600">Care Plan Reviews</span>
            <AnimatedCounter value={carePlanPct} suffix="%" className="font-bold text-slate-900" />
          </div>
          <ProgressBar progress={carePlanPct} />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-600">Caregiver Communication</span>
            <AnimatedCounter value={commScore} decimals={1} className="font-bold text-slate-900" />
          </div>
          <ProgressBar progress={Math.round((commScore / 5) * 100)} color="bg-gradient-to-r from-amber-400 to-amber-500" />
        </div>
      </div>
    </Card>
  );
}
