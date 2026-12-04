"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, MapPin, ArrowRight, ShieldAlert, Clock } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export default function FieldClientsPage() {
  const router = useRouter();
  const { state, getCaregiverById } = useAgencyStore();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredClients = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return state.clients.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.cityStateZip.toLowerCase().includes(q) ||
        c.payer.toLowerCase().includes(q)
    );
  }, [state.clients, searchQuery]);

  const highRiskCount = state.clients.filter((c) => c.fallRiskLevel === "High").length;
  const authWatchCount = state.clients.filter((c) => c.authorizedUnitsRemaining <= 16).length;

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <PageHeroHeader
        eyebrow="Field Territory Roster"
        title="Assigned Client Telemetry & Charts"
        subtitle="Monitor home environments, fall-risk precautions, authorization unit burn, and assigned caregivers across your territory."
        stats={[
          { label: "Active Territory Clients", value: state.clients.length, accent: "blue" },
          { label: "High Fall Risk", value: highRiskCount, accent: highRiskCount > 0 ? "rose" : "mint" },
          { label: "Auth Watch (<=16u)", value: authWatchCount, accent: authWatchCount > 0 ? "amber" : "mint" },
          { label: "Supervisory Ready", value: state.supervisoryVisits.filter((v) => v.status === "completed").length, accent: "mint" },
        ]}
        actions={
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search client or payer..."
              className="pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/30 focus:border-[#6C88FF]/50 w-full sm:w-64"
            />
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredClients.map((client) => {
          const latestVisit = state.visits.find(
            (v) => v.clientId === client.id && v.caregiverId !== null
          );
          const primaryCg = latestVisit ? getCaregiverById(latestVisit.caregiverId) : undefined;
          const unitPct = Math.min(
            100,
            Math.round(
              (client.authorizedUnitsRemaining / Math.max(1, client.authorizedUnitsTotal)) * 100
            )
          );

          return (
            <Card
              key={client.id}
              interactive
              className="p-5 flex flex-col justify-between gap-4 border-slate-200/90"
              onClick={() => router.push(`/patients/${client.id}`)}
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#141D3C] to-[#2B3D78] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                    {client.name
                      .split(" ")
                      .slice(0, 2)
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-900 text-base truncate">{client.name}</h3>
                      <Badge variant={client.fallRiskLevel === "High" ? "error" : "default"}>
                        {client.fallRiskLevel === "High" && <ShieldAlert className="w-3 h-3" />}
                        {client.fallRiskLevel} Risk
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-[#6C88FF] shrink-0" /> {client.address}, {client.cityStateZip}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Authorized Units</span>
                    <span className="font-bold text-slate-800 tabular-nums">
                      {client.authorizedUnitsRemaining} / {client.authorizedUnitsTotal} u ({unitPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${unitPct <= 25 ? "bg-amber-500" : "bg-[#6C88FF]"}`}
                      style={{ width: `${unitPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Primary CG
                    </span>
                    <span className="font-semibold text-slate-800 truncate max-w-[160px]">
                      {primaryCg?.name ?? "Awaiting Assign"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5 text-xs">
                <div className="flex items-center justify-between font-semibold text-[#3F5BD9]">
                  <span>{client.payer} • {client.serviceCode}</span>
                  <span className="inline-flex items-center gap-1">
                    Open 360 Chart <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(`/field-supervisor/visits?client=${encodeURIComponent(client.name)}`);
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-brand-teal/10 hover:bg-brand-teal/20 text-brand-teal font-semibold text-center cursor-pointer transition-colors"
                  >
                    Start Visit Eval
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(`/field-supervisor/incidents?client=${encodeURIComponent(client.name)}`);
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-center cursor-pointer transition-colors"
                  >
                    Report Incident
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
