"use client";

import React, { useMemo, useState } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { loadAgencyMasterSettings } from "@/lib/settings/agencySettingsStore";

const PAYER_COLORS: Record<string, string> = {
  Medicare: "#6C88FF",
  Medicaid: "#57EAB6",
  "Private Pay": "#8B5CF6",
  Commercial: "#F97316",
};

const RADIUS = 80;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function RevenueByPayer() {
  const { state } = useAgencyStore();
  const [activePayer, setActivePayer] = useState<string | null>(null);

  const { payers, totalValue, activeConfiguredCount } = useMemo(() => {
    const totals = new Map<string, number>();
    state.claims.forEach((c) => {
      totals.set(c.payer, (totals.get(c.payer) ?? 0) + c.amount);
    });
    const sum = Array.from(totals.values()).reduce((a, b) => a + b, 0);
    let offsetAcc = 0;
    const list = (["Medicare", "Medicaid", "Private Pay", "Commercial"] as const).map(
      (name) => {
        const value = totals.get(name) ?? 0;
        const percentage = sum > 0 ? Math.round((value / sum) * 100) : 25;
        const dashArray = (percentage / 100) * CIRCUMFERENCE;
        const dashOffset = offsetAcc;
        offsetAcc -= dashArray;
        return {
          name,
          value,
          percentage,
          dashArray,
          dashOffset,
          color: PAYER_COLORS[name] ?? "#6C88FF",
        };
      }
    );
    const configured = loadAgencyMasterSettings().payers.filter(
      (p) => p.status === "Active"
    ).length;
    return { payers: list, totalValue: sum, activeConfiguredCount: configured };
  }, [state.claims]);

  return (
    <Card className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs relative overflow-hidden">
      <CardHeader
        title="Revenue by Payer (Live Claims Queue)"
        action={
          <span className="text-slate-500 text-xs tabular-nums">
            {activeConfiguredCount} active clearinghouse payer routes
          </span>
        }
      />

      <div className="flex flex-col md:flex-row items-center gap-10 mt-4">
        <div className="relative w-48 h-48 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
            {payers.map((payer, i) => {
              const isActive = activePayer === payer.name || activePayer === null;

              return (
                <motion.circle
                  key={payer.name}
                  cx="100"
                  cy="100"
                  r={RADIUS}
                  fill="transparent"
                  stroke={payer.color}
                  strokeWidth="16"
                  strokeDasharray={`${payer.dashArray} ${CIRCUMFERENCE}`}
                  strokeDashoffset={payer.dashOffset}
                  strokeLinecap="round"
                  className={clsx(
                    "cursor-pointer transition-opacity duration-300",
                    isActive ? "opacity-100" : "opacity-30"
                  )}
                  initial={{ strokeDasharray: `0 ${CIRCUMFERENCE}` }}
                  animate={{ strokeDasharray: `${payer.dashArray} ${CIRCUMFERENCE}` }}
                  transition={{ duration: 0.7, delay: i * 0.08, ease: "easeOut" }}
                  onClick={() =>
                    setActivePayer(activePayer === payer.name ? null : payer.name)
                  }
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none tabular-nums">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Live Queue
            </span>
            <span className="text-2xl font-bold text-slate-900">
              ${totalValue.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
          {payers.map((payer) => {
            const isSelected = activePayer === payer.name;
            return (
              <div
                key={payer.name}
                onClick={() => setActivePayer(isSelected ? null : payer.name)}
                className={clsx(
                  "p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between",
                  isSelected
                    ? "bg-[#EEF2FF] border-[#6C88FF]"
                    : "bg-slate-50/70 border-slate-200 hover:bg-slate-100/70"
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: payer.color }}
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">{payer.name}</div>
                    <div className="text-[11px] text-slate-500">{payer.percentage}% share</div>
                  </div>
                </div>
                <div className="text-sm font-bold text-slate-900">
                  ${payer.value.toLocaleString()}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
