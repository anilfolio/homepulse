"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle,
  AlertTriangle,
  Clock,
  FileCheck2,
  MapPin,
  Activity,
  Pill,
  Camera,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { isVitalAbnormal } from "@/lib/clinical/clinicalScope";

export default function ClinicalVisitNotesPage() {
  const { state, getClientById, getCaregiverById, coSignVisitNote } = useAgencyStore();
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<"all" | "pending" | "exceptions" | "signed">("all");

  const noteVisits = useMemo(
    () =>
      state.visits.filter(
        (v) =>
          Boolean(v.visitNotes) ||
          Boolean(v.vitals?.bp || v.vitals?.hr || v.vitals?.temp || v.vitals?.pain) ||
          v.status === "Completed" ||
          v.status === "Incomplete"
      ),
    [state.visits]
  );

  const filteredNotes = useMemo(() => {
    if (tab === "signed") return noteVisits.filter((v) => Boolean(v.rnCoSignedBy));
    if (tab === "pending") return noteVisits.filter((v) => !v.rnCoSignedBy);
    if (tab === "exceptions") {
      return noteVisits.filter(
        (v) =>
          v.evvCompliance === "Exception" ||
          isVitalAbnormal(v.vitals, state.clinicalSettings).abnormal ||
          v.medications.some((m) => m.status === "declined")
      );
    }
    return noteVisits;
  }, [noteVisits, state.clinicalSettings, tab]);

  const signedCount = noteVisits.filter((v) => Boolean(v.rnCoSignedBy)).length;
  const exceptionCount = noteVisits.filter(
    (v) =>
      v.evvCompliance === "Exception" ||
      isVitalAbnormal(v.vitals, state.clinicalSettings).abnormal ||
      v.medications.some((m) => m.status === "declined")
  ).length;

  const handleAcknowledge = (visitId: string, clientName: string) => {
    coSignVisitNote(visitId, reviewDrafts[visitId]);
    toast.success(`Visit note for ${clientName} co-signed & persisted`);
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <PageHeroHeader
        eyebrow="Point-of-Care Documentation"
        title="Clinical Visit Notes Review"
        subtitle="Inspect caregiver shift narratives, vitals threshold alerts, MAR alerts, wound photos, and co-sign documentation."
        stats={[
          { label: "Submitted Notes", value: noteVisits.length, accent: "blue" },
          { label: "Awaiting Co-Sign", value: noteVisits.length - signedCount, accent: "amber" },
          { label: "Clinical / EVV Alerts", value: exceptionCount, accent: exceptionCount > 0 ? "rose" : "mint" },
          { label: "Co-Signed Total", value: signedCount, accent: "mint" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
            {(
              [
                { id: "all", label: "All Notes" },
                { id: "pending", label: "Needs Co-Sign" },
                { id: "exceptions", label: "Vitals / EVV Alerts" },
                { id: "signed", label: "Co-Signed" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  tab === t.id
                    ? "bg-white text-[#141D3C] shadow-xs border border-slate-200/80"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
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
          const isAcked = Boolean(visit.rnCoSignedBy);
          const vitalCheck = isVitalAbnormal(visit.vitals, state.clinicalSettings);
          const declinedMeds = visit.medications.filter((m) => m.status === "declined");
          const hasVitals = Boolean(
            visit.vitals?.bp || visit.vitals?.hr || visit.vitals?.temp || visit.vitals?.pain
          );

          return (
            <Card key={visit.id} className="p-5 border-slate-200/90">
              <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                <div className="flex-1 space-y-2.5 w-full">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200/80 text-[#3F5BD9] flex items-center justify-center font-bold text-sm shrink-0">
                      {(client?.name ?? "C").charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/clinical/patients/${visit.clientId}`}
                          className="font-bold text-slate-900 text-base hover:text-brand-teal transition-colors"
                        >
                          {client?.name ?? visit.clientId}
                        </Link>
                        <Badge variant={visit.status === "Completed" ? "success" : "info"}>
                          {visit.status}
                        </Badge>
                        {visit.evvCompliance === "Exception" && (
                          <Badge variant="warning">
                            <AlertTriangle className="w-3 h-3" /> {visit.exceptionCategory}
                          </Badge>
                        )}
                        {vitalCheck.abnormal && (
                          <Badge variant="error">
                            <Activity className="w-3 h-3" /> Critical Vitals
                          </Badge>
                        )}
                        {declinedMeds.length > 0 && (
                          <Badge variant="error">
                            <Pill className="w-3 h-3" /> {declinedMeds.length} Med Declined
                          </Badge>
                        )}
                        {Boolean(visit.photoCount) && (
                          <Badge variant={visit.hasSensitivePhotos ? "warning" : "info"}>
                            <Camera className="w-3 h-3" /> {visit.photoCount} Photo(s)
                            {visit.hasSensitivePhotos ? " • PHI Protected" : ""}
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

                  {hasVitals && (
                    <div className={`p-3 rounded-xl border text-xs flex flex-wrap gap-3 ${vitalCheck.abnormal ? "bg-rose-50/70 border-rose-200 text-rose-900" : "bg-indigo-50/60 border-indigo-200/80 text-slate-700"}`}>
                      {visit.vitals?.bp && <span className="font-semibold">BP: {visit.vitals.bp}</span>}
                      {visit.vitals?.hr && <span className="font-semibold">HR: {visit.vitals.hr} bpm</span>}
                      {visit.vitals?.temp && <span className="font-semibold">Temp: {visit.vitals.temp}°F</span>}
                      {visit.vitals?.pain && <span className="font-semibold">Pain: {visit.vitals.pain}</span>}
                      {vitalCheck.abnormal && (
                        <span className="text-rose-700 font-bold">({vitalCheck.reasons.join(" • ")})</span>
                      )}
                    </div>
                  )}

                  <div className="p-3.5 bg-slate-50/90 rounded-xl text-sm text-slate-700 italic border border-slate-200/70 leading-relaxed">
                    &ldquo;{visit.visitNotes || "Routine care plan ADL & IADL tasks verified cleanly during visit window."}&rdquo;
                  </div>

                  {!isAcked && (
                    <input
                      type="text"
                      value={reviewDrafts[visit.id] ?? ""}
                      onChange={(e) =>
                        setReviewDrafts((prev) => ({ ...prev, [visit.id]: e.target.value }))
                      }
                      placeholder="Optional RN clinical review addendum before co-sign..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal"
                    />
                  )}
                  {isAcked && visit.rnReviewNote && (
                    <p className="text-xs text-emerald-700 bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2">
                      <span className="font-semibold">RN Addendum:</span> {visit.rnReviewNote}
                    </p>
                  )}
                </div>

                {isAcked ? (
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0">
                    <FileCheck2 className="w-4 h-4" /> Co-Signed by {visit.rnCoSignedBy} ({visit.rnCoSignedAt})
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
