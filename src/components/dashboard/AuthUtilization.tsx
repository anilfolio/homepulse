"use client";

import React from "react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function AuthUtilization() {
  const { state } = useAgencyStore();
  const totalClients = state.clients.length;

  let atRiskCount = 0;
  let approachingCount = 0;
  let onTrackCount = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;

  state.clients.forEach((client) => {
    const usedPct =
      client.authorizedUnitsTotal > 0
        ? ((client.authorizedUnitsTotal - client.authorizedUnitsRemaining) /
            client.authorizedUnitsTotal) *
          100
        : 0;
    if (usedPct >= 90) atRiskCount += 1;
    else if (usedPct >= 75) approachingCount += 1;
    else onTrackCount += 1;

    if (client.authExpiresInDays <= 0) expiredCount += 1;
    else if (client.authExpiresInDays <= 14) expiringSoonCount += 1;
  });

  const pct = (count: number) =>
    totalClients > 0 ? Math.round((count / totalClients) * 100) : 0;

  return (
    <Card className="flex flex-col h-full">
      <CardHeader
        title="Authorization Utilization"
        action={
          <Link href="/billing/authorizations">
            <span className="text-[#3F5BD9] text-xs font-semibold hover:underline cursor-pointer">
              Report →
            </span>
          </Link>
        }
      />

      <div className="flex-1 space-y-3.5">
        <div className="bg-rose-50/50 border border-rose-200/70 rounded-xl p-3 transition-all duration-200 hover:bg-rose-50/90 hover:shadow-xs">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-rose-700">At Risk (90%+ Used)</span>
            <span className="text-[11px] font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-md tabular-nums">
              <AnimatedCounter value={atRiskCount} /> Client{atRiskCount === 1 ? "" : "s"}
            </span>
          </div>
          <ProgressBar progress={Math.max(atRiskCount > 0 ? 18 : 0, pct(atRiskCount))} color="bg-gradient-to-r from-rose-500 to-rose-400" />
        </div>

        <div className="bg-amber-50/50 border border-amber-200/70 rounded-xl p-3 transition-all duration-200 hover:bg-amber-50/90 hover:shadow-xs">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-amber-700">Approaching (75–90%)</span>
            <span className="text-[11px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-md tabular-nums">
              <AnimatedCounter value={approachingCount} /> Client{approachingCount === 1 ? "" : "s"}
            </span>
          </div>
          <ProgressBar progress={Math.max(approachingCount > 0 ? 18 : 0, pct(approachingCount))} color="bg-gradient-to-r from-amber-500 to-amber-400" />
        </div>

        <div className="bg-emerald-50/50 border border-emerald-200/70 rounded-xl p-3 transition-all duration-200 hover:bg-emerald-50/90 hover:shadow-xs">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold text-emerald-700">On Track (&lt;75%)</span>
            <span className="text-[11px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md tabular-nums">
              <AnimatedCounter value={onTrackCount} /> Client{onTrackCount === 1 ? "" : "s"}
            </span>
          </div>
          <ProgressBar progress={pct(onTrackCount)} color="bg-gradient-to-r from-emerald-500 to-[#57EAB6]" />
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-slate-200 mt-5 pt-4 border-t border-slate-100 text-center tabular-nums">
        <div>
          <div className="text-lg font-bold text-slate-900">
            <AnimatedCounter value={totalClients} />
          </div>
          <div className="text-[11px] text-slate-500">Active Auths</div>
        </div>
        <div>
          <div className="text-lg font-bold text-amber-600">
            <AnimatedCounter value={expiringSoonCount} />
          </div>
          <div className="text-[11px] text-slate-500">Expiring Soon</div>
        </div>
        <div>
          <div className="text-lg font-bold text-rose-600">
            <AnimatedCounter value={expiredCount} />
          </div>
          <div className="text-[11px] text-slate-500">Expired</div>
        </div>
      </div>
    </Card>
  );
}
