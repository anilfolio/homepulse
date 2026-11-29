"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Heart,
  MessageSquare,
  Video,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { AgencyShiftVisit, PortalScheduleRequest } from "@/types/agency";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { filterPortalVisits, resolvePortalClient } from "@/lib/portal/patientScope";

export default function PortalSchedulePage() {
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const {
    state,
    getCaregiverById,
    confirmPortalVisit,
    requestPortalVisitChange,
    updatePortalPreferences,
  } = useAgencyStore();

  const isClient = currentUser?.role === "CLIENT";

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const allClientVisits = useMemo(
    () => filterPortalVisits(state.visits, activeClient?.id),
    [state.visits, activeClient?.id]
  );

  const clientRequests = useMemo(
    () =>
      activeClient
        ? state.portalScheduleRequests.filter((r) => r.clientId === activeClient.id)
        : [],
    [state.portalScheduleRequests, activeClient]
  );

  const todaysVisit =
    allClientVisits.find((v) => v.visitDateLabel === "Today") ?? allClientVisits[0];
  const upcomingVisits = allClientVisits.filter((v) => v.id !== todaysVisit?.id);

  const [selectedVisit, setSelectedVisit] = useState<AgencyShiftVisit | null>(null);
  const [panelType, setPanelType] = useState<"visit" | "change-request" | "telehealth" | null>(
    null
  );
  const [requestType, setRequestType] =
    useState<PortalScheduleRequest["requestType"]>("reschedule");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTimeWindow, setPreferredTimeWindow] = useState("09:00 AM - 01:00 PM");
  const [changeRequestNote, setChangeRequestNote] = useState("");

  const closePanel = () => {
    setPanelType(null);
    setSelectedVisit(null);
  };

  const openChangeRequestForVisit = (
    visit?: AgencyShiftVisit,
    type: PortalScheduleRequest["requestType"] = "reschedule"
  ) => {
    setSelectedVisit(visit ?? null);
    setRequestType(type);
    setPanelType("change-request");
  };

  const handleSubmitChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient || !changeRequestNote.trim()) return;
    requestPortalVisitChange({
      clientId: activeClient.id,
      visitId: selectedVisit?.id,
      requestType,
      preferredDate: preferredDate || undefined,
      preferredTimeWindow: requestType === "reschedule" ? preferredTimeWindow : undefined,
      reason: changeRequestNote,
    });
    setChangeRequestNote("");
    setPreferredDate("");
    closePanel();
    toast.success("Schedule request sent live to Scheduler Dispatch!");
  };

  const todayCg = todaysVisit ? getCaregiverById(todaysVisit.caregiverId) : undefined;

  return (
    <div className="max-w-7xl mx-auto space-y-5 relative">
      <PageHeroHeader
        eyebrow="Live Home Care Schedule"
        title={isClient ? "My Care Visits & Calendar" : "Care Schedule & Arrival Status"}
        subtitle="Confirm upcoming visits, request reschedules, select your preferred caregiver, or join scheduled RN telehealth check-ins."
        stats={[
          { label: "Total Visits", value: allClientVisits.length, accent: "blue" },
          { label: "Today's Window", value: todaysVisit?.scheduledStart ?? "None", accent: "mint" },
          { label: "Pending Requests", value: clientRequests.length },
          {
            label: "Preferred CG",
            value:
              state.portalPreferences.preferredCaregiverName?.split(",")[0] ??
              todayCg?.name?.split(",")[0] ??
              "Assigned",
            accent: "mint",
          },
        ]}
        actions={
          <button
            type="button"
            onClick={() => openChangeRequestForVisit(undefined, "general")}
            className="min-h-[44px] hp-primary-btn text-white flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            Request Schedule Change
          </button>
        }
      />

      {/* Upcoming Telehealth Check-In Card */}
      <div className="bg-white/90 backdrop-blur-xl rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_6px_32px_rgba(0,0,0,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Telehealth Care Plan Check-In
            </div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 mt-0.5">
              60-Day RN Care Plan Review with Rachel Miller, RN
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Scheduled for Aug 05, 2026 at 10:00 AM • Encrypted HIPAA Video Room
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPanelType("telehealth")}
          className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Video className="w-4 h-4" /> Preview Video Check-In
        </button>
      </div>

      {/* Preferred Caregiver Selector */}
      <div className="bg-white/90 backdrop-blur-xl rounded-2xl p-4 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Heart className="w-5 h-5 text-brand-teal shrink-0" />
          <div>
            <div className="text-sm font-semibold text-slate-900">Preferred Caregiver Continuity</div>
            <div className="text-xs text-slate-500">
              Scheduler prioritizes your preferred caregiver when assigning recurring shifts.
            </div>
          </div>
        </div>
        <select
          aria-label="Preferred Caregiver"
          value={state.portalPreferences.preferredCaregiverName ?? ""}
          onChange={(e) => {
            updatePortalPreferences({ preferredCaregiverName: e.target.value });
            toast.success(`Preferred caregiver updated to ${e.target.value}`);
          }}
          className="min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-teal cursor-pointer"
        >
          {state.caregivers.map((cg) => (
            <option key={cg.id} value={cg.name}>
              {cg.name} ({cg.roleTitle})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-6">
        {todaysVisit && (
          <section>
            <h2 className="text-sm font-semibold text-text-primary uppercase tracking-wider mb-3 pl-1 border-b border-border-subtle pb-2">
              Today
            </h2>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden bg-white rounded-2xl p-5 shadow-[0_6px_32px_rgba(0,0,0,0.04)] border border-brand-teal/25"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div
                  onClick={() => {
                    setSelectedVisit(todaysVisit);
                    setPanelType("visit");
                  }}
                  className="cursor-pointer flex-1"
                >
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold rounded-full flex items-center gap-1.5">
                      <CalendarCheck className="w-3.5 h-3.5" />
                      {todaysVisit.status}
                    </span>
                    {todaysVisit.patientConfirmed && (
                      <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold rounded-full">
                        Patient Confirmed
                      </span>
                    )}
                    <span className="text-sm font-medium text-text-secondary flex items-center gap-1.5">
                      <Clock className="w-4 h-4" />
                      {todaysVisit.scheduledStart} - {todaysVisit.scheduledEnd}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-text-primary">
                    Visit with {todayCg?.name ?? "Care Team Member"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Tap to view planned care tasks &amp; arrival details
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {!todaysVisit.patientConfirmed && todaysVisit.status === "Scheduled" && (
                    <button
                      type="button"
                      onClick={() => {
                        confirmPortalVisit(todaysVisit.id);
                        toast.success("Visit confirmed!");
                      }}
                      className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Confirm
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openChangeRequestForVisit(todaysVisit, "reschedule")}
                    className="min-h-[44px] px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Reschedule
                  </button>
                </div>
              </div>
            </motion.div>
          </section>
        )}

        <section>
          <h2 className="text-sm font-semibold text-text-primary uppercase tracking-wider mb-3 pl-1 border-b border-border-subtle pb-2">
            All Scheduled &amp; Recent Visits ({upcomingVisits.length})
          </h2>
          <div className="bg-white rounded-2xl shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 overflow-hidden">
            {upcomingVisits.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No additional visits currently queued.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {upcomingVisits.map((visit) => {
                  const cg = getCaregiverById(visit.caregiverId);
                  return (
                    <div
                      key={visit.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVisit(visit);
                          setPanelType("visit");
                        }}
                        className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 text-left flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 w-56">
                          <div className="w-10 h-10 rounded-xl bg-brand-teal/15 text-brand-teal flex items-center justify-center shrink-0">
                            <CalendarDays className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-semibold text-text-primary text-sm">
                              {visit.visitDateLabel}
                            </div>
                            <div className="text-xs text-text-secondary mt-0.5 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {visit.scheduledStart} - {visit.scheduledEnd}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-medium text-slate-700">
                            {cg?.name ?? "Pending Assignment"}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                            {visit.status}
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        {visit.status === "Scheduled" && (
                          <button
                            type="button"
                            onClick={() => openChangeRequestForVisit(visit, "reschedule")}
                            className="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            Reschedule
                          </button>
                        )}
                        <ChevronRight className="w-5 h-5 text-slate-300" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Active Schedule Change Requests */}
        {clientRequests.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-text-primary uppercase tracking-wider mb-3 pl-1 border-b border-border-subtle pb-2">
              My Schedule Requests ({clientRequests.length})
            </h2>
            <div className="space-y-2.5">
              {clientRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white rounded-xl p-4 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold uppercase text-brand-teal">
                      {req.requestType.replace("_", " ")} • {req.createdAtLabel}
                    </div>
                    <p className="text-sm text-slate-800 mt-0.5">{req.reason}</p>
                    {req.preferredDate && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        Requested: {req.preferredDate} ({req.preferredTimeWindow})
                      </p>
                    )}
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold self-start sm:self-center">
                    {req.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Side Drawer */}
      <AnimatePresence>
        {panelType && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closePanel}
              className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-50 flex flex-col border-l border-border-subtle"
            >
              <div className="flex items-center justify-between p-5 border-b border-border-subtle">
                <h2 className="text-lg font-semibold text-text-primary">
                  {panelType === "visit"
                    ? "Visit Details"
                    : panelType === "telehealth"
                      ? "Telehealth Care Review"
                      : "Request Schedule Change"}
                </h2>
                <button
                  type="button"
                  onClick={closePanel}
                  aria-label="Close side panel"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:bg-slate-100 rounded-full cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 flex-1 overflow-y-auto">
                {panelType === "visit" && selectedVisit && (
                  <div className="space-y-4 text-sm">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="font-semibold text-slate-900">
                        {activeClient?.name ?? "Patient Visit"}
                      </div>
                      <div className="text-xs text-slate-500">
                        {selectedVisit.visitDateLabel} ({selectedVisit.scheduledStart} -{" "}
                        {selectedVisit.scheduledEnd})
                      </div>
                      <div className="text-xs text-brand-teal font-semibold">
                        Status: {selectedVisit.status}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-500 uppercase mb-1.5">
                        Assigned Caregiver
                      </div>
                      <div className="font-medium text-slate-800">
                        {getCaregiverById(selectedVisit.caregiverId)?.name ?? "Pending Dispatch"}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-500 uppercase mb-2">
                        Planned Care Tasks
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {selectedVisit.tasks.map((t) => (
                          <li key={t.id}>• {t.title}</li>
                        ))}
                      </ul>
                    </div>
                    {selectedVisit.status === "Scheduled" && (
                      <div className="pt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => openChangeRequestForVisit(selectedVisit, "reschedule")}
                          className="flex-1 min-h-[44px] py-2 bg-brand-teal text-white rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Reschedule Visit
                        </button>
                        <button
                          type="button"
                          onClick={() => openChangeRequestForVisit(selectedVisit, "cancel")}
                          className="flex-1 min-h-[44px] py-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Cancel Visit
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {panelType === "change-request" && (
                  <form onSubmit={handleSubmitChange} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Request Type</label>
                      <select
                        value={requestType}
                        onChange={(e) =>
                          setRequestType(e.target.value as PortalScheduleRequest["requestType"])
                        }
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white"
                      >
                        <option value="reschedule">Reschedule Visit Time/Date</option>
                        <option value="cancel">Cancel Upcoming Visit</option>
                        <option value="preferred_caregiver">Caregiver Change / Preference</option>
                        <option value="general">Other Schedule Inquiry</option>
                      </select>
                    </div>

                    {requestType === "reschedule" && (
                      <>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Preferred Date
                          </label>
                          <input
                            type="date"
                            value={preferredDate}
                            onChange={(e) => setPreferredDate(e.target.value)}
                            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">
                            Preferred Time Window
                          </label>
                          <select
                            value={preferredTimeWindow}
                            onChange={(e) => setPreferredTimeWindow(e.target.value)}
                            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white"
                          >
                            <option value="08:30 AM - 12:30 PM">Morning (8:30 AM - 12:30 PM)</option>
                            <option value="01:30 PM - 05:30 PM">Afternoon (1:30 PM - 5:30 PM)</option>
                            <option value="05:30 PM - 08:30 PM">Evening (5:30 PM - 8:30 PM)</option>
                          </select>
                        </div>
                      </>
                    )}

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Reason / Notes</label>
                      <textarea
                        rows={4}
                        required
                        value={changeRequestNote}
                        onChange={(e) => setChangeRequestNote(e.target.value)}
                        placeholder="e.g., Doctor appointment at 10 AM, please shift visit to afternoon..."
                        className="w-full p-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal resize-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full min-h-[44px] py-2.5 bg-brand-teal text-white rounded-xl text-sm font-semibold hover:bg-teal-600 cursor-pointer"
                    >
                      Send Schedule Request
                    </button>
                  </form>
                )}

                {panelType === "telehealth" && (
                  <div className="space-y-4 text-sm">
                    <div className="p-5 rounded-2xl bg-[#141D3C] text-white text-center space-y-3">
                      <Video className="w-10 h-10 text-[#57EAB6] mx-auto" />
                      <div className="font-bold text-base">HIPAA Encrypted Video Room Ready</div>
                      <p className="text-xs text-slate-300">
                        Your 60-day care plan review with Rachel Miller, RN is scheduled for Aug 05, 2026 at 10:00 AM.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        toast.info("Telehealth audio/video check passed. Waiting room opens 10 mins before appointment.");
                        closePanel();
                      }}
                      className="w-full min-h-[44px] py-2.5 bg-brand-teal text-white rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Run Camera &amp; Mic Pre-Check
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
