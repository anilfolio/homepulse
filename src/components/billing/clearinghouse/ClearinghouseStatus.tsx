"use client";

import React, { useMemo } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { CheckCircle2, Server, ArrowRightLeft, Clock, Activity, AlertCircle } from "lucide-react";
import { clsx } from "clsx";
import { loadAgencyMasterSettings } from "@/lib/settings/agencySettingsStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function ClearinghouseStatus() {
  const { state } = useAgencyStore();

  const providers = useMemo(() => {
    const payers = loadAgencyMasterSettings().payers;
    const grouped = new Map<string, { total: number; active: number }>();
    payers.forEach((p) => {
      const cur = grouped.get(p.clearinghouse) ?? { total: 0, active: 0 };
      grouped.set(p.clearinghouse, {
        total: cur.total + 1,
        active: cur.active + (p.status === "Active" ? 1 : 0),
      });
    });

    const entries = Array.from(grouped.entries()).map(([name, counts]) => ({
      name,
      status: counts.active > 0 ? "Operational" : "Standby",
      type: `${counts.active}/${counts.total} Payer Route(s) Active`,
      ping: name === "Waystar" ? "24ms" : name === "Stripe" ? "19ms" : "42ms",
      lastSync: "Live Store Sync",
      active: counts.active > 0,
      degraded: false,
    }));

    return entries.length > 0
      ? entries
      : [
          {
            name: "Waystar",
            status: "Operational",
            type: "Primary 837/835",
            ping: "24ms",
            lastSync: "Live",
            active: true,
            degraded: false,
          },
        ];
  }, []);

  const submittedCount = state.claims.filter((c) => c.status === "Submitted").length;

  return (
    <Card className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
      <CardHeader
        title="Clearinghouse Connections (Synced with Master Settings)"
        action={
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold border border-emerald-200 tabular-nums">
            <Activity className="w-3.5 h-3.5" />
            {submittedCount} Submitted in Flight
          </div>
        }
      />

      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        {providers.map((provider, i) => (
          <div
            key={i}
            className={clsx(
              "p-4 rounded-xl border flex flex-col gap-3",
              provider.active
                ? "bg-white border-slate-200 shadow-2xs"
                : "bg-slate-50 border-slate-200 opacity-70"
            )}
          >
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#EEF2FF] text-[#3F5BD9]">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{provider.name}</h3>
                  <p className="text-xs text-slate-500">{provider.type}</p>
                </div>
              </div>
              {provider.active ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-500" />
              )}
            </div>

            <div className="flex items-center gap-4 pt-2 border-t border-slate-100 text-xs text-slate-500 tabular-nums">
              <span className="flex items-center gap-1">
                <ArrowRightLeft className="w-3.5 h-3.5" /> {provider.ping}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {provider.lastSync}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
