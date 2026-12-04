"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, AlertCircle, CheckCircle2, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { AgencySupervisoryVisit } from "@/types/agency";

const VISIT_TYPE_LABELS: Record<string, string> = {
  initial_30: "30-Day Initial",
  periodic_60: "60-Day Periodic",
  annual_unannounced: "Annual Unannounced",
  post_incident: "Post-Incident Audit",
};

export default function SupervisoryVisitsPage() {
  const { currentUser } = useAuth();
  const { state, completeSupervisoryVisit, scheduleSupervisoryVisit } = useAgencyStore();
  const [filter, setFilter] = useState<"all" | "overdue" | "due" | "completed">("all");

  // Schedule modal state
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [editingVisitId, setEditingVisitId] = useState<string | undefined>(undefined);
  const [schedClientId, setSchedClientId] = useState(() => state.clients[0]?.id ?? "");
  const [schedRn, setSchedRn] = useState(() => currentUser?.name || "Rachel Miller, RN");
  const [schedType, setSchedType] = useState<AgencySupervisoryVisit["visitType"]>("periodic_60");
  const [schedDate, setSchedDate] = useState(() => new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0]);

  // Complete & sign modal state
  const [completeTarget, setCompleteTarget] = useState<AgencySupervisoryVisit | null>(null);
  const [fieldNotes, setFieldNotes] = useState("");
  const [competencyScore, setCompetencyScore] = useState("96");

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

  const openScheduleModal = (existing?: AgencySupervisoryVisit) => {
    if (existing) {
      setEditingVisitId(existing.id);
      setSchedClientId(existing.clientId);
      setSchedRn(existing.assignedRn === "Unassigned" ? (currentUser?.name || "Rachel Miller, RN") : existing.assignedRn);
      setSchedType(existing.visitType);
      setSchedDate(new Date(existing.dueDate).toISOString().split("T")[0]);
    } else {
      setEditingVisitId(undefined);
      setSchedClientId(state.clients[0]?.id ?? "");
      setSchedRn(currentUser?.name || "Rachel Miller, RN");
      setSchedType("periodic_60");
      setSchedDate(new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0]);
    }
    setIsScheduleOpen(true);
  };

  const handleConfirmSchedule = () => {
    if (!schedClientId) {
      toast.error("Please select a client.");
      return;
    }
    scheduleSupervisoryVisit({
      visitId: editingVisitId,
      clientId: schedClientId,
      assignedRn: schedRn.trim() || "Rachel Miller, RN",
      visitType: schedType,
      dueDate: new Date(`${schedDate}T10:00:00`).toISOString(),
    });
    toast.success("Supervisory visit scheduled & audited.");
    setIsScheduleOpen(false);
  };

  const handleConfirmComplete = () => {
    if (!completeTarget) return;
    const scoreNum = Number(competencyScore);
    completeSupervisoryVisit(completeTarget.id, {
      fieldNotes: fieldNotes.trim() || "Caregiver ADL fidelity and client home safety verified.",
      competencyScore: Number.isFinite(scoreNum) ? Math.min(100, Math.max(50, scoreNum)) : 96,
    });
    toast.success(`Supervisory visit completed for ${completeTarget.clientName}`);
    setCompleteTarget(null);
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <PageHeroHeader
        eyebrow="State Survey Readiness"
        title="RN Supervisory Visits Tracker"
        subtitle="Schedule, assign, and complete mandatory 30/60/90-day clinical supervisory evaluations."
        stats={[
          { label: "Total Tracked", value: state.supervisoryVisits.length },
          { label: "Overdue Visits", value: overdueCount, accent: overdueCount > 0 ? "rose" : "mint" },
          { label: "Scheduled / Due", value: dueCount, accent: "amber" },
          { label: "On-Time Rate", value: `${compliancePct}%`, accent: "mint" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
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
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    filter === tab.id
                      ? "bg-white text-[#141D3C] shadow-xs border border-slate-200/80"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => openScheduleModal()}
              className="px-3.5 py-2 rounded-xl bg-brand-teal hover:bg-brand-teal/90 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Schedule Visit
            </button>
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
                const isPendingSched = visit.status === "pending_scheduling";
                return (
                  <tr key={visit.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4 font-semibold text-slate-900">{visit.assignedRn}</td>
                    <td className="px-5 py-4 font-medium text-slate-700">
                      <Link
                        href={`/clinical/patients/${visit.clientId}`}
                        className="hover:text-brand-teal transition-colors"
                      >
                        {visit.clientName}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant="brand">
                        {VISIT_TYPE_LABELS[visit.visitType] ?? visit.visitType}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-800 text-xs">
                        {new Date(visit.dueDate).toLocaleDateString("en-US")}
                      </div>
                      <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" /> {visit.location}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {isCompleted ? (
                        <div className="space-y-1">
                          <Badge variant="success">
                            <CheckCircle2 className="w-3 h-3" /> Compliant ({visit.competencyScore ?? 96}%)
                          </Badge>
                          {visit.fieldNotes && (
                            <p className="text-[11px] text-slate-500 max-w-xs truncate">{visit.fieldNotes}</p>
                          )}
                        </div>
                      ) : isOverdue ? (
                        <Badge variant="error">
                          <AlertCircle className="w-3 h-3" /> Overdue
                        </Badge>
                      ) : (
                        <Badge variant="warning">
                          <Calendar className="w-3 h-3" /> {isPendingSched ? "Needs Scheduling" : "Scheduled / Due"}
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {isCompleted ? (
                        <span className="text-xs text-emerald-600 font-semibold">
                          Verified {visit.completedAt ?? "Today"}
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          {isPendingSched && (
                            <button
                              type="button"
                              onClick={() => openScheduleModal(visit)}
                              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                            >
                              Assign RN &amp; Date
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setCompleteTarget(visit);
                              setFieldNotes("Caregiver followed transfer safety and infection control protocol.");
                              setCompetencyScore("96");
                            }}
                            className="hp-primary-btn text-white px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                          >
                            Evaluate &amp; Sign
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        title={editingVisitId ? "Assign & Schedule Supervisory Visit" : "Schedule New Supervisory Visit"}
        description="Assign inspecting RN, evaluation cycle, and target due date."
        footer={
          <div className="flex justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setIsScheduleOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSchedule}
              className="px-4 py-2 rounded-xl bg-brand-teal text-white text-xs font-semibold hover:bg-brand-teal/90"
            >
              Confirm Schedule
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Client</label>
            <select
              value={schedClientId}
              onChange={(e) => setSchedClientId(e.target.value)}
              disabled={Boolean(editingVisitId)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 bg-white"
            >
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.mrn})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Cycle Type</label>
              <select
                value={schedType}
                onChange={(e) => setSchedType(e.target.value as AgencySupervisoryVisit["visitType"])}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 bg-white"
              >
                <option value="initial_30">30-Day Initial</option>
                <option value="periodic_60">60-Day Periodic</option>
                <option value="annual_unannounced">Annual Unannounced</option>
                <option value="post_incident">Post-Incident Audit</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Due Date</label>
              <input
                type="date"
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 bg-white"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Assigned RN</label>
            <input
              type="text"
              value={schedRn}
              onChange={(e) => setSchedRn(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 bg-white"
            />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        title={completeTarget ? `Complete Supervisory Visit — ${completeTarget.clientName}` : "Complete Supervisory Visit"}
        description="Record caregiver field observation score and clinical supervisory notes."
        footer={
          <div className="flex justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => setCompleteTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmComplete}
              className="px-4 py-2 rounded-xl bg-brand-teal text-white text-xs font-semibold hover:bg-brand-teal/90"
            >
              Sign &amp; File Evaluation
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Caregiver Competency Score (%)</label>
            <input
              type="number"
              min={50}
              max={100}
              value={competencyScore}
              onChange={(e) => setCompetencyScore(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Field Supervisory Observation Note</label>
            <textarea
              rows={3}
              value={fieldNotes}
              onChange={(e) => setFieldNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
