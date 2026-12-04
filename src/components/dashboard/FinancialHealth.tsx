"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardHeader } from "@/components/ui/Card";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

const PAYER_COLORS: Record<string, string> = {
  Medicare: "#6C88FF",
  Medicaid: "#57EAB6",
  "Private Pay": "#8B5CF6",
  Commercial: "#F59E0B",
};

export function FinancialHealth() {
  const { state } = useAgencyStore();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const totalVolume = state.claims.reduce((s, c) => s + c.amount, 0);
  const draftAmount = state.claims
    .filter((c) => c.status === "Draft")
    .reduce((s, c) => s + c.amount, 0);
  const deniedAmount = state.claims
    .filter((c) => c.status === "Denied")
    .reduce((s, c) => s + c.amount, 0);

  const byPayer = (["Medicare", "Medicaid", "Private Pay", "Commercial"] as const).map((payer) => {
    const sum = state.claims
      .filter((c) => c.payer === payer)
      .reduce((s, c) => s + c.amount, 0);
    const pct = totalVolume > 0 ? Math.round((sum / totalVolume) * 100) : 25;
    return { name: payer, value: Math.max(1, pct), color: PAYER_COLORS[payer] };
  });

  return (
    <Card className="flex flex-col h-full p-4">
      <CardHeader
        title="Financial Health"
        action={
          <Link href="/billing">
            <span className="text-[#3F5BD9] text-sm font-medium hover:underline cursor-pointer">
              Details →
            </span>
          </Link>
        }
      />

      <div className="flex gap-4 mb-6">
        <div className="relative w-[160px] h-[160px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <defs>
                <filter id="hpFinGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#6C88FF" floodOpacity="0.22" />
                </filter>
              </defs>
              <Pie
                data={byPayer}
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={78}
                paddingAngle={3}
                cornerRadius={5}
                dataKey="value"
                stroke="none"
                onMouseEnter={(_, idx) => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                animationBegin={40}
                animationDuration={850}
              >
                {byPayer.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    opacity={activeIndex === null || activeIndex === index ? 1 : 0.4}
                    filter={activeIndex === index ? "url(#hpFinGlow)" : undefined}
                    className="transition-opacity duration-200 cursor-pointer outline-none"
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid rgba(108,136,255,0.25)",
                  backgroundColor: "rgba(20, 29, 60, 0.96)",
                  color: "#FFFFFF",
                  fontSize: "12px",
                }}
                itemStyle={{ color: "#FFFFFF", fontWeight: 700 }}
                formatter={(value, name) => [`${String(value ?? 0)}%`, String(name ?? "")]}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xs text-text-secondary">Claims Vol</span>
            <AnimatedCounter value={totalVolume} prefix="$" className="font-bold text-text-primary" />
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-1.5 text-xs">
          {byPayer.map((item, idx) => (
            <div
              key={item.name}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              className="flex justify-between items-center px-2 py-1 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <div
                  className="w-2.5 h-2.5 rounded-sm transition-transform duration-200"
                  style={{
                    backgroundColor: item.color,
                    transform: activeIndex === idx ? "scale(1.25)" : "scale(1)",
                  }}
                />
                <span className="text-text-secondary font-medium">{item.name}</span>
              </div>
              <AnimatedCounter value={item.value} suffix="%" className="font-semibold text-slate-800" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-slate-50/90 border border-border-subtle rounded-xl p-3 transition-all duration-200 hover:bg-white hover:border-[#6C88FF]/40 hover:shadow-xs">
          <div className="text-xs text-text-secondary mb-1">Draft / Unbilled</div>
          <div className="font-semibold text-lg tabular-nums">
            <AnimatedCounter value={draftAmount} prefix="$" />
          </div>
        </div>
        <div className="bg-slate-50/90 border border-border-subtle rounded-xl p-3 transition-all duration-200 hover:bg-white hover:border-rose-300 hover:shadow-xs">
          <div className="text-xs text-text-secondary mb-1">Denied Claims</div>
          <div className="font-semibold text-lg text-accent-red tabular-nums">
            <AnimatedCounter value={deniedAmount} prefix="$" />
          </div>
        </div>
      </div>

      <div className="mt-auto">
        <div className="flex justify-between text-xs mb-2">
          <span className="text-text-secondary font-medium">
            Private Pay Invoices (<AnimatedCounter value={state.invoices.length} />)
          </span>
        </div>
        <div className="w-full h-3 flex rounded-full overflow-hidden gap-0.5 bg-slate-100">
          <div className="bg-[#6C88FF] w-[60%] hover:brightness-110 transition-all rounded-l-full" title="0-30 Days: 60%" />
          <div className="bg-accent-amber w-[25%] hover:brightness-110 transition-all" title="31-60 Days: 25%" />
          <div className="bg-accent-orange w-[10%] hover:brightness-110 transition-all" title="61-90 Days: 10%" />
          <div className="bg-accent-red w-[5%] hover:brightness-110 transition-all rounded-r-full" title="90+ Days: 5%" />
        </div>
        <div className="flex justify-between text-[10px] text-text-secondary mt-1.5">
          <span>0-30 Days</span>
          <span>90+</span>
        </div>
      </div>
    </Card>
  );
}
