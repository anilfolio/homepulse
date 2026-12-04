"use client";

import React from "react";
import { TrendingUp, AlertTriangle } from "lucide-react";
import { mockQualityTrends } from "@/lib/mock-data/compliance-dashboard";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function QualityTrends() {
  const { state } = useAgencyStore();
  const evvExceptionCount = state.visits.filter((v) => v.evvCompliance === "Exception").length;
  const openIncidentsCount = state.incidents.filter((i) => i.status !== "Closed").length;
  const overdueSupCount = state.supervisoryVisits.filter((v) => v.status === "overdue").length;
  const liveAlerts = [
    `${openIncidentsCount} active incident(s) & ${state.stateDeadlines.length} state deadline(s) in QA queue.`,
    `${evvExceptionCount} EVV geofence/timing exception(s) awaiting review across active visits.`,
    `${overdueSupCount} overdue RN supervisory visit(s) impacting survey readiness.`,
  ];
  return (
    <div className="bg-white/95 backdrop-blur-xl rounded-2xl p-4 border border-slate-200 shadow-[0_6px_32px_rgba(20,29,60,0.06)] hover:border-[#6C88FF]/45 hover:shadow-[0_14px_34px_-6px_rgba(108,136,255,0.16)] transition-all duration-300 h-auto lg:h-full flex flex-col">
      <div className="pb-3 border-b border-slate-100 flex items-center justify-between mb-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-brand-teal" />
            Quality Trends &amp; Patterns
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Clinical outcome trends and detected risk patterns.</p>
        </div>
      </div>
      <div className="flex-1 flex flex-col xl:flex-row gap-4">
        {/* Trend Chart (Recharts) */}
        <div className="flex-1 min-w-[200px] h-64 xl:h-auto">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={mockQualityTrends}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <filter id="hpQualityLineGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#6C88FF" floodOpacity="0.28" />
                </filter>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#64748B' }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#64748B' }}
              />
              <Tooltip
                contentStyle={{ borderRadius: '12px', border: '1px solid rgba(108,136,255,0.25)', backgroundColor: 'rgba(20, 29, 60, 0.96)', color: '#fff', boxShadow: '0 10px 28px rgba(20,29,60,0.24)' }}
                itemStyle={{ fontSize: '13px', fontWeight: 600 }}
                labelStyle={{ fontSize: '12px', color: '#57EAB6', fontWeight: 700, marginBottom: '4px' }}
              />
              <Line
                type="monotone"
                dataKey="falls"
                name="Falls"
                stroke="#FBBF24"
                strokeWidth={3}
                dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                activeDot={{ r: 6, stroke: '#FBBF24', strokeWidth: 2 }}
                filter="url(#hpQualityLineGlow)"
                animationDuration={1100}
              />
              <Line
                type="monotone"
                dataKey="hospitalizations"
                name="Hospitalizations"
                stroke="#FB7185"
                strokeWidth={3}
                dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                activeDot={{ r: 6, stroke: '#FB7185', strokeWidth: 2 }}
                filter="url(#hpQualityLineGlow)"
                animationDuration={1250}
              />
              <Line
                type="monotone"
                dataKey="complaints"
                name="Complaints"
                stroke="#6C88FF"
                strokeWidth={3}
                dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                activeDot={{ r: 6, stroke: '#6C88FF', strokeWidth: 2 }}
                filter="url(#hpQualityLineGlow)"
                animationDuration={1400}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Legend & Pattern Alerts */}
        <div className="w-full xl:w-1/3 flex flex-col gap-4">
          <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-600 px-1">
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Falls</div>
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Hospitalizations</div>
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-brand-teal" /> Complaints</div>
          </div>
          <div className="flex-1 bg-amber-50/50 rounded-xl px-4 py-3 border border-amber-100 flex flex-col justify-start">
            <h4 className="text-sm font-semibold text-amber-800 mb-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Pattern Alerts
            </h4>
            <ul className="space-y-1">
              {liveAlerts.map((alert, i) => (
                <li key={i} className="text-[12px] text-amber-800/80 leading-relaxed flex items-start gap-2.5 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0 shadow-[0_6px_32px_rgba(0,0,0,0.06)]" />
                  {alert}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
