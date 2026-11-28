"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, MapPin, User, Eye, Sparkles, Clock, Repeat } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export default function DispatchVisitsPage() {
  const { state, getClientById, getCaregiverById, autoAssignBestCaregiver } = useAgencyStore();
  const [statusFilter, setStatusFilter] = useState<string>("All");

  const visits = useMemo(() => {
    if (statusFilter === "All") return state.visits;
    if (statusFilter === "Open") {
      return state.visits.filter((v) => v.status === "Unfilled" || v.status === "Call-Off");
    }
    return state.visits.filter((v) => v.status === statusFilter);
  }, [state.visits, statusFilter]);

  const unfilledCount = state.visits.filter(
    (v) => v.status === "Unfilled" || v.status === "Call-Off"
  ).length;
  const liveCount = state.visits.filter((v) => v.status === "In Progress").length;
  const completedCount = state.visits.filter((v) => v.status === "Completed").length;

  const getBadgeVariant = (status: string): "error" | "success" | "info" | "brand" | "warning" => {
    if (status === "Unfilled" || status === "Call-Off") return "error";
    if (status === "Completed") return "success";
    if (status === "In Progress") return "info";
    if (status === "Offer Sent") return "warning";
    return "brand";
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Repeat className="w-5 h-5 text-brand-teal" />
            Dispatch &amp; Visits
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {state.visits.length} total visits · {unfilledCount} unfilled/call-off · {liveCount} in-progress · {completedCount} completed.
          </p>
        </div>
        <Link
          href="/scheduler/dispatch/visits/create"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-brand-teal hover:bg-teal-600 text-white font-semibold text-sm shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add Manual Visit</span>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {["All", "Open", "Scheduled", "In Progress", "Completed"].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              statusFilter === tab
                ? "bg-[#141D3C] text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <Card noPadding className="overflow-hidden border-slate-200/90">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/90 text-[11px] uppercase tracking-wider text-slate-500 font-bold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Time &amp; EVV ID</th>
                <th className="px-5 py-3.5">Client</th>
                <th className="px-5 py-3.5">Caregiver</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Region</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {visits.map((visit) => {
                const client = getClientById(visit.clientId);
                const caregiver = getCaregiverById(visit.caregiverId);

                return (
                  <tr key={visit.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#6C88FF]" />
                        {visit.scheduledStart} – {visit.scheduledEnd}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">{visit.evvId}</div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-200/70 text-[#3F5BD9] flex items-center justify-center font-bold text-[11px]">
                          {(client?.name ?? "C").charAt(0)}
                        </div>
                        <span>{client?.name ?? "Assigned Client"}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {caregiver ? (
                        <span className="font-medium text-slate-800">{caregiver.name}</span>
                      ) : (
                        <span className="text-rose-600 font-semibold flex items-center gap-1">
                          <User className="w-3.5 h-3.5" /> Unassigned
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={getBadgeVariant(visit.status)}>{visit.status}</Badge>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {visit.region}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {!caregiver && (
                          <button
                            type="button"
                            onClick={() => {
                              const ok = autoAssignBestCaregiver(visit.id);
                              if (ok) toast.success(`Smart Dispatch matched caregiver for ${visit.evvId}`);
                              else toast.error("No eligible non-overtime caregiver available.");
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold border border-emerald-200 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" /> Auto-Assign
                          </button>
                        )}
                        <Link
                          href={`/scheduler/dispatch/visits/${visit.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </Link>
                      </div>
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
