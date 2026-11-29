"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Mic,
  PhoneOff,
  Send,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { CaregiverLayout } from "@/components/caregiver/CaregiverLayout";
import { ClockInOutCard } from "@/components/caregiver/ClockInOutCard";
import { TodayVisitsPanel } from "@/components/caregiver/TodayVisitsPanel";
import { VisitTaskChecklist } from "@/components/caregiver/VisitTaskChecklist";
import {
  EndVisitCompletionPayload,
  EndVisitModal,
} from "@/components/caregiver/EndVisitModal";
import { Visit } from "@/lib/caregiver/caregiverPortalData";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { resolveActiveCaregiver } from "@/lib/caregiver/caregiverScope";

export default function CaregiverTodayPage() {
  const { currentUser } = useAuth();
  const {
    state,
    getClientById,
    clockInVisit,
    toggleVisitTask,
    skipVisitTask,
    logVisitMedication,
    applyVoiceNoteToVisit,
    clockOutVisit,
    triggerCallOff,
    acceptBackfillOffer,
    reportCaregiverConditionChange,
    logAuditEvent,
  } = useAgencyStore();

  const activeCaregiver = useMemo(
    () => resolveActiveCaregiver(currentUser, state.caregivers),
    [currentUser, state.caregivers]
  );

  const [selectedVisitId, setSelectedVisitId] = useState<string>("visit-101");
  const [showEndModal, setShowEndModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [escalationType, setEscalationType] = useState<"condition_change" | "urgent_question">(
    "condition_change"
  );
  const [escalationNote, setEscalationNote] = useState("");

  // Strictly scoped to the logged-in caregiver's today visits
  const caregiverVisits: Visit[] = useMemo(() => {
    if (!activeCaregiver) return [];
    return state.visits
      .filter(
        (v) =>
          v.visitDateLabel === "Today" &&
          v.caregiverId === activeCaregiver.id &&
          v.status !== "Unfilled" &&
          v.status !== "Call-Off"
      )
      .map((v) => {
        const client = getClientById(v.clientId);
        return {
          id: v.id,
          clientId: v.clientId,
          clientName: client?.name ?? "Assigned Client",
          clientPhoto: "",
          address: client?.address ?? "Service Residence",
          cityStateZip: client?.cityStateZip ?? "Springfield, IL",
          phone: client?.phone ?? "(217) 555-0100",
          scheduledStartTime: v.scheduledStart,
          scheduledEndTime: v.scheduledEnd,
          status:
            v.status === "In Progress"
              ? "In Progress"
              : v.status === "Completed"
                ? "Completed"
                : "Scheduled",
          clockInTime: v.clockInTime ?? undefined,
          clockOutTime: v.clockOutTime ?? undefined,
          clockInMethod:
            v.evvMethod === "IVR"
              ? "ivr"
              : v.evvMethod === "Fixed"
                ? "fvv"
                : v.evvMethod === "Manual"
                  ? "manual"
                  : "gps",
          clientCoords: client?.coords ?? { lat: 39.7817, lng: -89.6501 },
          distanceFromClientMiles: Number((v.gpsDistanceMeters / 1609.34).toFixed(2)),
          travelTimeFromPreviousMin: 12,
          travelDistanceMiles: 3.4,
          tasks: v.tasks,
          medications: v.medications,
          visitNotes: v.visitNotes,
          mileageRecorded: v.mileageRecorded,
          syncedOffline: v.syncedOffline,
        };
      });
  }, [activeCaregiver, getClientById, state.visits]);

  const backfillOffers = useMemo(() => {
    if (!activeCaregiver) return [];
    return state.visits.filter(
      (v) =>
        v.status === "Call-Off" &&
        v.backfillOffers?.some(
          (o) => o.caregiverId === activeCaregiver.id && o.offerStatus === "Pending"
        )
    );
  }, [activeCaregiver, state.visits]);

  const activeVisit =
    caregiverVisits.find((v) => v.id === selectedVisitId) || caregiverVisits[0];

  const activeAgencyVisit = state.visits.find((v) => v.id === activeVisit?.id);
  const activeClient = activeVisit ? getClientById(activeVisit.clientId) : undefined;
  const isClockedIn = activeVisit?.status === "In Progress";

  const handleClockIn = (
    method: "gps" | "ivr" | "fvv",
    reason?: string,
    distanceMeters?: number
  ) => {
    if (!activeVisit) return;
    const resolvedMeters = distanceMeters ?? 18;
    clockInVisit(activeVisit.id, method, resolvedMeters, reason);
    if (method === "gps" && resolvedMeters > (state.caregiverPreferences.geofenceRadius || 100)) {
      toast.warning(`Clocked in with GPS variance (${resolvedMeters}m) — EVV exception flagged.`);
    } else {
      toast.success(`Clocked in for ${activeVisit.clientName} via ${method.toUpperCase()}.`);
    }
  };

  const handleCompleteVisit = (data: EndVisitCompletionPayload) => {
    if (!activeVisit) return;
    setShowEndModal(false);
    const hasSensitive = data.photos.some((p) => p.isSensitive);
    clockOutVisit(activeVisit.id, {
      notes: data.notes,
      signatureCaptured: Boolean(data.signatureUrl),
      unableToSignReason: data.unableToSignReason,
      mileage: data.mileage,
      vitals: data.vitals,
      photoCount: data.photos.length,
      hasSensitivePhotos: hasSensitive,
    });
    if (hasSensitive) {
      logAuditEvent({
        action: "CREATE",
        resourceType: "Compliance",
        resourceId: activeVisit.id,
        summary: `Uploaded ${data.photos.filter((p) => p.isSensitive).length} sensitive PHI visit photo(s) for supervisor audit.`,
        status: "Flagged",
      });
    }
    toast.success("Visit completed & synced to EVV, Billing & Patient Portal!");
  };

  const handleEscalateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVisit || !escalationNote.trim()) return;
    reportCaregiverConditionChange({
      clientId: activeVisit.clientId,
      clientName: activeVisit.clientName,
      whatChanged: escalationNote,
      type: escalationType,
    });
    setEscalationNote("");
    setShowEscalateModal(false);
    toast.warning("Clinical escalation sent directly to Supervising RN!");
  };

  const caregiverFirstName = activeCaregiver?.name.split(" ")[0] ?? "Caregiver";

  return (
    <CaregiverLayout
      isClockedIn={isClockedIn}
      activeClientName={activeVisit?.clientName ?? "No Active Shift"}
    >
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white/85 backdrop-blur-xl p-5 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)]">
          <div>
            <div className="flex items-center gap-2 text-brand-teal text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Caregiver Point-of-Care Desk
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mt-0.5">
              Welcome back, {caregiverFirstName}!
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              You have {caregiverVisits.length} visit(s) assigned today. Clock-outs sync live to EVV, Billing, Payroll &amp; Patient Portal.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-2 bg-slate-100 rounded-xl border border-slate-200 text-xs">
              <span className="text-gray-400 font-medium block">Today&apos;s Date</span>
              <span className="font-bold text-gray-800 flex items-center gap-1.5 mt-0.5">
                <Calendar className="w-3.5 h-3.5 text-brand-teal" /> Wednesday, Jul 22, 2026
              </span>
            </div>
          </div>
        </div>

        {/* Live Backfill Offers Banner */}
        {backfillOffers.length > 0 && activeCaregiver && (
          <div className="bg-gradient-to-r from-[#141D3C] to-[#1E2B58] text-white rounded-2xl p-4 border border-[#2A3B75] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#57EAB6]/15 text-[#57EAB6] flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#57EAB6]">
                  Urgent Shift Offer (Smart Backfill)
                </p>
                {backfillOffers.map((offerVisit) => {
                  const offerClient = getClientById(offerVisit.clientId);
                  return (
                    <p key={offerVisit.id} className="text-xs text-slate-200 mt-0.5">
                      {offerClient?.name} • {offerVisit.scheduledStart} – {offerVisit.scheduledEnd} (
                      {offerVisit.region})
                    </p>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const target = backfillOffers[0];
                acceptBackfillOffer(target.id, activeCaregiver.id);
                setSelectedVisitId(target.id);
                toast.success("Backfill offer accepted — shift added to Today's Visits!");
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#57EAB6] hover:bg-[#36D49D] text-[#141D3C] font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Accept Urgent Shift
            </button>
          </div>
        )}

        {activeVisit ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-6">
              <ClockInOutCard
                visit={activeVisit}
                clientMrn={activeClient?.mrn}
                fallRiskLevel={activeClient?.fallRiskLevel}
                isClockedIn={isClockedIn}
                onClockIn={handleClockIn}
                onClockOutClick={() => setShowEndModal(true)}
              />

              {/* Automation & Clinical Escalation Quick Controls */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#6C88FF]/10 text-[#6C88FF] flex items-center justify-center shrink-0">
                    <Mic className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      AI Voice Charting &amp; RN Clinical Escalation
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {activeAgencyVisit?.vitals
                        ? `Logged Vitals: BP ${activeAgencyVisit.vitals.bp} • HR ${activeAgencyVisit.vitals.hr}`
                        : "1-click voice chart, escalate condition change, or request call-off."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      applyVoiceNoteToVisit(activeVisit.id, "routine_stable");
                      toast.success("AI Voice Note applied — tasks & vitals updated.");
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#6C88FF] hover:bg-[#5371F3] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Voice Chart
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEscalateModal(true)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                    Escalate to RN
                  </button>
                  {activeVisit.status === "Scheduled" && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerCallOff(activeVisit.id, "Caregiver requested urgent schedule relief");
                        toast.warning("Call-off sent to Scheduler — backfill offers dispatched.");
                      }}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <PhoneOff className="w-3.5 h-3.5 text-amber-600" />
                      Call-Off
                    </button>
                  )}
                </div>
              </div>

              <VisitTaskChecklist
                clientName={activeVisit.clientName}
                tasks={activeVisit.tasks}
                medications={activeVisit.medications}
                onToggleTask={(taskId) => toggleVisitTask(activeVisit.id, taskId)}
                onSkipTaskReason={(taskId, reason) =>
                  skipVisitTask(activeVisit.id, taskId, reason)
                }
                onLogMedication={(medId, status) =>
                  logVisitMedication(activeVisit.id, medId, status)
                }
              />
            </div>

            <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
              <TodayVisitsPanel
                visits={caregiverVisits}
                activeVisitId={activeVisit.id}
                onSelectVisit={(id) => setSelectedVisitId(id)}
              />
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No scheduled visits in your today queue. Check Schedule → Open Shifts to claim shifts.
          </div>
        )}
      </div>

      {activeVisit && (
        <EndVisitModal
          isOpen={showEndModal}
          visit={activeVisit}
          onClose={() => setShowEndModal(false)}
          onComplete={handleCompleteVisit}
        />
      )}

      {/* Urgent RN Condition-Change Escalation Modal */}
      {showEscalateModal && activeVisit && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowEscalateModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                Escalate Condition Change to RN
              </h3>
              <button
                type="button"
                onClick={() => setShowEscalateModal(false)}
                aria-label="Close escalation modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleEscalateSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Client</label>
                <div className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900">
                  {activeVisit.clientName}
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Escalation Type</label>
                <select
                  value={escalationType}
                  onChange={(e) =>
                    setEscalationType(
                      e.target.value as "condition_change" | "urgent_question"
                    )
                  }
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium"
                >
                  <option value="condition_change">
                    Condition Change / Abnormal Vitals / Fall Risk
                  </option>
                  <option value="urgent_question">Urgent Clinical Question for RN</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Clinical Observation <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={escalationNote}
                  onChange={(e) => setEscalationNote(e.target.value)}
                  placeholder="Describe observed symptoms, vitals reading, or safety change..."
                  className="w-full p-3 border border-slate-200 rounded-xl resize-none"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" /> Dispatch to Supervising RN
              </button>
            </form>
          </div>
        </div>
      )}
    </CaregiverLayout>
  );
}
