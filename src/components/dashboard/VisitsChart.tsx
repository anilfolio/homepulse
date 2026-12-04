"use client";

import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function VisitsChart() {
  const { state } = useAgencyStore();
  const totalScheduled = state.visits.length;
  const completedCount = state.visits.filter((v) => v.status === "Completed").length;
  const inProgressCount = state.visits.filter((v) => v.status === "In Progress").length;
  const completionPct =
    totalScheduled > 0 ? Math.round(((completedCount + inProgressCount) / totalScheduled) * 100) : 100;

  const data = [
    { day: "Mon", Scheduled: Math.max(4, Math.round(totalScheduled * 0.7)), Completed: Math.max(3, Math.round(totalScheduled * 0.65)) },
    { day: "Tue", Scheduled: Math.max(5, Math.round(totalScheduled * 0.8)), Completed: Math.max(4, Math.round(totalScheduled * 0.75)) },
    { day: "Today", Scheduled: totalScheduled, Completed: completedCount + inProgressCount },
    { day: "Thu", Scheduled: Math.max(4, totalScheduled - 1), Completed: completedCount },
    { day: "Fri", Scheduled: Math.max(4, totalScheduled), Completed: Math.max(2, completedCount) },
    { day: "Sat", Scheduled: Math.max(2, Math.round(totalScheduled * 0.5)), Completed: Math.max(1, Math.round(completedCount * 0.5)) },
    { day: "Sun", Scheduled: Math.max(2, Math.round(totalScheduled * 0.4)), Completed: Math.max(1, Math.round(completedCount * 0.4)) },
  ];

  return (
    <Card className="h-full flex flex-col p-4">
      <CardHeader
        title="Visits & EVV Execution"
        subtitle="7-day scheduled vs. completed trajectory"
        action={
          <Badge variant="success" pulse glow>
            {completionPct}% Active / Done
          </Badge>
        }
      />
      <div className="flex-1 min-h-[250px] w-full mt-2 -ml-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }} barGap={6}>
            <defs>
              <linearGradient id="hpVisitsCompletedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6C88FF" stopOpacity={1} />
                <stop offset="100%" stopColor="#57EAB6" stopOpacity={0.85} />
              </linearGradient>
              <linearGradient id="hpVisitsScheduledGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#CBD5E1" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#E2E6F3" stopOpacity={0.7} />
              </linearGradient>
              <filter id="hpVisitsBarGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#6C88FF" floodOpacity="0.28" />
              </filter>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E9EC" strokeOpacity={0.75} />
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#5E6D8A", fontWeight: 600 }} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#5E6D8A" }} />
            <Tooltip
              cursor={{ fill: "rgba(108, 136, 255, 0.08)", radius: 8 }}
              contentStyle={{
                borderRadius: "14px",
                border: "1px solid rgba(108, 136, 255, 0.25)",
                backgroundColor: "rgba(20, 29, 60, 0.96)",
                color: "#FFFFFF",
                boxShadow: "0 12px 32px rgba(20, 29, 60, 0.28)",
                padding: "10px 14px",
              }}
              labelStyle={{ color: "#57EAB6", fontWeight: 700, fontSize: "12px", marginBottom: "4px" }}
              itemStyle={{ color: "#F8FAFC", fontSize: "12px", fontWeight: 600 }}
            />
            <Legend iconType="circle" wrapperStyle={{ fontSize: "12px", color: "#5E6D8A", paddingTop: "18px" }} />
            <Bar
              dataKey="Scheduled"
              fill="url(#hpVisitsScheduledGrad)"
              radius={[6, 6, 0, 0]}
              animationDuration={850}
              animationEasing="ease-out"
            />
            <Bar
              dataKey="Completed"
              fill="url(#hpVisitsCompletedGrad)"
              radius={[6, 6, 0, 0]}
              filter="url(#hpVisitsBarGlow)"
              animationDuration={1000}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
