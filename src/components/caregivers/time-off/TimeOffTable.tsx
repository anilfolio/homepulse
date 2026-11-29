"use client";

import React, { useMemo, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Check, X, Search } from "lucide-react";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import clsx from "clsx";

export function TimeOffTable() {
  const { state, reviewCaregiverTimeOff } = useAgencyStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Pending" | "Approved" | "Denied">("All");

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.caregiverTimeOff
      .map((entry) => {
        const cg = state.caregivers.find((c) => c.id === entry.caregiverId);
        return {
          ...entry,
          caregiverName: cg?.name ?? entry.caregiverId,
          roleTitle: cg?.roleTitle ?? "Caregiver",
          avatarUrl: cg?.avatarUrl,
        };
      })
      .filter((row) => {
        const matchesStatus = statusFilter === "All" || row.status === statusFilter;
        const matchesSearch =
          !q ||
          row.caregiverName.toLowerCase().includes(q) ||
          row.roleTitle.toLowerCase().includes(q) ||
          row.reason.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      });
  }, [state.caregiverTimeOff, state.caregivers, searchQuery, statusFilter]);

  const handleDecision = (id: string, caregiverName: string, action: "Approved" | "Denied") => {
    reviewCaregiverTimeOff(
      id,
      action,
      action === "Approved"
        ? "Approved by HR; Scheduler notified for shift coverage."
        : "Denied by HR due to coverage minimum."
    );
    toast[action === "Approved" ? "success" : "info"](
      `${action} time-off request for ${caregiverName}. Synced with Scheduler & Caregiver Portal.`
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)] overflow-hidden flex flex-col">
      {/* Controls */}
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search caregiver name, role, or reason..."
            className="w-full pl-9 pr-4 py-2 bg-white rounded-full border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal/20 focus:border-brand-teal transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-full border border-slate-200 self-start sm:self-auto">
          {(["All", "Pending", "Approved", "Denied"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={clsx(
                "px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer",
                statusFilter === status
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
            <tr>
              <th className="px-6 py-4">Caregiver</th>
              <th className="px-6 py-4">Role</th>
              <th className="px-6 py-4">Dates</th>
              <th className="px-6 py-4">Reason</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((req) => (
              <tr key={req.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={req.avatarUrl}
                      alt={req.caregiverName}
                      fallback={req.caregiverName.substring(0, 2).toUpperCase()}
                      size="sm"
                    />
                    <div>
                      <div className="font-semibold text-slate-900 group-hover:text-brand-teal transition-colors">
                        {req.caregiverName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">Submitted {req.submittedAt}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <Badge variant="default" className="bg-slate-100 text-slate-700 hover:bg-slate-200">
                    {req.roleTitle}
                  </Badge>
                </td>
                <td className="px-6 py-4">
                  <div className="text-slate-700 font-medium">{req.startDate}</div>
                  <div className="text-xs text-slate-500">to {req.endDate}</div>
                </td>
                <td className="px-6 py-4 text-slate-600 max-w-[240px] truncate" title={req.reason}>
                  {req.reason}
                </td>
                <td className="px-6 py-4">
                  <Badge
                    variant={
                      req.status === "Approved"
                        ? "success"
                        : req.status === "Denied"
                          ? "error"
                          : "warning"
                    }
                  >
                    {req.status}
                  </Badge>
                </td>
                <td className="px-6 py-4 text-right">
                  {req.status === "Pending" ? (
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleDecision(req.id, req.caregiverName, "Denied")}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-100 cursor-pointer"
                        title="Deny"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(req.id, req.caregiverName, "Approved")}
                        className="p-1.5 text-emerald-500 hover:bg-emerald-50 rounded-lg transition-colors border border-transparent hover:border-emerald-100 cursor-pointer"
                        title="Approve"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 font-medium">
                      {req.reviewerNote ? "Reviewed" : "Processed"}
                    </span>
                  )}
                </td>
              </tr>
            ))}

            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-xs text-slate-500">
                  No time-off requests match your current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
