"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  MapPin,
  Plus,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { CaregiverLayout } from "@/components/caregiver/CaregiverLayout";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { Avatar } from "@/components/ui/Avatar";
import {
  filterCaregiverAssignedVisits,
  resolveActiveCaregiver,
} from "@/lib/caregiver/caregiverScope";

type ScheduleTab = "week" | "open" | "availability" | "timeoff";

const WEEK_COLUMNS = [
  { day: "Mon", label: "Day -2", dateMatch: "Yesterday" },
  { day: "Tue", label: "Day -1", dateMatch: "Mon" },
  { day: "Wed", label: "Today", dateMatch: "Today", isToday: true },
  { day: "Thu", label: "Tomorrow", dateMatch: "Tomorrow" },
  { day: "Fri", label: "Upcoming", dateMatch: "Fri" },
  { day: "Sat", label: "Weekend", dateMatch: "Sat" },
  { day: "Sun", label: "Weekend", dateMatch: "Sun" },
];

export default function CaregiverSchedulePage() {
  const router = useRouter();
  const { currentUser } = useAuth();
  const {
    state,
    getClientById,
    assignShift,
    acceptBackfillOffer,
    triggerCallOff,
    saveCaregiverAvailability,
    submitCaregiverTimeOff,
  } = useAgencyStore();

  const activeCaregiver = useMemo(
    () => resolveActiveCaregiver(currentUser, state.caregivers),
    [currentUser, state.caregivers]
  );

  const [weekOffset, setWeekOffset] = useState(0);
  const [activeTab, setActiveTab] = useState<ScheduleTab>("week");
  const [availabilityDraft, setAvailabilityDraft] = useState<Record<string, boolean> | null>(null);

  const availability = availabilityDraft ?? state.caregiverAvailability;

  const [showCallOffModal, setShowCallOffModal] = useState(false);
  const [selectedCallOffVisitId, setSelectedCallOffVisitId] = useState<string>("");
  const [callOffReason, setCallOffReason] = useState("Illness / Unwell");

  const [showTimeOffModal, setShowTimeOffModal] = useState(false);
  const [startDate, setStartDate] = useState("2026-08-01");
  const [endDate, setEndDate] = useState("2026-08-03");
  const [toReason, setToReason] = useState("Personal / Family");

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const myAssignedVisits = useMemo(
    () =>
      filterCaregiverAssignedVisits(state.visits, activeCaregiver?.id).filter(
        (v) => v.status !== "Call-Off" && v.status !== "Unfilled"
      ),
    [state.visits, activeCaregiver?.id]
  );

  const openShiftVisits = useMemo(
    () =>
      state.visits.filter(
        (v) =>
          v.status === "Unfilled" ||
          v.status === "Call-Off" ||
          v.status === "Offer Sent"
      ),
    [state.visits]
  );

  const myTimeOffRequests = useMemo(
    () =>
      activeCaregiver
        ? state.caregiverTimeOff.filter((r) => r.caregiverId === activeCaregiver.id)
        : state.caregiverTimeOff,
    [state.caregiverTimeOff, activeCaregiver]
  );

  const activeCallOffVisitId = selectedCallOffVisitId || myAssignedVisits[0]?.id || "";

  const getWeekRangeLabel = (offset: number) => {
    if (offset === 0) return "Current Operational Week (Live Store)";
    if (offset > 0) return `Week +${offset} Ahead`;
    return `Week ${offset} Prior`;
  };

  const toggleAvailabilityCell = (key: string) => {
    setAvailabilityDraft((prev) => {
      const base = prev ?? state.caregiverAvailability;
      return { ...base, [key]: !base[key] };
    });
  };

  const handleSaveAvailability = () => {
    saveCaregiverAvailability(availability);
    setAvailabilityDraft(null);
    toast.success("Availability preferences saved & synced with Admin Scheduler");
  };

  const handleAcceptOpenShift = (visitId: string, status: string) => {
    if (!activeCaregiver) return;
    if (status === "Call-Off" || status === "Offer Sent") {
      acceptBackfillOffer(visitId, activeCaregiver.id);
    } else {
      assignShift(visitId, activeCaregiver.id);
    }
    toast.success("Open shift accepted! Added to your active dispatch schedule.");
  };

  const handleTimeOffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCaregiver) return;
    submitCaregiverTimeOff({
      caregiverId: activeCaregiver.id,
      startDate,
      endDate,
      reason: toReason,
    });
    setShowTimeOffModal(false);
    toast.success("Time-off request routed live to HR & Scheduler");
  };

  const handleCallOffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCallOffVisitId) return;
    triggerCallOff(activeCallOffVisitId, callOffReason);
    toast.warning("Call-off broadcast sent to Scheduler Backfill Queue");
    setShowCallOffModal(false);
  };

  return (
    <CaregiverLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white/85 backdrop-blur-xl p-5 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Schedule &amp; Shift Management</h1>
            <p className="text-xs text-gray-500 mt-1">
              Live shifts synced with Scheduler Dispatch, Backfill Board, and HR Time-Off Queue.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 p-1.5 rounded-xl text-xs font-semibold">
            {(
              [
                { id: "week", label: `My Week Grid (${myAssignedVisits.length})` },
                { id: "open", label: `Open Shifts (${openShiftVisits.length})` },
                { id: "availability", label: "Availability Editor" },
                { id: "timeoff", label: `Time-Off (${myTimeOffRequests.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[40px] px-3 py-2 rounded-lg transition-all cursor-pointer ${
                  activeTab === t.id
                    ? "bg-white text-gray-900 shadow-xs font-bold"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: WEEK CALENDAR GRID */}
        {activeTab === "week" && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setWeekOffset((prev) => prev - 1)}
                    aria-label="Previous week"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 hover:bg-gray-100 text-gray-600 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeekOffset((prev) => prev + 1)}
                    aria-label="Next week"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 hover:bg-gray-100 text-gray-600 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="text-base font-bold text-gray-900">
                  {getWeekRangeLabel(weekOffset)}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setShowCallOffModal(true)}
                disabled={myAssignedVisits.length === 0}
                className="min-h-[44px] px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl border border-rose-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                <span>Call-off / Can&apos;t Make Shift</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
              {WEEK_COLUMNS.map((col) => {
                const dayShifts = myAssignedVisits.filter(
                  (v) =>
                    v.visitDateLabel === col.dateMatch ||
                    v.visitDateLabel.toLowerCase().includes(col.day.toLowerCase())
                );
                return (
                  <div
                    key={col.day}
                    className="bg-white rounded-2xl border border-slate-200 p-3 min-h-[210px] flex flex-col space-y-2"
                  >
                    <div className="border-b border-gray-100 pb-2 text-center">
                      <span className="text-xs font-bold text-gray-500 uppercase">{col.day}</span>
                      <div
                        className={`text-xs ${
                          col.isToday ? "text-brand-teal font-bold" : "text-gray-700 font-semibold"
                        }`}
                      >
                        {col.label}
                      </div>
                    </div>

                    <div className="space-y-2 flex-1">
                      {dayShifts.length > 0 ? (
                        dayShifts.map((v) => {
                          const client = getClientById(v.clientId);
                          return (
                            <button
                              type="button"
                              key={v.id}
                              onClick={() => router.push("/caregiver/visits/active")}
                              className="w-full text-left p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-1 cursor-pointer hover:bg-blue-100 transition-colors"
                            >
                              <span className="font-bold text-blue-950 block truncate">
                                {client?.name ?? v.clientId}
                              </span>
                              <span className="text-[11px] font-mono text-blue-800 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-blue-600" /> {v.scheduledStart}
                              </span>
                              <span className="text-[10px] bg-white text-blue-700 px-1.5 py-0.5 rounded font-medium inline-block border border-blue-100">
                                {v.status}
                              </span>
                            </button>
                          );
                        })
                      ) : (
                        <div className="h-full flex items-center justify-center text-[11px] text-gray-400 italic">
                          No shifts
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: OPEN SHIFTS */}
        {activeTab === "open" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Available Open &amp; Backfill Shifts
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Live unfilled shifts &amp; call-off broadcasts from Scheduler Dispatch.
                </p>
              </div>
              <span className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full font-semibold">
                Instant Acceptance Enabled
              </span>
            </div>

            {openShiftVisits.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                All agency shifts are currently staffed.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {openShiftVisits.map((v) => {
                  const client = getClientById(v.clientId);
                  return (
                    <div
                      key={v.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <Avatar name={client?.name ?? "Client"} size="md" className="rounded-xl" />
                          <div>
                            <h4 className="font-bold text-sm text-gray-900">
                              {client?.name ?? v.clientId}
                            </h4>
                            <p className="text-xs text-gray-500 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-brand-teal" /> {v.region}
                            </p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-xl bg-gray-50 text-xs space-y-1 font-medium">
                          <div className="text-gray-800 font-bold">
                            {v.visitDateLabel} ({v.visitDate})
                          </div>
                          <div className="text-gray-600 flex items-center gap-1 font-mono">
                            <Clock className="w-3.5 h-3.5 text-blue-600" /> {v.scheduledStart} -{" "}
                            {v.scheduledEnd}
                          </div>
                        </div>

                        {v.status === "Call-Off" && (
                          <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-xs font-bold text-amber-900 flex items-center gap-1.5">
                            <DollarSign className="w-4 h-4 text-amber-600" /> Urgent Backfill (+$4/hr bonus)
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                        <div>
                          <span className="text-xs text-gray-400 font-medium block">Est. Hours</span>
                          <span className="text-sm font-bold text-gray-900">{v.scheduledHours} hrs</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAcceptOpenShift(v.id, v.status)}
                          className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Accept Shift
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: AVAILABILITY */}
        {activeTab === "availability" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Weekly Availability Hours Editor
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Persisted directly to Agency Store for Scheduler shift matching.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveAvailability}
                className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Save Availability
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
              {days.map((day) => (
                <div key={day} className="space-y-3">
                  <div className="text-center font-bold text-xs text-gray-700 uppercase pb-2 border-b border-gray-100">
                    {day}
                  </div>
                  {["morning", "afternoon"].map((period) => {
                    const key = `${day}-${period}`;
                    const isAvail = Boolean(availability[key]);
                    return (
                      <button
                        type="button"
                        key={key}
                        onClick={() => toggleAvailabilityCell(key)}
                        className={`w-full min-h-[68px] p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                          isAvail
                            ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                            : "bg-gray-50 border-gray-200 text-gray-400"
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          {period === "morning" ? "AM (8a-1p)" : "PM (1p-6p)"}
                        </span>
                        <span className="text-xs font-bold">
                          {isAvail ? "Available ✓" : "Unavailable"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: TIME-OFF */}
        {activeTab === "timeoff" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-900">Time-Off Requests</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Synchronized directly with HR Time-Off &amp; Scheduler conflict checks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTimeOffModal(true)}
                className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Request Time Off
              </button>
            </div>

            <div className="divide-y divide-gray-100">
              {myTimeOffRequests.map((req) => (
                <div
                  key={req.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-gray-900">
                      {req.startDate} to {req.endDate} — {req.reason}
                    </div>
                    <div className="text-gray-500 mt-0.5">
                      Submitted {req.submittedAt}
                      {req.reviewerNote ? ` • ${req.reviewerNote}` : ""}
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full font-bold self-start sm:self-center ${
                      req.status === "Approved"
                        ? "bg-emerald-100 text-emerald-800"
                        : req.status === "Denied"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Call-off Modal */}
      <AnimatePresence>
        {showCallOffModal && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-100 space-y-4"
            >
              <h3 className="text-lg font-bold text-gray-900">Broadcast Shift Call-Off</h3>
              <form onSubmit={handleCallOffSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Select Shift</label>
                  <select
                    value={activeCallOffVisitId}
                    onChange={(e) => setSelectedCallOffVisitId(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                  >
                    {myAssignedVisits.map((v) => (
                      <option key={v.id} value={v.id}>
                        {getClientById(v.clientId)?.name ?? v.clientId} • {v.visitDateLabel} (
                        {v.scheduledStart})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Reason</label>
                  <select
                    value={callOffReason}
                    onChange={(e) => setCallOffReason(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="Illness / Unwell">Illness / Unwell</option>
                    <option value="Family Emergency">Family Emergency</option>
                    <option value="Vehicle / Transit Issue">Vehicle / Transit Issue</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCallOffModal(false)}
                    className="min-h-[44px] px-4 py-2 bg-gray-100 rounded-xl font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 bg-rose-600 text-white rounded-xl font-bold cursor-pointer"
                  >
                    Notify Dispatch
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Time-off Modal */}
      <AnimatePresence>
        {showTimeOffModal && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-100 space-y-4"
            >
              <h3 className="text-lg font-bold text-gray-900">Request Time Off</h3>
              <form onSubmit={handleTimeOffSubmit} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-gray-700 block mb-1">Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                      className="w-full p-2.5 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-gray-700 block mb-1">End Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      required
                      className="w-full p-2.5 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Reason</label>
                  <input
                    type="text"
                    value={toReason}
                    onChange={(e) => setToReason(e.target.value)}
                    required
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowTimeOffModal(false)}
                    className="min-h-[44px] px-4 py-2 bg-gray-100 rounded-xl font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 bg-brand-teal text-white rounded-xl font-bold cursor-pointer"
                  >
                    Submit to HR
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </CaregiverLayout>
  );
}
