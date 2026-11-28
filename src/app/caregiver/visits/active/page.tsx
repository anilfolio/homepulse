"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  CheckCircle,
  Circle,
  Play,
  Square,
  FileSignature,
  Mic,
  AlertTriangle,
  WifiOff,
  RefreshCw,
  ShieldCheck,
  Clock,
  HeartPulse,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";
import { CaregiverLayout } from "@/components/caregiver/CaregiverLayout";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export default function ActiveVisitPage() {
  const {
    state,
    getClientById,
    clockInVisit,
    toggleVisitTask,
    applyVoiceNoteToVisit,
    clockOutVisit,
    queueOfflineEvvClock,
    syncOfflineEvvQueue,
  } = useAgencyStore();

  const [simulateOutOfRadius, setSimulateOutOfRadius] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [selectedVisitId, setSelectedVisitId] = useState<string>("");

  const candidateVisits = useMemo(
    () =>
      state.visits.filter(
        (v) => v.status === "In Progress" || v.status === "Scheduled" || v.status === "Completed"
      ),
    [state.visits]
  );

  const activeVisit = useMemo(() => {
    if (selectedVisitId) {
      return state.visits.find((v) => v.id === selectedVisitId) ?? candidateVisits[0] ?? state.visits[0];
    }
    return (
      state.visits.find((v) => v.visitDateLabel === "Today" && v.status === "In Progress") ||
      state.visits.find((v) => v.visitDateLabel === "Today" && v.status === "Scheduled") ||
      candidateVisits[0] ||
      state.visits[0]
    );
  }, [state.visits, candidateVisits, selectedVisitId]);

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

  const handleClockOut = async () => {
    if (!activeVisit) return;
    if (activeVisit.tasks.some((t) => !t.completed)) {
      toast.error("Please complete all tasks before clocking out (or use AI Voice Fill).");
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
        toast.info(
          `Offline Clock-Out signed (${rec.hmacSignature.slice(0, 18)}...). Ready to sync.`
        );
      }
      return;
    }

    clockOutVisit(activeVisit.id, {
      notes: activeVisit.visitNotes || "Completed scheduled care tasks safely.",
      signatureCaptured: true,
      mileage: 3.4,
    });
    toast.success("Clocked out! EVV, Billing Scrub & Payroll updated automatically.");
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
          No active visits available.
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
              <div className="flex items-center gap-2">
                <select
                  value={activeVisit.id}
                  onChange={(e) => setSelectedVisitId(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#57EAB6]/50"
                >
                  {candidateVisits.slice(0, 6).map((v) => (
                    <option key={v.id} value={v.id} className="text-slate-900">
                      {getClientById(v.clientId)?.name ?? v.clientId} ({v.scheduledStart})
                    </option>
                  ))}
                </select>
              </div>
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Primary Command Deck (70%) */}
            <div className="lg:col-span-8 space-y-5">
              {/* EVV Clock Control Deck */}
              <Card className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#6C88FF]" />
                      EVV Clock Telemetry &amp; Mode Controls
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Toggle offline cryptographic signing or test 100m geofence exception alerting.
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
                      className={`px-3.5 py-3 rounded-xl font-semibold cursor-pointer border text-left flex items-center justify-between transition-all ${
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
                      className={`px-3.5 py-3 rounded-xl font-semibold cursor-pointer border text-left flex items-center justify-between transition-all ${
                        offlineMode
                          ? "bg-[#141D3C] text-[#57EAB6] border-[#2A3B75]"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {offlineMode ? <WifiOff className="w-4 h-4 shrink-0" /> : <ShieldCheck className="w-4 h-4 text-[#6C88FF] shrink-0" />}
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
                    className="w-full py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-2xl font-bold text-base sm:text-lg hover:from-emerald-600 hover:to-emerald-700 transition-all flex justify-center items-center gap-2.5 shadow-[0_10px_30px_rgba(16,185,129,0.28)] cursor-pointer"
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
                      {activeVisit.evvCompliance === "Exception" && <AlertTriangle className="w-4 h-4 shrink-0" />}
                      <span>
                        {hasQueuedClockIn
                          ? "Clocked in Offline (HMAC-SHA256 Signed — awaiting sync)"
                          : `Clocked in at ${activeVisit.clockInTime} • Distance verified (${activeVisit.gpsDistanceMeters}m)`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClockOut}
                      className="w-full py-4 bg-gradient-to-r from-rose-500 to-red-600 text-white rounded-2xl font-bold text-base sm:text-lg hover:from-rose-600 hover:to-red-700 transition-all flex justify-center items-center gap-2.5 shadow-[0_10px_30px_rgba(239,68,68,0.28)] cursor-pointer"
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
                      {activeVisit.clockInTime ?? "Offline"} – {activeVisit.clockOutTime ?? "Pending Sync"} • Billing:{" "}
                      {activeVisit.billingStatus}
                    </div>
                  </div>
                )}
              </Card>

              {/* Interactive Care Plan Task Checklist */}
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
                      Synchronized directly with RN Care Plan version {client?.carePlanVersion ?? "1.0"}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      applyVoiceNoteToVisit(activeVisit.id, "routine_stable");
                      toast.success("AI Voice-to-Care-Note completed matching tasks & vitals.");
                    }}
                    className="hp-primary-btn text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" /> AI Voice Auto-Fill
                  </button>
                </div>

                <div className="space-y-2.5">
                  {activeVisit.tasks.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => toggleVisitTask(activeVisit.id, task.id)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                        task.completed
                          ? "bg-emerald-50/80 border-emerald-200"
                          : "bg-slate-50/80 border-slate-200/80 hover:bg-white hover:border-[#6C88FF]/40"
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
                    </div>
                  ))}
                </div>
              </Card>

              {activeVisit.visitNotes && (
                <Card className="p-5 text-xs text-slate-700 space-y-2 bg-gradient-to-br from-white to-slate-50">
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

            {/* Right Context Rail (30%) */}
            <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              {/* Cryptographic Offline Queue Vault */}
              <div className="hp-navy-command text-white rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#57EAB6] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> HMAC-SHA256 Vault
                  </span>
                  <span className="text-[11px] font-mono bg-white/10 px-2 py-0.5 rounded-md">
                    {pendingOfflineRecords.length} queued
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Offline clock punches are locally signed with WebCrypto HMAC-SHA256 to prevent timestamp tampering when cellular service drops.
                </p>
                {pendingOfflineRecords.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSyncOffline}
                    className="w-full py-2.5 rounded-xl bg-[#57EAB6] text-[#141D3C] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-95"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Sync Signed Records Now
                  </button>
                )}
              </div>

              {/* Client Clinical Brief */}
              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-rose-500" /> Client Safety &amp; Plan
                  </h3>
                  {client && (
                    <Link
                      href={`/patients/${client.id}`}
                      className="text-xs font-semibold text-[#3F5BD9] hover:underline flex items-center gap-0.5"
                    >
                      360 Chart <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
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
                    <span className="text-slate-500">Payer / Service</span>
                    <span className="font-semibold text-slate-800">{client?.payer ?? "Medicaid"}</span>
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
                    <div key={med.id} className="p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-100 text-xs">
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
    </CaregiverLayout>
  );
}
