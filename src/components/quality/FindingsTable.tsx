"use client";

import React, { useState } from "react";
import { Finding } from "./mockData";
import { AlertCircle, FileText, CalendarDays, CheckCircle2 } from "lucide-react";
import clsx from "clsx";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function FindingsTable() {
  const { state, resolveQaFinding } = useAgencyStore();
  const findings = state.qaFindings;
  const [findingToResolve, setFindingToResolve] = useState<Finding | null>(null);
  const [correctiveNote, setCorrectiveNote] = useState("");

  const getSeverityColor = (severity: Finding['severity']) => {
    switch (severity) {
      case "Critical": return "bg-red-500/10 text-red-500 border-red-500/20";
      case "Major": return "bg-orange-500/10 text-orange-500 border-orange-500/20";
      case "Minor": return "bg-amber-500/10 text-amber-500 border-amber-500/20";
    }
  };

  const getStatusColor = (status: Finding['status']) => {
    switch (status) {
      case "Open": return "bg-slate-500/10 text-text-primary border-slate-500/20";
      case "In Progress": return "bg-brand-teal/10 text-brand-teal border-brand-teal/20";
      case "Closed": return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
    }
  };

  return (
    <div className="bg-white backdrop-blur-xl rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)] hover:-translate-y-1 hover:shadow-[0_10px_40px_rgba(0,0,0,0.1)] hover:border-brand-teal/60 transition-all duration-300 relative overflow-hidden flex flex-col h-full">
      <div className="p-4 border-b border-border-subtle flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-brand-teal" />
          <h3 className="text-base font-medium text-text-primary">Findings & Corrective Actions</h3>
        </div>
      </div>
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead>
            <tr className="border-b border-border-subtle bg-slate-50/50">
              <th className="px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Description</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Severity</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Source Audit</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Owner</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Due Date</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {findings.map((finding) => (
              <tr key={finding.id} className="hover:bg-slate-50/30 transition-colors cursor-pointer group">
                <td className="px-4 py-3">
                  <div className="text-xs font-medium text-text-primary max-w-[300px] truncate">{finding.description}</div>
                  <div className="text-[10px] text-text-secondary mt-0.5">{finding.id}</div>
                </td>
                <td className="px-4 py-3">
                  <span className={clsx("px-2.5 py-1 text-xs font-medium rounded-full border border-slate-100 whitespace-nowrap", getSeverityColor(finding.severity))}>
                    {finding.severity}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 text-xs text-text-primary hover:text-brand-teal transition-colors">
                    <FileText className="w-3.5 h-3.5 opacity-70" />
                    {finding.sourceAuditType}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-text-primary whitespace-nowrap">{finding.owner}</span>
                </td>
                <td className="px-4 py-3">
                  <div className={clsx(
                    "flex items-center gap-2 text-xs whitespace-nowrap",
                    (finding.status !== "Closed" && new Date(finding.dueDate) < new Date('2026-07-16')) ? "text-red-400 font-medium" : "text-text-primary"
                  )}>
                    <CalendarDays className="w-3.5 h-3.5 opacity-70" />
                    {finding.dueDate}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className={clsx("px-2.5 py-1 text-xs font-medium rounded-full border border-slate-200 whitespace-nowrap", getStatusColor(finding.status))}>
                      {finding.status}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setFindingToResolve(finding);
                      }}
                      className="text-brand-teal opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-brand-teal/20 rounded">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {findings.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-text-secondary text-sm">
                  No open findings — great work
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={!!findingToResolve}
        onClose={() => setFindingToResolve(null)}
        title="Resolve Finding"
        description={`Are you sure you want to mark ${findingToResolve?.id} as resolved?`}
        footer={
          <>
            <button
              onClick={() => setFindingToResolve(null)}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (findingToResolve) {
                  resolveQaFinding(findingToResolve.id, "Closed", correctiveNote);
                  toast.success(`Finding ${findingToResolve.id} resolved & audited`);
                }
                setCorrectiveNote("");
                setFindingToResolve(null);
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-brand-teal hover:bg-brand-teal/90 rounded-xl transition-colors shadow-lg shadow-brand-teal/20"
            >
              Confirm Resolution
            </button>
          </>
        }
      >
        <div className="py-2 space-y-3">
          <p className="text-xs text-slate-600">
            This action will close the finding, log the corrective action note, and update live QA readiness.
          </p>
          <div className="bg-slate-50 px-4 py-3 rounded-xl border border-slate-100">
            <div className="font-semibold text-sm text-slate-900 mb-1">Finding Description:</div>
            <div className="text-xs text-slate-700">{findingToResolve?.description}</div>
          </div>
          <input
            type="text"
            value={correctiveNote}
            onChange={(e) => setCorrectiveNote(e.target.value)}
            placeholder="Corrective action verified (optional note)..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
        </div>
      </Modal>
    </div>
  );
}
