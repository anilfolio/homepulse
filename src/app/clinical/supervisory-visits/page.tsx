"use client";

import React, { useMemo, useState } from "react";
import { Calendar, AlertCircle, CheckCircle2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

const VISIT_TYPE_LABELS: Record<string, string> = {
  initial_30: "30-Day Initial",
  periodic_60: "60-Day Periodic",
  annual_unannounced: "Annual Unannounced",
  post_incident: "Post-Incident Audit",
};

export default function SupervisoryVisitsPage() {
  const { state, completeSupervisoryVisit } = useAgencyStore();
  const [filter, setFilter] = useState<"all" | "overdue" | "due" | "completed">("all");

  const overdueCount = state.supervisoryVisits.filter((v) => v.status === "overdue").length;
  const completedCount = state.supervisoryVisits.filter((v) => v.status === "completed").length;
  const dueCount = state.supervisoryVisits.filter(
    (v) => v.status !== "completed" && v.status !== "overdue"
  ).length;
  const compliancePct =
    state.supervisoryVisits.length > 0
      ? Math.round(((state.supervisoryVisits.length - overdueCount) / state.supervisoryVisits.length) * 100)
      : 100;

  const filteredVisits = useMemo(() => {
    if (filter === "overdue") return state.supervisoryVisits.filter((v) => v.status === "overdue");
    if (filter === "completed") return state.supervisoryVisits.filter((v) => v.status === "completed");
    if (filter === "due") {
      return state.supervisoryVisits.filter((v) => v.status !== "completed" && v.status !== "overdue");
    }
    return state.supervisoryVisits;
  }, [state.supervisoryVisits, filter]);

  const handleComplete = (id: string, assignedRn: string, clientName: string) => {
    completeSupervisoryVisit(id);
    toast.success(`Supervisory visit completed by ${assignedRn} for ${clientName}`);
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <PageHeroHeader
        eyebrow="State Survey Readiness"
        title="RN Supervisory Visits Tracker"
        subtitle="Monitor mandatory 30/60/90-day clinical supervisory evaluations linked directly to Survey Readiness and Field Compliance."
        stats={[
          { label: "Total Tracked", value: state.supervisoryVisits.length },
          { label: "Overdue Visits", value: overdueCount, accent: overdueCount > 0 ? "rose" : "mint" },
          { label: "Scheduled / Due", value: dueCount, accent: "amber" },
          { label: "On-Time Rate", value: `${compliancePct}%`, accent: "mint" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-1.5 bg-white/10 p-1 rounded-xl border border-white/15">
            {(
              [
                { id: "all", label: "All" },
                { id: "overdue", label: `Overdue (${overdueCount})` },
                { id: "due", label: `Due (${dueCount})` },
                { id: "completed", label: `Signed (${completedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filter === tab.id
                    ? "bg-white text-[#141D3C] shadow-xs"
                    : "text-slate-200 hover:text-white hover:bg-white/10"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      <Card noPadding className="overflow-hidden border-slate-200/90">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Assigned RN / Supervisor</th>
                <th className="px-5 py-3.5">Client</th>
                <th className="px-5 py-3.5">Cycle / Requirement</th>
                <th className="px-5 py-3.5">Due Date &amp; Location</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredVisits.map((visit) => {
                const isCompleted = visit.status === "completed";
                const isOverdue = visit.status === "overdue";
                return (
                  <tr key={visit.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4 font-semibold text-slate-900">{visit.assignedRn}</td>
                    <td className="px-5 py-4 font-medium text-slate-700">{visit.clientName}</td>
                    <td className="px-5 py-4">
                      <Badge variant="brand">
                        {VISIT_TYPE_LABELS[visit.visitType] ?? visit.visitType}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-800 text-xs">{visit.dueDate}</div>
                      <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" /> {visit.location}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {isCompleted ? (
                        <Badge variant="success">
                          <CheckCircle2 className="w-3 h-3" /> Compliant
                        </Badge>
                      ) : isOverdue ? (
                        <Badge variant="error">
                          <AlertCircle className="w-3 h-3" /> Overdue
                        </Badge>
                      ) : (
                        <Badge variant="warning">
                          <Calendar className="w-3 h-3" /> Scheduled / Due
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {isCompleted ? (
                        <span className="text-xs text-emerald-600 font-semibold">Verified &amp; Filed</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleComplete(visit.id, visit.assignedRn, visit.clientName)}
                          className="hp-primary-btn text-white px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Complete &amp; Sign
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
