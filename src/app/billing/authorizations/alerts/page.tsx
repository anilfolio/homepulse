"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { AlertCircle, Calendar, CheckCircle2, ArrowLeft, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { forecastAuthorizationBurn } from "@/lib/engine/predictiveOpsEngine";
import clsx from "clsx";

export default function AuthorizationAlertsPage() {
  const { state, requestAuthorizationRenewal } = useAgencyStore();
  const [requestedIds, setRequestedIds] = useState<string[]>([]);

  const alerts = useMemo(
    () =>
      forecastAuthorizationBurn(state).filter(
        (f) =>
          f.urgency !== "Healthy" ||
          state.clients.some((c) => c.id === f.clientId && c.authExpiresInDays <= 30)
      ),
    [state]
  );

  const handleRequestRecert = (clientId: string, clientName: string) => {
    requestAuthorizationRenewal(clientId);
    setRequestedIds((prev) => [...prev, clientId]);
    toast.success(`Clinical recertification & 278 prior auth renewal queued for ${clientName}.`);
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/billing/authorizations"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-teal hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Authorization Ledger
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Authorization Expiry &amp; Burn Alerts</h1>
          <p className="text-sm text-slate-500 mt-1">
            Live predictive alerts synced with Client Census, scheduled visits, and Clinical RN recertification workflows.
          </p>
        </div>
      </div>

      {alerts.length === 0 ? (
        <Card className="p-10 text-center border-emerald-200 bg-emerald-50/40">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
          <h3 className="font-bold text-slate-900">All Client Authorizations Healthy</h3>
          <p className="text-xs text-slate-500 mt-1">
            No authorizations are nearing unit depletion or expiration within the next 30 days.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {alerts.map((item) => {
            const client = state.clients.find((c) => c.id === item.clientId);
            if (!client) return null;
            const isCritical = item.urgency === "Critical";
            const isRequested = requestedIds.includes(item.clientId);

            return (
              <Card
                key={item.clientId}
                className={clsx(
                  "p-5 shadow-sm",
                  isCritical ? "border-rose-200 bg-rose-50/50" : "border-amber-200 bg-amber-50/50"
                )}
              >
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div className="flex gap-4">
                    <div
                      className={clsx(
                        "mt-1 p-2.5 rounded-xl h-fit",
                        isCritical ? "bg-rose-100 text-rose-600" : "bg-amber-100 text-amber-600"
                      )}
                    >
                      <AlertCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-slate-900 text-lg">{item.clientName}</h3>
                        <span
                          className={clsx(
                            "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full",
                            isCritical ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800"
                          )}
                        >
                          {item.urgency}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm text-slate-700 mt-1 space-y-0.5">
                        <div>
                          <strong>Payer:</strong> {item.payer} · <strong>Auth #:</strong>{" "}
                          <span className="font-mono">{item.authNumber}</span>
                        </div>
                        <div>
                          <strong>Remaining:</strong> {item.unitsRemaining} / {client.authorizedUnitsTotal} units ·{" "}
                          <strong>Burn Rate:</strong> {item.projectedWeeklyBurn} units/wk
                        </div>
                      </div>
                      <div
                        className={clsx(
                          "mt-2 font-semibold text-xs sm:text-sm flex items-center gap-1.5",
                          isCritical ? "text-rose-700" : "text-amber-700"
                        )}
                      >
                        <Calendar className="w-4 h-4" />
                        Expires in {client.authExpiresInDays} days · Depletes in ~{item.estimatedDaysToDepletion} days (${item.revenueAtRisk.toLocaleString()} revenue buffer)
                      </div>
                    </div>
                  </div>

                  {isRequested ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-100 px-4 py-2 rounded-xl border border-emerald-200 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Clinical Recert &amp; 278 Sent
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequestRecert(item.clientId, item.clientName)}
                      className="bg-brand-teal text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold hover:bg-teal-600 transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Request Recertification from Clinical
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
