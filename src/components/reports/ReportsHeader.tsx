"use client";

import React from "react";
import { Calendar, FileDown, Download } from "lucide-react";
import { toast } from "sonner";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

interface ReportsHeaderProps {
  savedCount?: number;
  scheduledCount?: number;
  onBuildCustom?: () => void;
}

export function ReportsHeader({
  savedCount = 0,
  scheduledCount = 0,
  onBuildCustom,
}: ReportsHeaderProps) {
  const { state, logAuditEvent } = useAgencyStore();

  const handleExportExecutiveCsv = () => {
    const rows = [
      ["Section", "Metric", "Value"],
      ["Operations", "Total Scheduled Visits", String(state.visits.length)],
      [
        "Operations",
        "Open / Call-Off Shifts",
        String(
          state.visits.filter((v) => v.status === "Unfilled" || v.status === "Call-Off")
            .length
        ),
      ],
      [
        "Compliance",
        "EVV Verified Visits",
        String(state.visits.filter((v) => v.evvCompliance === "Verified").length),
      ],
      [
        "Compliance",
        "Open Incidents",
        String(state.incidents.filter((i) => i.status !== "Closed").length),
      ],
      ["Workforce", "Active Caregivers", String(state.caregivers.length)],
      [
        "Revenue",
        "Total Claims Queue USD",
        String(state.claims.reduce((s, c) => s + c.amount, 0)),
      ],
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `homepulse-executive-summary-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    logAuditEvent({
      action: "EXPORT",
      resourceType: "Compliance",
      resourceId: "EXEC-CSV",
      summary: "Exported Agency Executive Summary CSV.",
    });
    toast.success("Executive Summary CSV downloaded & HIPAA audit logged.");
  };

  return (
    <PageHeroHeader
      eyebrow="Business Intelligence & Compliance Exports"
      title="Executive Reports & Analytics"
      subtitle={`${savedCount} saved templates · ${scheduledCount} automated schedules · Real-time Agency Store metrics.`}
      className="mb-4"
      stats={[
        { label: "Saved Reports", value: savedCount, accent: "blue" },
        { label: "Scheduled Feeds", value: scheduledCount, accent: "mint" },
        { label: "Live Visits Tracked", value: state.visits.length, accent: "mint" },
      ]}
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-full px-3.5 py-2 text-slate-700 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-[#3F5BD9]" />
            <select className="bg-transparent border-none text-slate-800 text-xs focus:ring-0 cursor-pointer outline-none font-semibold">
              <option value="last30" className="text-slate-900">
                Last 30 Days
              </option>
              <option value="thisMonth" className="text-slate-900">
                This Month
              </option>
              <option value="thisQuarter" className="text-slate-900">
                This Quarter
              </option>
              <option value="ytd" className="text-slate-900">
                Year to Date
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportExecutiveCsv}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-[#6C88FF]/45 shadow-2xs px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#3F5BD9]" />
            Export CSV
          </button>

          {onBuildCustom && (
            <button
              type="button"
              onClick={onBuildCustom}
              className="hp-primary-btn inline-flex items-center gap-1.5 text-white px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-[#57EAB6]" />
              <span>Custom Builder</span>
            </button>
          )}
        </div>
      }
    />
  );
}
