"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, Clock, CheckCircle2, ChevronRight, User, Stethoscope } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { Modal } from "@/components/ui/Modal";
import { AgencyClinicalEscalation } from "@/types/agency";

const ACTION_OPTIONS = [
  "Notify PCP / Attending MD",
  "Schedule Urgent RN Supervisory Visit",
  "Update Fall Risk & Care Plan",
  "Counsel Caregiver & Continue Monitoring",
  "Resolved — Condition Stabilized",
] as const;

export function ClinicalEscalationQueue() {
  const { state, triageClinicalEscalation } = useAgencyStore();
  const [nowMs] = useState(() => Date.now());
  const [triageTarget, setTriageTarget] = useState<AgencyClinicalEscalation | null>(null);
  const [sbarNote, setSbarNote] = useState("");
  const [actionTaken, setActionTaken] = useState<string>(ACTION_OPTIONS[0]);
  const [scheduleSupVisit, setScheduleSupVisit] = useState(false);

  const items = state.clinicalEscalations.filter((e) => e.status !== "resolved");

  const openTriageModal = (esc: AgencyClinicalEscalation) => {
    setTriageTarget(esc);
    setSbarNote(
      esc.sbarNote ||
        `RN reviewed report for ${esc.clientName}: ${esc.whatChanged}`
    );
    setActionTaken(esc.actionTaken || ACTION_OPTIONS[0]);
    setScheduleSupVisit(false);
  };

  const handleSubmitTriage = (status: "triaging" | "md_notified" | "resolved") => {
    if (!triageTarget) return;
    if (!sbarNote.trim()) {
      toast.error("Please record a brief clinical SBAR assessment note.");
      return;
    }
    triageClinicalEscalation({
      escalationId: triageTarget.id,
      status,
      sbarNote: sbarNote.trim(),
      actionTaken,
      scheduleSupVisit,
    });
    toast.success(
      status === "resolved"
        ? `Escalation resolved & audited for ${triageTarget.clientName}`
        : `SBAR triage saved (${actionTaken})`
    );
    setTriageTarget(null);
  };

  const getUrgencyLevel = (timeReported: string) => {
    const hours = (nowMs - new Date(timeReported).getTime()) / (1000 * 60 * 60);
    if (hours > 2) return "critical";
    if (hours > 1) return "warning";
    return "normal";
  };

  const getUrgencyStyles = (level: string) => {
    switch (level) {
      case "critical":
        return "bg-rose-50 border-rose-200";
      case "warning":
        return "bg-amber-50 border-amber-200";
      default:
        return "bg-white border-slate-200 hover:border-slate-300";
    }
  };

  const getUrgencyTextStyles = (level: string) => {
    switch (level) {
      case "critical":
        return "text-rose-700";
      case "warning":
        return "text-amber-700";
      default:
        return "text-slate-500";
    }
  };

  return (
    <div className="bg-white backdrop-blur-xl rounded-2xl p-4 border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)] hover:-translate-y-1 hover:shadow-[0_10px_40px_rgba(0,0,0,0.1)] hover:border-brand-teal/60 transition-all duration-300 relative overflow-hidden flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-3 bg-rose-500/10 rounded-xl text-rose-500">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-medium text-text-primary">Clinical Escalation Queue</h3>
            <p className="text-xs font-normal text-text-secondary mt-0.5">
              Condition changes, abnormal EVV vitals, and SBAR RN triage
            </p>
          </div>
        </div>
        <div className="bg-rose-500/10 text-rose-500 font-normal text-xs px-2.5 py-1 rounded-full border border-rose-500/20">
          {items.length} Pending
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar min-h-0 -mx-4 sm:-mx-5 px-4 sm:px-5">
        <AnimatePresence mode="popLayout">
          {items.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-40 text-slate-400"
            >
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-2" />
              <p className="text-sm font-medium text-slate-500">No pending escalations.</p>
              <p className="text-xs">Great work keeping the queue clear.</p>
            </motion.div>
          ) : (
            items.map((item) => {
              const urgency = getUrgencyLevel(item.timeReported);
              const isCritical = urgency === "critical";

              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, x: -20, scale: 0.95 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                  className={clsx(
                    "p-2 py-3 sm:p-3 rounded-xl border transition-all duration-300 relative overflow-hidden group",
                    getUrgencyStyles(urgency)
                  )}
                >
                  {isCritical && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-rose-500 animate-pulse" />
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 ml-1">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <Link
                          href={`/clinical/patients/${item.clientId}`}
                          className="font-bold text-sm text-slate-900 hover:text-brand-teal transition-colors"
                        >
                          {item.clientName}
                        </Link>
                        <span className="text-slate-300 text-xs">•</span>
                        <div className={clsx("flex items-center gap-1 text-[11px] font-medium", getUrgencyTextStyles(urgency))}>
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {new Date(item.timeReported).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        {item.status && item.status !== "open" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-700 border border-indigo-200 uppercase">
                            {item.status === "md_notified" ? "MD Notified" : "Triaging"}
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-700 leading-snug mb-2 font-normal">
                        {item.whatChanged}
                      </div>

                      {item.sbarNote && (
                        <div className="text-[11px] text-indigo-800 bg-indigo-50/90 border border-indigo-200/80 rounded-lg px-2.5 py-1.5 mb-2">
                          <span className="font-semibold">RN SBAR ({item.triagedAt ?? "Logged"}):</span> {item.sbarNote}
                          {item.actionTaken ? ` • Action: ${item.actionTaken}` : ""}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <div className="p-1 rounded bg-slate-100 flex items-center justify-center">
                          <User className="w-3 h-3 text-slate-400" />
                        </div>
                        <span className="font-medium text-slate-700">{item.reporter}</span>
                        <span className="text-slate-400">({item.reporterRole})</span>
                        <span className="px-1.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-medium text-slate-500 ml-1">
                          {item.type.replace("_", " ")}
                        </span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center gap-2 sm:mt-0 mt-2 shrink-0 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => openTriageModal(item)}
                        className="flex-1 sm:flex-none w-full sm:w-auto px-4 py-2 bg-brand-teal text-white border border-brand-teal/20 rounded-full text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer hover:bg-brand-teal/90 shadow-[0_6px_32px_rgba(0,0,0,0.06)] shadow-brand-teal/20"
                      >
                        <Stethoscope className="w-4 h-4" />
                        <span>Triage / SBAR</span>
                      </button>

                      <Link
                        href={`/clinical/patients/${item.clientId}`}
                        className="flex-1 sm:flex-none w-full sm:w-auto px-4 py-2 bg-white text-text-primary border border-slate-200 rounded-full text-xs font-medium transition-colors flex items-center justify-center gap-1.5 hover:bg-slate-50 shadow-[0_6px_32px_rgba(0,0,0,0.06)]"
                      >
                        <span>Review Chart</span>
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      <Modal
        isOpen={Boolean(triageTarget)}
        onClose={() => setTriageTarget(null)}
        title={triageTarget ? `RN SBAR Triage — ${triageTarget.clientName}` : "RN SBAR Triage"}
        description="Document clinical assessment, provider notification, and optional urgent supervisory follow-up."
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => handleSubmitTriage("md_notified")}
              className="px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
            >
              Save &amp; Mark MD Notified
            </button>
            <button
              type="button"
              onClick={() => handleSubmitTriage("resolved")}
              className="px-4 py-2 rounded-xl bg-brand-teal text-white text-xs font-semibold hover:bg-brand-teal/90 cursor-pointer"
            >
              Resolve Escalation
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-xs text-rose-900">
            <span className="font-bold block mb-0.5">Reported Change:</span>
            {triageTarget?.whatChanged}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Clinical Intervention / Action Taken</label>
            <select
              value={actionTaken}
              onChange={(e) => setActionTaken(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal"
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">SBAR Nursing Assessment Note</label>
            <textarea
              rows={3}
              value={sbarNote}
              onChange={(e) => setSbarNote(e.target.value)}
              placeholder="Situation, Background, Assessment, Recommendation..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={scheduleSupVisit}
              onChange={(e) => setScheduleSupVisit(e.target.checked)}
              className="w-4 h-4 accent-brand-teal rounded"
            />
            <span>Auto-schedule an urgent post-incident RN Supervisory Visit within 24 hours</span>
          </label>
        </div>
      </Modal>
    </div>
  );
}
