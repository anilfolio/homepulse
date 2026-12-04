"use client";

import React from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { ComplianceScoreData } from "@/types/compliance";

const COLORS = [
  "#00B4D8", // HIPAA
  "#90E0EF", // OSHA
  "#03045E", // State Compliance
  "#0077B6", // Medicaid
  "#48CAE4", // Medicare
  "#ADE8F4", // Background Checks
  "#CAF0F8", // License Monitoring
  "#023E8A", // Vaccinations
  "#0096C7", // Policy Acknowledgment
];

interface ComplianceScoreCardProps {
  data: ComplianceScoreData;
  onCategoryClick?: (category: string) => void;
}

export function ComplianceScoreCard({ data, onCategoryClick }: ComplianceScoreCardProps) {
  const score = data.overallScore;

  const chartData = data.breakdown.map((item, index) => ({
    name: item.category,
    value: item.score,
    color: COLORS[index % COLORS.length]
  }));

  return (
    <div className="bg-white/95 backdrop-blur-xl rounded-2xl p-5 border border-slate-200 shadow-[0_6px_32px_rgba(20,29,60,0.06)] hover:-translate-y-1 hover:shadow-[0_14px_40px_rgba(108,136,255,0.16)] hover:border-[#6C88FF]/55 transition-all duration-300 relative overflow-hidden">
      {/* Premium Background Elements */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-brand-teal/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 hp-orb-float pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-[#57EAB6]/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3 hp-orb-float pointer-events-none" />

      <div className="relative z-10 max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-center gap-12 md:gap-32">
        <div className="flex-1 flex flex-col justify-center">
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Agency Compliance Score</h2>
          <p className="text-xs text-slate-500 mb-4">Aggregate compliance across all staff and categories</p>

          <div className="flex items-end gap-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#6C88FF] to-[#57EAB6]"
            >
              <AnimatedCounter value={score} decimals={1} suffix="%" />
            </motion.div>
            <div className={`flex items-center gap-1 text-sm font-medium pb-2 ${data.trend >= 0 ? "text-emerald-600" : "text-red-500"}`}>
              {data.trend >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              {Math.abs(data.trend)}% vs last month
            </div>
          </div>
        </div>

        <div className="h-48 w-48 md:h-60 md:w-60 shrink-0 flex items-center justify-center relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <defs>
                <filter id="hpComplianceGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#6C88FF" floodOpacity="0.24" />
                </filter>
              </defs>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={75}
                outerRadius={95}
                paddingAngle={4}
                cornerRadius={4}
                dataKey="value"
                animationDuration={900}
                onClick={(entry: { name?: string }) => {
                  if (entry && typeof entry.name === 'string') {
                    onCategoryClick?.(entry.name);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="none" filter="url(#hpComplianceGlow)" />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: 'rgba(20, 29, 60, 0.96)', border: '1px solid rgba(108,136,255,0.25)', borderRadius: '0.75rem', color: '#ffffff', boxShadow: '0 10px 28px rgba(20,29,60,0.25)' }}
                itemStyle={{ color: '#57EAB6', fontWeight: 700 }}
                formatter={(value) => [`${String(value ?? 0)}%`, 'Compliance']}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <div className="text-xs text-slate-400 uppercase tracking-widest font-bold">Categories</div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">
                <AnimatedCounter value={data.breakdown.length} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
