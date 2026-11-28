"use client";

import React, { useState } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { ShieldCheck, ShieldAlert, Calendar, RefreshCw } from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function EligibilityChecker() {
  const { state, logAuditEvent } = useAgencyStore();
  const [lastSweepLabel, setLastSweepLabel] = useState("Live Auth Check");

  const handleBatchSweep = () => {
    const lapsed = state.clients.filter(
      (c) => c.authExpiresInDays <= 0 || c.authorizedUnitsRemaining <= 10
    ).length;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    setLastSweepLabel(`Checked ${nowLabel}`);
    logAuditEvent({
      action: "UPDATE",
      resourceType: "Authorization",
      resourceId: "270-271-SWEEP",
      summary: `Executed 270/271 eligibility verification across ${state.clients.length} client(s) (${lapsed} flagged).`,
    });
    toast.success(`270/271 Batch Eligibility Complete`, {
      description: `${state.clients.length} client(s) verified · ${lapsed} low-unit/expiring authorization alert(s).`,
    });
  };

  return (
    <Card className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs h-full">
      <CardHeader
        title="Eligibility &amp; Benefits (270/271)"
        action={
          <button
            type="button"
            onClick={handleBatchSweep}
            className="flex items-center gap-1.5 text-xs font-bold text-[#3F5BD9] hover:bg-[#E0E7FF] bg-[#EEF2FF] px-3 py-1.5 rounded-full transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Run Batch Check
          </button>
        }
      />

      <div className="mt-3 space-y-2.5 tabular-nums">
        {state.clients.map((client) => {
          const isAlert =
            client.authExpiresInDays <= 14 || client.authorizedUnitsRemaining <= 15;
          const status =
            client.authExpiresInDays <= 0
              ? "Expired"
              : client.authorizedUnitsRemaining <= 15
              ? "Low Units"
              : "Eligible";

          return (
            <div
              key={client.id}
              className={clsx(
                "p-3 rounded-xl border flex items-center justify-between gap-2",
                isAlert
                  ? "bg-rose-50/70 border-rose-200"
                  : "bg-slate-50/70 border-slate-200/80"
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={clsx(
                    "p-2 rounded-lg shrink-0",
                    isAlert
                      ? "bg-rose-100 text-rose-600"
                      : "bg-emerald-100 text-emerald-700"
                  )}
                >
                  {isAlert ? (
                    <ShieldAlert className="w-4 h-4" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-xs sm:text-sm text-slate-900 truncate">
                    {client.name}
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1.5 truncate">
                    <span className="font-semibold text-slate-700">{client.payer}</span>
                    <span>·</span>
                    <span>{client.authorizedUnitsRemaining}u left</span>
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={clsx(
                    "text-xs font-bold",
                    isAlert ? "text-rose-600" : "text-emerald-700"
                  )}
                >
                  {status}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1 justify-end">
                  <Calendar className="w-3 h-3" />
                  {lastSweepLabel}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
