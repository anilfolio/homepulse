"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { PieChart as PieChartIcon, BarChart3, TrendingUp } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import clsx from "clsx";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

const COLORS = ["#0d9488", "#3b82f6", "#8b5cf6", "#f59e0b", "#ec4899"];

export function SourcePerformanceChart() {
  const { state } = useAgencyStore();
  const [viewType, setViewType] = useState<"bar" | "pie">("bar");

  const data = useMemo(() => {
    const groups = [
      {
        source: "Hospitals",
        match: (s: string) => s === "Hospital" || s === "Hospital Discharge",
      },
      { source: "Individual Doctors", match: (s: string) => s === "Doctor" },
      { source: "Social Workers", match: (s: string) => s === "Social Worker" },
      { source: "Online Form", match: (s: string) => s === "Online Form" },
      { source: "Self-Referral", match: (s: string) => s === "Self" },
    ];

    return groups.map((g) => {
      const items = state.referrals.filter((r) => g.match(r.source));
      const volume = items.length;
      const converted = items.filter(
        (r) =>
          r.stage === "Admitted" ||
          r.stage === "Converted" ||
          r.stage === "Initial Assessment Scheduled" ||
          r.stage === "Clinical Review"
      ).length;
      const conversion = volume > 0 ? Math.round((converted / volume) * 100) : 0;
      return { source: g.source, volume, conversion };
    });
  }, [state.referrals]);

  const maxVol = Math.max(1, ...data.map((d) => d.volume));

  return (
    <div className="bg-white backdrop-blur-xl rounded-2xl p-4 border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)] hover:-translate-y-1 hover:shadow-[0_10px_40px_rgba(0,0,0,0.1)] hover:border-brand-teal/60 transition-all duration-300 relative overflow-hidden h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-lg font-bold text-slate-800">Referral Source Performance</h3>
          <p className="text-xs text-slate-500">Live volume &amp; progression attribution by channel</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setViewType("pie")}
            className={clsx(
              "p-2 rounded-lg transition-colors shadow-[0_6px_32px_rgba(0,0,0,0.06)] cursor-pointer",
              viewType === "pie" ? "bg-brand-teal text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
          >
            <PieChartIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewType("bar")}
            className={clsx(
              "p-2 rounded-lg transition-colors shadow-[0_6px_32px_rgba(0,0,0,0.06)] cursor-pointer",
              viewType === "bar" ? "bg-brand-teal text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
          >
            <BarChart3 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-[220px]">
        {viewType === "bar" ? (
          <div className="space-y-3">
            {data.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between bg-slate-50/90 border border-slate-200 rounded-xl px-4 py-3 gap-2 sm:gap-0 transition-all duration-200 hover:bg-white hover:border-[#6C88FF]/45 hover:translate-x-1 hover:shadow-xs"
              >
                <div className="w-full sm:w-1/3">
                  <span className="text-sm font-medium text-slate-700">{item.source}</span>
                </div>
                <div className="w-full sm:w-1/3 flex items-center gap-2">
                  <div className="w-full bg-slate-200/70 rounded-full h-2 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(8, (item.volume / maxVol) * 100)}%` }}
                      transition={{ duration: 0.75, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      className="bg-gradient-to-r from-[#6C88FF] to-[#57EAB6] h-2 rounded-full hp-shimmer-sweep"
                    />
                  </div>
                  <AnimatedCounter value={item.volume} className="text-xs text-slate-600 w-8 shrink-0 font-semibold" />
                </div>
                <div className="w-full sm:w-1/3 flex items-center sm:justify-end gap-2">
                  <span className="text-sm font-medium text-slate-700">
                    <AnimatedCounter value={item.conversion} suffix="%" /> progression
                  </span>
                  <TrendingUp className="w-3 h-3 text-emerald-500" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="w-full h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.filter((d) => d.volume > 0)}
                  cx="40%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={5}
                  dataKey="volume"
                  nameKey="source"
                  stroke="none"
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${entry.source}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${String(value ?? 0)} referrals`, String(name ?? "")]}
                  contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.1)" }}
                />
                <Legend
                  layout="vertical"
                  verticalAlign="middle"
                  align="right"
                  iconType="circle"
                  iconSize={10}
                  wrapperStyle={{ paddingLeft: "20px" }}
                  formatter={(value) => (
                    <span className="text-slate-600 text-sm font-medium ml-2">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
