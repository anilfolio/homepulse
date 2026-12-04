"use client";

import React from "react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ShieldAlert, AlertTriangle, AlertCircle } from "lucide-react";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function RecentIncidents() {
  const { state } = useAgencyStore();
  const recent = state.incidents.slice(0, 3);

  return (
    <Card className="flex flex-col h-full">
      <CardHeader
        title="Recent Incidents"
        action={
          <Link href="/incidents">
            <span className="text-[#3F5BD9] text-xs font-semibold hover:underline cursor-pointer">
              View all →
            </span>
          </Link>
        }
      />

      <div className="flex-1 space-y-3">
        {recent.length > 0 ? (
          recent.map((inc) => {
            const isCritical = inc.severity === "Critical" || inc.severity === "High";
            const isResolved = inc.status === "Closed";
            const variant = isResolved ? "success" : isCritical ? "error" : "warning";
            const Icon = isResolved
              ? ShieldAlert
              : isCritical
              ? AlertCircle
              : AlertTriangle;
            const peopleSummary =
              inc.peopleInvolved.map((p) => `${p.role}: ${p.name}`).join(" · ") ||
              inc.location;

            return (
              <div
                key={inc.id}
                className="flex gap-3 items-start p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 transition-all duration-200 hover:bg-white hover:border-[#6C88FF]/40 hover:translate-x-1 hover:shadow-xs group"
              >
                <div
                  className={`p-2 rounded-lg shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    variant === "error"
                      ? "bg-rose-100 text-rose-600"
                      : variant === "warning"
                      ? "bg-amber-100 text-amber-600"
                      : "bg-emerald-100 text-emerald-600"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <div className="font-semibold text-slate-900 text-xs sm:text-sm truncate">
                      {inc.type}
                    </div>
                    <Badge variant={variant} pulse={!isResolved && isCritical} className="shrink-0">
                      {inc.status}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {peopleSummary}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-4 font-medium">
            No open safety or regulatory incidents reported.
          </div>
        )}
      </div>
    </Card>
  );
}
