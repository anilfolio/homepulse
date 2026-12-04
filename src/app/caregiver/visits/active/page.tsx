"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Circle,
  Clock,
  Eye,
  EyeOff,
  FileSignature,
  HeartPulse,
  MapPin,
  Mic,
  Navigation,
  Play,
  RefreshCw,
  ShieldCheck,
  Square,
  WifiOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { CaregiverLayout } from "@/components/caregiver/CaregiverLayout";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import {
  EndVisitCompletionPayload,
  EndVisitModal,
} from "@/components/caregiver/EndVisitModal";
import { Visit } from "@/lib/caregiver/caregiverPortalData";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import {
  filterCaregiverAssignedVisits,
  maskCaregiverPhone,
  resolveActiveCaregiver,
} from "@/lib/caregiver/caregiverScope";

export default function ActiveVisitPage() {
  const { currentUser } = useAuth();
  const {
    state,
    getClientById,
    clockInVisit,
    toggleVisitTask,
    applyVoiceNoteToVisit,
    clockOutVisit,
    queueOfflineEvvClock,
    syncOfflineEvvQueue,
    logAuditEvent,
  } = useAgencyStore();

  const activeCaregiver = useMemo(
    () => resolveActiveCaregiver(currentUser, state.caregivers),
    [currentUser, state.caregivers]
  );

  const [simulateOutOfRadius, setSimulateOutOfRadius] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [selectedVisitId, setSelectedVisitId] = useState<string>("");
  const [showEndModal, setShowEndModal] = useState(false);
  const [showBriefModal, setShowBriefModal] = useState(false);
  const [showPhone, setShowPhone] = useState(false);

  const candidateVisits = useMemo(
    () =>
      filterCaregiverAssignedVisits(state.visits, activeCaregiver?.id).filter(
        (v) => v.status === "In Progress" || v.status === "Scheduled" || v.status === "Completed"
      ),
    [state.visits, activeCaregiver?.id]
  );

  const activeVisit = useMemo(() => {
    if (selectedVisitId) {
      return candidateVisits.find((v) => v.id === selectedVisitId) ?? candidateVisits[0];
    }
    return (
      candidateVisits.find((v) => v.visitDateLabel === "Today" && v.status === "In Progress") ||
      candidateVisits.find((v) => v.visitDateLabel === "Today" && v.status === "Scheduled") ||
      candidateVisits[0]
    );
  }, [candidateVisits, selectedVisitId]);

  const client = activeVisit ? getClientById(activeVisit.clientId) : undefined;
  const pendingOfflineRecords = state.offlineEvvQueue.filter((r) => !r.synced);
  const hasQueuedClockIn = pendingOfflineRecords.some(
    (r) => r.visitId === activeVisit?.id && r.actionType === "CLOCK_IN"
  );
  const hasQueuedClockOut = pendingOfflineRecords.some(
    (r) => r.visitId === activeVisit?.id && r.actionType === "CLOCK_OUT"
  );

  const hasClockedIn =
    activeVisit?.status === "In Progress" ||
    activeVisit?.status === "Completed" ||
    hasQueuedClockIn;
  const hasClockedOut = activeVisit?.status === "Completed" || hasQueuedClockOut;

  const modalVisitModel: Visit | null = activeVisit
    ? {
        id: activeVisit.id,
        clientId: activeVisit.clientId,
        clientName: client?.name ?? "Assigned Client",
        clientPhoto: "",
        address: client?.address ?? "Service Residence",
        cityStateZip: client?.cityStateZip ?? "Springfield, IL",
        phone: client?.phone ?? "(217) 555-0100",
        scheduledStartTime: activeVisit.scheduledStart,
        scheduledEndTime: activeVisit.scheduledEnd,
        status:
          activeVisit.status === "In Progress"
            ? "In Progress"
            : activeVisit.status === "Completed"
              ? "Completed"
              : "Scheduled",
        clientCoords: client?.coords ?? { lat: 39.7817, lng: -89.6501 },
        distanceFromClientMiles: Number((activeVisit.gpsDistanceMeters / 1609.34).toFixed(2)),
        travelDistanceMiles: 3.4,
        tasks: activeVisit.tasks,
        medications: activeVisit.medications,
        visitNotes: activeVisit.visitNotes,
      }
    : null;

  const handleClockIn = async () => {
    if (!activeVisit) return;
    const meters = simulateOutOfRadius ? 195 : 22;

    if (offlineMode) {
      const rec = await queueOfflineEvvClock({
        visitId: activeVisit.id,
        actionType: "CLOCK_IN",
        method: "gps",
        gpsDistanceMeters: meters,
      });
      if (rec) {
        toast.info(
          `Offline Clock-In cached with HMAC (${rec.hmacSignature.slice(0, 18)}...). Sync when online.`
        );
      }
      return;
    }

    clockInVisit(activeVisit.id, "gps", meters);
    if (simulateOutOfRadius) {
      toast.warning(`Clocked in at ${meters}m — Geofence exception flagged for EVV review.`);
    } else {
      toast.success("Clocked in successfully. GPS verified (<100m).");
    }
  };

  const handleTriggerClockOut = async () => {
    if (!activeVisit) return;
    if (activeVisit.tasks.some((t) => !t.completed && !t.skipped)) {
      toast.error("Complete or mark skipped reason for all tasks before clocking out.");
      return;
    }

    if (offlineMode) {
      const rec = await queueOfflineEvvClock({
        visitId: activeVisit.id,
        actionType: "CLOCK_OUT",
        method: "gps",
        gpsDistanceMeters: simulateOutOfRadius ? 195 : 22,
        notes: activeVisit.visitNotes || "Completed scheduled care tasks safely (Offline Mode).",
        signatureCaptured: true,
        mileage: 3.4,
      });
      if (rec) {
        toast.info(`Offline Clock-Out signed (${rec.hmacSignature.slice(0, 18)}...). Ready to sync.`);
      }
      return;
    }

    setShowEndModal(true);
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
    toast.success("Clocked out! EVV, Billing Scrub & Patient Portal updated.");
  };

  const handleSyncOffline = () => {
    const count = syncOfflineEvvQueue();
    if (count > 0) {
      setOfflineMode(false);
      toast.success(`Synced ${count} HMAC-signed EVV record(s) to Agency Store.`);
    }
  };

  const tasksDone = activeVisit ? activeVisit.tasks.filter((t) => t.completed).length : 0;
  const tasksTotal = activeVisit ? activeVisit.tasks.length : 0;

  return (
    <CaregiverLayout
      isClockedIn={hasClockedIn && !hasClockedOut}
      activeClientName={client?.name ?? "Assigned Client"}
      pendingSyncCount={pendingOfflineRecords.length}
    >
      {!activeVisit ? (
        <div className="max-w-3xl mx-auto p-8 text-center text-sm text-slate-500">
          No assigned visits available. Claim an open shift in Schedule.
        </div>
      ) : (
        <div className="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-500">
          <PageHeroHeader
            eyebrow="21st Century Cures Act • Point-of-Care EVV"
            title={client?.name ?? "Active Client Visit"}
            subtitle={`${client?.address ?? "Service Residence"}, ${client?.cityStateZip ?? ""} • ${activeVisit.scheduledStart} – ${activeVisit.scheduledEnd}`}
            stats={[
              {
                label: "EVV Status",
                value: hasQueuedClockOut
                  ? "Queued Sync"
                  : hasClockedOut
                    ? "Completed"
                    : hasClockedIn
                      ? "Clocked In"
                      : "Scheduled",
                accent: hasClockedOut || hasClockedIn ? "mint" : "blue",
              },
              {
                label: "GPS Geofence",
                value: `${simulateOutOfRadius ? 195 : activeVisit.gpsDistanceMeters || 22}m`,
                accent: simulateOutOfRadius ? "amber" : "mint",
              },
              {
                label: "Care Plan Tasks",
                value: `${tasksDone} / ${tasksTotal}`,
                accent: tasksDone === tasksTotal && tasksTotal > 0 ? "mint" : "blue",
              },
              {
                label: "Offline HMAC Queue",
                value: pendingOfflineRecords.length,
                accent: pendingOfflineRecords.length > 0 ? "amber" : "mint",
              },
            ]}
            actions={
              <select
                value={activeVisit.id}
                onChange={(e) => setSelectedVisitId(e.target.value)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 shadow-2xs hover:border-[#6C88FF]/50 focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/30 cursor-pointer"
              >
                {candidateVisits.map((v) => (
                  <option key={v.id} value={v.id} className="text-slate-900">
                    {getClientById(v.clientId)?.name ?? v.clientId} ({v.visitDateLabel} •{" "}
                    {v.scheduledStart})
                  </option>
                ))}
              </select>
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-5">
              <Card className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#6C88FF]" />
                      EVV Clock Telemetry &amp; Mode Controls
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Toggle offline HMAC-SHA256 signing or simulate 100m geofence exception alerting.
                    </p>
                  </div>
                  <Badge variant={activeVisit.evvCompliance === "Exception" ? "warning" : "success"}>
                    {activeVisit.evvCompliance}
                  </Badge>
                </div>

                {!hasClockedOut && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setSimulateOutOfRadius((prev) => !prev)}
                      className={`min-h-[44px] px-3.5 py-3 rounded-xl font-semibold cursor-pointer border text-left flex items-center justify-between ${
                        simulateOutOfRadius
                          ? "bg-amber-50 text-amber-800 border-amber-300"
                          : "bg-emerald-50 text-emerald-800 border-emerald-300"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 shrink-0" />
                        {simulateOutOfRadius ? "Simulated Off-Site (195m)" : "Simulated On-Site (22m)"}
                      </span>
                      <span className="text-[10px] font-bold uppercase opacity-80">Toggle</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOfflineMode((prev) => !prev)}
                      className={`min-h-[44px] px-3.5 py-3 rounded-xl font-semibold cursor-pointer border text-left flex items-center justify-between ${
                        offlineMode
                          ? "bg-[#141D3C] text-[#57EAB6] border-[#2A3B75]"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {offlineMode ? (
                          <WifiOff className="w-4 h-4 shrink-0" />
                        ) : (
                          <ShieldCheck className="w-4 h-4 text-[#6C88FF] shrink-0" />
                        )}
                        {offlineMode ? "Offline HMAC Queue ON" : "Online Real-Time EVV"}
                      </span>
                      <span className="text-[10px] font-bold uppercase opacity-80">Switch</span>
                    </button>
                  </div>
                )}

                {!hasClockedIn ? (
                  <button
                    type="button"
                    onClick={handleClockIn}
                    className="w-full py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-2xl font-bold text-base hover:from-emerald-600 hover:to-emerald-700 flex justify-center items-center gap-2.5 shadow-lg cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    {offlineMode ? "Offline HMAC Clock In" : "Verify GPS & Clock In"}
                  </button>
                ) : !hasClockedOut ? (
                  <div className="space-y-3">
                    <div
                      className={`text-sm font-semibold p-3 rounded-xl border flex items-center justify-center gap-2 ${
                        activeVisit.evvCompliance === "Exception"
                          ? "text-amber-800 bg-amber-50 border-amber-200"
                          : "text-emerald-700 bg-emerald-50 border-emerald-200"
                      }`}
                    >
                      {activeVisit.evvCompliance === "Exception" && (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {hasQueuedClockIn
                          ? "Clocked in Offline (HMAC-SHA256 Signed — awaiting sync)"
                          : `Clocked in at ${activeVisit.clockInTime} • Distance verified (${activeVisit.gpsDistanceMeters}m)`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleTriggerClockOut}
                      className="w-full py-4 bg-gradient-to-r from-rose-500 to-red-600 text-white rounded-2xl font-bold text-base hover:from-rose-600 hover:to-red-700 flex justify-center items-center gap-2.5 shadow-lg cursor-pointer"
                    >
                      <Square className="w-5 h-5 fill-current" />
                      {offlineMode ? "Offline HMAC Clock Out" : "Complete Visit & Clock Out"}
                    </button>
                  </div>
                ) : (
                  <div className="text-sm font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-center">
                    {hasQueuedClockOut
                      ? "Visit Clock-Out Signed Offline (Pending Sync)"
                      : `Visit Completed & Reconciled (${activeVisit.evvCompliance})`}
                    <div className="text-xs font-medium text-emerald-700 mt-1">
                      {activeVisit.clockInTime ?? "Offline"} –{" "}
                      {activeVisit.clockOutTime ?? "Pending Sync"} • Billing: {activeVisit.billingStatus}
                    </div>
                  </div>
                )}
              </Card>

              <Card
                className={`p-5 sm:p-6 ${
                  !hasClockedIn || hasClockedOut ? "opacity-60 pointer-events-none" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">
                      Care Plan ADL &amp; Safety Checklist ({tasksDone}/{tasksTotal})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Synchronized with RN Care Plan version {client?.carePlanVersion ?? "2.1"}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      applyVoiceNoteToVisit(activeVisit.id, "routine_stable");
                      toast.success("AI Voice-to-Care-Note completed matching tasks & vitals.");
                    }}
                    className="min-h-[44px] hp-primary-btn text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" /> AI Voice Auto-Fill
                  </button>
                </div>

                <div className="space-y-2.5">
                  {activeVisit.tasks.map((task) => (
                    <button
                      type="button"
                      key={task.id}
                      onClick={() => toggleVisitTask(activeVisit.id, task.id)}
                      className={`w-full min-h-[44px] text-left flex items-center justify-between gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                        task.completed
                          ? "bg-emerald-50/80 border-emerald-200"
                          : "bg-slate-50/80 border-slate-200/80 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {task.completed ? (
                          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-300 shrink-0" />
                        )}
                        <span
                          className={`text-sm font-semibold ${
                            task.completed ? "text-emerald-800 line-through" : "text-slate-800"
                          }`}
                        >
                          {task.title}
                        </span>
                      </div>
                      <Badge variant={task.completed ? "success" : "neutral"}>{task.category}</Badge>
                    </button>
                  ))}
                </div>
              </Card>

              {activeVisit.visitNotes && (
                <Card className="p-5 text-xs text-slate-700 space-y-2">
                  <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <FileSignature className="w-4 h-4 text-[#6C88FF]" /> Visit Documentation &amp; Vitals
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">{activeVisit.visitNotes}</p>
                  {activeVisit.vitals && (
                    <div className="pt-2 flex flex-wrap gap-2">
                      <Badge variant="success">BP {activeVisit.vitals.bp}</Badge>
                      <Badge variant="info">HR {activeVisit.vitals.hr}</Badge>
                      <Badge variant="brand">Temp {activeVisit.vitals.temp}</Badge>
                    </div>
                  )}
                </Card>
              )}
            </div>

            <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              <div className="hp-light-hero rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> HMAC-SHA256 Vault
                  </span>
                  <span className="text-[11px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md font-semibold">
                    {pendingOfflineRecords.length} queued
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Offline clock punches are locally signed with WebCrypto HMAC-SHA256 when cellular service drops.
                </p>
                {pendingOfflineRecords.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSyncOffline}
                    className="w-full min-h-[44px] py-2.5 rounded-xl hp-primary-btn text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#57EAB6]" /> Sync Signed Records Now
                  </button>
                )}
              </div>

              {/* Scoped Client Safety Brief (replaces /patients/[id] leak) */}
              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-rose-500" /> Client Safety Brief
                  </h3>
                  {client && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowBriefModal(true);
                        logAuditEvent({
                          action: "VIEW_PHI",
                          resourceType: "Client",
                          resourceId: client.id,
                          summary: `Caregiver opened scoped safety brief for ${client.id}.`,
                        });
                      }}
                      className="text-xs font-semibold text-[#3F5BD9] hover:underline cursor-pointer"
                    >
                      Care Goals &amp; Brief
                    </button>
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fall Risk</span>
                    <Badge variant={client?.fallRiskLevel === "High" ? "error" : "success"}>
                      {client?.fallRiskLevel ?? "Medium"} Risk
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Service</span>
                    <span className="font-semibold text-slate-800">{client?.serviceName ?? "Personal Care"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">EVV Window</span>
                    <span className="font-semibold text-slate-800">
                      {activeVisit.scheduledStart} – {activeVisit.scheduledEnd}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Medication Reminders ({activeVisit.medications.length})
                  </div>
                  {activeVisit.medications.map((med) => (
                    <div
                      key={med.id}
                      className="p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-100 text-xs"
                    >
                      <div className="font-semibold text-slate-900">
                        {med.medicationName} ({med.dosage})
                      </div>
                      <div className="text-slate-500">{med.scheduleTime}</div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}

      {modalVisitModel && (
        <EndVisitModal
          isOpen={showEndModal}
          visit={modalVisitModel}
          onClose={() => setShowEndModal(false)}
          onComplete={handleCompleteVisit}
        />
      )}

      {/* Scoped Client Safety Brief Modal */}
      {showBriefModal && client && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowBriefModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{client.name}</h3>
                <p className="text-slate-500">
                  {client.mrn} • {client.serviceName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBriefModal(false)}
                aria-label="Close safety brief"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Phone:</span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">
                    {showPhone ? client.phone : maskCaregiverPhone(client.phone)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPhone((p) => !p)}
                    className="text-brand-teal font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {showPhone ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {showPhone ? "Hide" : "Reveal"}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Address:</span>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${client.address}, ${client.cityStateZip}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand-teal hover:underline inline-flex items-center gap-1"
                >
                  <Navigation className="w-3 h-3" /> {client.address}
                </a>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="font-bold text-slate-700 uppercase">Active Care Plan Goals</div>
              <ul className="space-y-1 text-slate-700">
                {(client.carePlanGoals ?? [
                  "Safe ambulation & fall-free home environment",
                  "Medication reminders & daily hydration",
                ]).map((g, idx) => (
                  <li key={idx}>• {g}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </CaregiverLayout>
  );
}
