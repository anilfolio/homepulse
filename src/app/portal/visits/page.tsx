"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  HeartPulse,
  PenTool,
  ShieldCheck,
  Star,
  Thermometer,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { filterPortalVisits, resolvePortalClient } from "@/lib/portal/patientScope";

export default function PortalVisitsPage() {
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const {
    state,
    getCaregiverById,
    ratePortalVisit,
    signPortalVisitEvv,
    logAuditEvent,
  } = useAgencyStore();

  const isClient = currentUser?.role === "CLIENT";

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const scopedVisits = useMemo(() => {
    const all = filterPortalVisits(state.visits, activeClient?.id);
    // Show active, completed, and scheduled visits for this patient
    return [...all].sort((a, b) => {
      const order = { "In Progress": 0, Scheduled: 1, Completed: 2, "Call-Off": 3, Unfilled: 4, "Offer Sent": 5, Incomplete: 6 };
      return (order[a.status] ?? 9) - (order[b.status] ?? 9);
    });
  }, [state.visits, activeClient?.id]);

  const [selectedVisit, setSelectedVisit] = useState<string | null>(null);
  const [draftRatings, setDraftRatings] = useState<Record<string, number>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const handleToggleExpand = (visitId: string) => {
    const next = selectedVisit === visitId ? null : visitId;
    setSelectedVisit(next);
    if (next) {
      logAuditEvent({
        action: "VIEW_PHI",
        resourceType: "Visit",
        resourceId: visitId,
        summary: `Patient/Family inspected visit notes & vitals for ${visitId}.`,
      });
    }
  };

  const handleSubmitVisitFeedback = (visitId: string) => {
    const rating = draftRatings[visitId];
    if (!rating) {
      toast.error("Please select a star rating first.");
      return;
    }
    ratePortalVisit({
      visitId,
      rating,
      note: draftNotes[visitId] ?? "",
    });
    toast.success("Visit rating & feedback saved!");
  };

  const completedCount = scopedVisits.filter((v) => v.status === "Completed").length;
  const evvVerifiedCount = scopedVisits.filter((v) => v.evvCompliance === "Verified").length;

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <PageHeroHeader
        eyebrow="Verified Point-of-Care Feed"
        title={isClient ? "My Visits & Care Logs" : "Visit History & Live Care Feed"}
        subtitle="Review caregiver visit notes, completed tasks, recorded vitals, and verify your visit via EVV sign-off."
        stats={[
          { label: "Total Visits", value: scopedVisits.length, accent: "blue" },
          { label: "Completed", value: completedCount, accent: "mint" },
          { label: "EVV Verified", value: evvVerifiedCount, accent: "mint" },
          {
            label: "Active Plan",
            value: activeClient?.serviceName ?? "Personal Care",
          },
        ]}
      />

      {scopedVisits.length === 0 ? (
        <div className="bg-white/90 rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No visit logs found for your account yet.
        </div>
      ) : (
        <div className="space-y-4">
          {scopedVisits.map((visit) => {
            const isExpanded = selectedVisit === visit.id;
            const cg = getCaregiverById(visit.caregiverId);
            const isInProgress = visit.status === "In Progress";
            const savedFeedback = state.portalVisitFeedback[visit.id];
            const currentDraftRating = draftRatings[visit.id] ?? 0;

            return (
              <div
                key={visit.id}
                className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200/80 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => handleToggleExpand(visit.id)}
                  className="w-full text-left p-5 flex items-center justify-between hover:bg-slate-50/80 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-brand-teal/15 text-brand-teal flex items-center justify-center shrink-0">
                      <CalendarDays className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base text-text-primary truncate">
                        {visit.visitDateLabel} • {visit.scheduledStart} - {visit.scheduledEnd}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1 text-xs sm:text-sm text-text-secondary">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" /> {visit.scheduledHours} hours
                        </span>
                        <span className="hidden sm:inline">•</span>
                        <span>
                          Caregiver:{" "}
                          <span className="font-semibold text-text-primary">
                            {cg?.name ?? "Assigning Caregiver"}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                        isInProgress
                          ? "bg-amber-100 text-amber-800"
                          : visit.status === "Completed"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-blue-50 text-blue-700 border border-blue-200"
                      }`}
                    >
                      {visit.evvCompliance === "Verified" && (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      )}
                      {visit.status}
                    </span>
                    <motion.div animate={{ rotate: isExpanded ? 90 : 0 }}>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </motion.div>
                  </div>
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-slate-200/80 bg-slate-50/70 overflow-hidden"
                    >
                      <div className="p-5 sm:px-8 space-y-5">
                        {/* Caregiver Note */}
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                            Caregiver Visit Note
                          </h4>
                          <p className="text-sm text-slate-700 leading-relaxed bg-white px-4 py-3 rounded-xl border border-slate-200">
                            {visit.visitNotes ||
                              (isInProgress
                                ? "Your caregiver is currently on-site delivering scheduled care plan tasks."
                                : visit.status === "Scheduled"
                                  ? "Scheduled care plan visit ready for caregiver arrival."
                                  : "Scheduled care plan visit completed and logged.")}
                          </p>
                        </div>

                        {/* Vitals Recorded */}
                        {visit.vitals && (
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                              Vitals Checked During Visit
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              {visit.vitals.bp && (
                                <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center gap-3">
                                  <Activity className="w-5 h-5 text-brand-teal" />
                                  <div>
                                    <div className="text-[11px] text-slate-500">Blood Pressure</div>
                                    <div className="text-sm font-bold text-slate-900">
                                      {visit.vitals.bp} mmHg
                                    </div>
                                  </div>
                                </div>
                              )}
                              {visit.vitals.hr && (
                                <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center gap-3">
                                  <HeartPulse className="w-5 h-5 text-rose-500" />
                                  <div>
                                    <div className="text-[11px] text-slate-500">Heart Rate</div>
                                    <div className="text-sm font-bold text-slate-900">
                                      {visit.vitals.hr}
                                    </div>
                                  </div>
                                </div>
                              )}
                              {visit.vitals.temp && (
                                <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center gap-3">
                                  <Thermometer className="w-5 h-5 text-amber-500" />
                                  <div>
                                    <div className="text-[11px] text-slate-500">Temperature</div>
                                    <div className="text-sm font-bold text-slate-900">
                                      {visit.vitals.temp}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Care Plan Tasks */}
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                            Care Plan Tasks
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {visit.tasks.map((task) => (
                              <div
                                key={task.id}
                                className="flex items-center justify-between gap-2 text-xs sm:text-sm text-slate-700 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <CheckCircle2
                                    className={`w-4 h-4 shrink-0 ${
                                      task.completed ? "text-emerald-600" : "text-slate-300"
                                    }`}
                                  />
                                  <span className="truncate">{task.title}</span>
                                </div>
                                <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                                  {task.completed ? "Done" : "Planned"}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* EVV Patient Verification Sign-Off */}
                        {(visit.status === "Completed" || visit.status === "In Progress") && (
                          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <ShieldCheck className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
                              <div>
                                <div className="text-sm font-semibold text-slate-900">
                                  EVV Visit Verification
                                </div>
                                <div className="text-xs text-slate-500">
                                  {visit.patientEvvSigned
                                    ? `Verified by patient (${visit.patientEvvSignedAt ?? "Signed"})`
                                    : "Confirm your caregiver arrived and completed your care visit."}
                                </div>
                              </div>
                            </div>
                            {visit.patientEvvSigned ? (
                              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold shrink-0">
                                Patient Verified
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  signPortalVisitEvv(
                                    visit.id,
                                    activeClient?.name ?? currentUser?.name ?? "Patient"
                                  );
                                  toast.success("Visit verified via Patient EVV Sign-Off!");
                                }}
                                className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                              >
                                <PenTool className="w-3.5 h-3.5" />
                                Verify &amp; Sign Visit
                              </button>
                            )}
                          </div>
                        )}

                        {/* Visit Feedback (Fixed Star + Written Note Submission Flow) */}
                        <div className="pt-4 border-t border-slate-200">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                            Visit Rating &amp; Feedback
                          </h4>
                          {savedFeedback ? (
                            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1.5">
                              <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-1">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-4 h-4 ${
                                        savedFeedback.rating >= star
                                          ? "text-amber-400 fill-amber-400"
                                          : "text-slate-200"
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="text-[11px] text-slate-400">
                                  Submitted {savedFeedback.submittedAt}
                                </span>
                              </div>
                              <p className="text-sm text-slate-700">
                                {savedFeedback.note || "Thank you for rating this visit!"}
                              </p>
                            </div>
                          ) : (
                            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    type="button"
                                    key={star}
                                    aria-label={`Rate visit ${star} stars`}
                                    onClick={() =>
                                      setDraftRatings((prev) => ({ ...prev, [visit.id]: star }))
                                    }
                                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-amber-50 transition-colors cursor-pointer"
                                  >
                                    <Star
                                      className={`w-5 h-5 ${
                                        currentDraftRating >= star
                                          ? "text-amber-400 fill-amber-400"
                                          : "text-slate-300"
                                      }`}
                                    />
                                  </button>
                                ))}
                                {currentDraftRating > 0 && (
                                  <span className="ml-2 text-xs font-semibold text-amber-700">
                                    {currentDraftRating}/5 selected
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  type="text"
                                  placeholder="Optional note for your care coordinator..."
                                  value={draftNotes[visit.id] || ""}
                                  onChange={(e) =>
                                    setDraftNotes((prev) => ({
                                      ...prev,
                                      [visit.id]: e.target.value,
                                    }))
                                  }
                                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-teal"
                                />
                                <button
                                  type="button"
                                  disabled={!currentDraftRating}
                                  onClick={() => handleSubmitVisitFeedback(visit.id)}
                                  className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-xl text-xs font-semibold cursor-pointer"
                                >
                                  Submit Feedback
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
