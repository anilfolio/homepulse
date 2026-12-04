"use client";

import React, { useMemo } from "react";
import { Card } from "@/components/ui/Card";
import { AnimatedMetricText } from "@/components/ui/AnimatedCounter";
import { ArrowUp, ArrowDown } from "lucide-react";
import { clsx } from "clsx";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function FinancialSummaryStrip() {
  const { state } = useAgencyStore();

  const metrics = useMemo(() => {
    const claims = state.claims;
    const totalBilled = claims.reduce((s, c) => s + c.amount, 0);
    const paidAmount = claims
      .filter((c) => c.status === "Paid")
      .reduce((s, c) => s + c.amount, 0);
    const outstandingAr = claims
      .filter((c) => c.status === "Submitted" || c.status === "Pending" || c.status === "Draft")
      .reduce((s, c) => s + c.amount, 0);
    const deniedCount = claims.filter((c) => c.status === "Denied").length;
    const denialRate =
      claims.length > 0 ? Math.round((deniedCount / claims.length) * 1000) / 10 : 0;
    const passedScrub = claims.filter((c) => c.scrubStatus === "Passed").length;
    const cleanRate =
      claims.length > 0 ? Math.round((passedScrub / claims.length) * 1000) / 10 : 100;
    const collectionsRate =
      totalBilled > 0 ? Math.round((paidAmount / totalBilled) * 1000) / 10 : 0;

    return [
      {
        title: "Total Billed Pipeline",
        display: `$${totalBilled.toLocaleString("en-US")}`,
        trend: `${claims.length} claims`,
        up: true,
        subtext: "in active cycle",
        color: "text-[#3F5BD9]",
      },
      {
        title: "Outstanding AR",
        display: `$${outstandingAr.toLocaleString("en-US")}`,
        trend: "Draft/Sub/Pend",
        up: false,
        subtext: "awaiting ERA",
        color: "text-amber-600",
      },
      {
        title: "Paid Collections",
        display: `$${paidAmount.toLocaleString("en-US")}`,
        trend: `${collectionsRate}%`,
        up: true,
        subtext: "collected",
        color: "text-emerald-600",
      },
      {
        title: "Denial Rate",
        display: `${denialRate}%`,
        trend: `${deniedCount} denied`,
        up: denialRate <= 5,
        subtext: "target < 5%",
        color: denialRate > 5 ? "text-rose-600" : "text-emerald-600",
      },
      {
        title: "Pre-Bill Clean Rate",
        display: `${cleanRate}%`,
        trend: `${passedScrub}/${claims.length}`,
        up: true,
        subtext: "EVV passed",
        color: "text-emerald-600",
      },
      {
        title: "Unbilled Completed",
        display: String(
          state.visits.filter((v) => v.status === "Completed" && !v.claimId).length
        ),
        trend: "Ready to 837",
        up: true,
        subtext: "auto-claim pool",
        color: "text-[#3F5BD9]",
      },
    ];
  }, [state.claims, state.visits]);

  return (
    <div className="grid w-full sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 tabular-nums">
      {metrics.map((metric, i) => (
        <Card
          key={metric.title}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col justify-between p-4"
        >
          <div className="text-xs font-medium text-slate-500 mb-1.5">{metric.title}</div>
          <div className="text-xl font-bold text-slate-900 mb-1 tracking-tight tabular-nums">
            <AnimatedMetricText value={metric.display} />
          </div>
          <div className="flex items-center gap-1 text-[11px] mt-auto">
            <span className={clsx("flex items-center font-semibold", metric.color)}>
              {metric.up ? (
                <ArrowUp className="w-3 h-3 mr-0.5" />
              ) : (
                <ArrowDown className="w-3 h-3 mr-0.5" />
              )}
              {metric.trend}
            </span>
            <span className="text-slate-400 truncate">{metric.subtext}</span>
          </div>
        </Card>
      ))}
    </div>
  );
}
