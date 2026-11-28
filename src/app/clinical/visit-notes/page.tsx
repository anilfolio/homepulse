"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle, AlertTriangle, Clock, FileCheck2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export default function ClinicalVisitNotesPage() {
  const { state, getClientById, getCaregiverById, logAuditEvent } = useAgencyStore();
  const [acknowledgedIds, setAcknowledgedIds] = useState<Record<string, boolean>>({});
  const [tab, setTab] = useState<"all" | "pending" | "exceptions" | "signed">("all");

  const noteVisits = useMemo(
    () =>
      state.visits.filter(
        (v) =>
          Boolean(v.visitNotes) ||
          v.status === "Completed" ||
          v.status === "Incomplete"
      ),
    [state.visits]
  );

  const filteredNotes = useMemo(() => {
    if (tab === "signed") return noteVisits.filter((v) => acknowledgedIds[v.id]);
    if (tab === "pending") return noteVisits.filter((v) => !acknowledgedIds[v.id]);
    if (tab === "exceptions") return noteVisits.filter((v) => v.evvCompliance === "Exception");
    return noteVisits;
  }, [noteVisits, acknowledgedIds, tab]);

  const signedCount = noteVisits.filter((v) => acknowledgedIds[v.id]).length;
  const exceptionCount = noteVisits.filter((v) => v.evvCompliance === "Exception").length;

  const handleAcknowledge = (visitId: string, clientName: string) => {
    setAcknowledgedIds((prev) => ({ ...prev, [visitId]: true }));
    logAuditEvent({
      action: "UPDATE",
      resourceType: "Visit",
      resourceId: visitId,
      summary: `RN reviewed and co-signed caregiver point-of-care visit note for ${clientName}.`,
      status: "Success",
    });
    toast.success(`Visit note for ${clientName} co-signed & audited`);
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <PageHeroHeader
        eyebrow="Point-of-Care Documentation"
        title="Clinical Visit Notes Review"
        subtitle="Inspect caregiver shift narratives, EVV GPS accuracy, and sign off on completed clinical documentation."
        stats={[
          { label: "Submitted Notes", value: noteVisits.length, accent: "blue" },
          { label: "Awaiting Co-Sign", value: noteVisits.length - signedCount, accent: "amber" },
          { label: "EVV Exceptions", value: exceptionCount, accent: exceptionCount > 0 ? "rose" : "mint" },
          { label: "Co-Signed Today", value: signedCount, accent: "mint" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-1.5 bg-white/10 p-1 rounded-xl border border-white/15">
            {(
              [
                { id: "all", label: "All Notes" },
                { id: "pending", label: "Needs Co-Sign" },
                { id: "exceptions", label: "EVV Alerts" },
                { id: "signed", label: "Co-Signed" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  tab === t.id
                    ? "bg-white text-[#141D3C] shadow-xs"
                    : "text-slate-200 hover:text-white hover:bg-white/10"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="space-y-4">
        {filteredNotes.map((visit) => {
          const client = getClientById(visit.clientId);
          const caregiver = getCaregiverById(visit.caregiverId);
          const isAcked = Boolean(acknowledgedIds[visit.id]);

          return (
            <Card key={visit.id} className="p-5 border-slate-200/90">
              <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                <div className="flex-1 space-y-2.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200/80 text-[#3F5BD9] flex items-center justify-center font-bold text-sm shrink-0">
                      {(client?.name ?? "C").charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-slate-900 text-base">{client?.name ?? visit.clientId}</h3>
                        <Badge variant={visit.status === "Completed" ? "success" : "info"}>{visit.status}</Badge>
                        {visit.evvCompliance === "Exception" && (
                          <Badge variant="warning">
                            <AlertTriangle className="w-3 h-3" /> {visit.exceptionCategory}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-700">{caregiver?.name ?? "Unassigned Caregiver"}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" /> {visit.visitDateLabel} ({visit.scheduledStart} – {visit.scheduledEnd})
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" /> {visit.gpsDistanceMeters}m EVV
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 bg-slate-50/90 rounded-xl text-sm text-slate-700 italic border border-slate-200/70 leading-relaxed">
                    &ldquo;{visit.visitNotes || "Routine care plan ADL & IADL tasks verified cleanly during visit window."}&rdquo;
                  </div>
                </div>

                {isAcked ? (
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0">
                    <FileCheck2 className="w-4 h-4" /> RN Co-Signed
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAcknowledge(visit.id, client?.name ?? visit.clientId)}
                    className="hp-primary-btn text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Co-Sign Note
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
