"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Heart,
  HeartPulse,
  Info,
  Pill,
  RefreshCw,
  Send,
  Target,
  Thermometer,
  Volume2,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { filterPortalVisits, resolvePortalClient } from "@/lib/portal/patientScope";

type Tab = "overview" | "medications" | "vitals" | "todos";

export default function PortalCarePlanPage() {
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const {
    state,
    sendConversationMessage,
    logAuditEvent,
    logPortalMedicationAction,
    reportPatientConcern,
    togglePortalTodo,
  } = useAgencyStore();

  const isClient = currentUser?.role === "CLIENT";

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [changeNote, setChangeNote] = useState("");
  const [concernText, setConcernText] = useState("");
  const [concernUrgency, setConcernUrgency] = useState<"urgent_question" | "condition_change">(
    "urgent_question"
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active || typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      if (params.get("concern") === "1") {
        setActiveTab("vitals");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const clientVisits = useMemo(
    () => filterPortalVisits(state.visits, activeClient?.id),
    [state.visits, activeClient?.id]
  );

  const tasks = useMemo(() => {
    const firstWithTasks = clientVisits.find((v) => v.tasks.length > 0);
    return firstWithTasks?.tasks ?? [];
  }, [clientVisits]);

  const medicationEntries = useMemo(() => {
    return clientVisits.flatMap((v) =>
      v.medications.map((m) => ({
        visitId: v.id,
        med: m,
      }))
    );
  }, [clientVisits]);

  const vitalsHistory = useMemo(
    () =>
      clientVisits
        .filter((v) => v.vitals && (v.vitals.bp || v.vitals.hr || v.vitals.temp))
        .map((v) => ({
          visitId: v.id,
          dateLabel: v.visitDateLabel,
          vitals: v.vitals!,
        })),
    [clientVisits]
  );

  const clientTodos = useMemo(
    () =>
      activeClient
        ? state.portalTodos.filter((t) => t.clientId === activeClient.id)
        : [],
    [state.portalTodos, activeClient]
  );

  const goals = activeClient?.carePlanGoals ?? [
    "Maintain safe ambulation & fall-free home environment",
    "Complete daily ADL & hydration routines comfortably",
    "Ensure timely medication reminders & wellness monitoring",
  ];

  const handleReadAloud = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.info("Read-aloud speech is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const summary = `Your Care Plan version ${activeClient?.carePlanVersion ?? "2.4"} includes ${goals.length} goals: ${goals.join(". ")}. Scheduled tasks: ${tasks.map((t) => t.title).join(", ")}.`;
    const utterance = new SpeechSynthesisUtterance(summary);
    window.speechSynthesis.speak(utterance);
    toast.success("Reading your care plan aloud...");
  };

  const handleSubmitChangeRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!changeNote.trim() || !activeClient) return;
    const clientConv = state.conversations.find(
      (c) => c.linkedRecord?.id === activeClient.id
    );
    if (clientConv) {
      sendConversationMessage({
        conversationId: clientConv.id,
        content: `[Care Plan Request]: ${changeNote.trim()}`,
        channelMode: "in-app",
        isInternalNote: false,
      });
    }
    logAuditEvent({
      action: "CARE_PLAN_SYNC",
      resourceType: "CarePlan",
      resourceId: activeClient.id,
      summary: `Client/Family submitted care plan adjustment request for ${activeClient.id}.`,
      status: "Success",
    });
    setChangeNote("");
    toast.success("Care plan update request sent to RN Clinical Supervisor");
  };

  const handleReportConcern = (e: React.FormEvent) => {
    e.preventDefault();
    if (!concernText.trim() || !activeClient) return;
    reportPatientConcern({
      clientId: activeClient.id,
      clientName: activeClient.name,
      whatChanged: concernText,
      urgency: concernUrgency,
    });
    setConcernText("");
    toast.success("Concern sent to your Supervising RN for clinical review.");
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <PageHeroHeader
        eyebrow={`Care Plan Version ${activeClient?.carePlanVersion ?? "2.4"}`}
        title={
          isClient
            ? "My Personalized Care Plan"
            : `Care Plan — ${activeClient?.name ?? "Patient"}`
        }
        subtitle="Live clinical goals, medication tracker, vitals trends, and direct RN symptom reporting."
        stats={[
          { label: "Active Goals", value: goals.length, accent: "mint" },
          { label: "Scheduled Tasks", value: tasks.length, accent: "blue" },
          { label: "Medications", value: medicationEntries.length },
          { label: "Plan Status", value: "Signed & Live", accent: "mint" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReadAloud}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-[#6C88FF]/45 shadow-2xs text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Volume2 className="w-4 h-4 text-[#3F5BD9]" />
              Read Aloud
            </button>
            <div className="w-11 h-11 bg-[#EEF2FF] border border-[#C7D2FE] rounded-2xl flex items-center justify-center text-[#3F5BD9] shrink-0">
              <Heart className="w-5 h-5" />
            </div>
          </div>
        }
      />

      {/* Tabs */}
      <div className="flex items-center p-1.5 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.05)] rounded-2xl overflow-x-auto border border-slate-200 w-full sm:w-max max-w-full">
        {(
          [
            { id: "overview", label: "Overview & Tasks" },
            { id: "medications", label: `Medications (${medicationEntries.length})` },
            { id: "vitals", label: "Vitals & Health" },
            { id: "todos", label: isClient ? "My Reminders" : "Family Action Items" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={clsx(
              "min-h-[44px] relative px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap rounded-xl cursor-pointer",
              activeTab === tab.id
                ? "text-brand-teal bg-brand-teal/10 border border-brand-teal/20"
                : "text-slate-500 hover:text-slate-800"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "overview" && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-2xl p-6 shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200">
              <h2 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-brand-teal" />
                Active Care Plan Goals
              </h2>
              <div className="space-y-3">
                {goals.map((goal, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="text-sm font-medium text-text-primary">{goal}</span>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      Active
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200">
              <h2 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-brand-teal" />
                {isClient ? "What my caregivers help me with" : "Scheduled Visit Tasks"}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{task.title}</div>
                      <div className="text-xs text-slate-500">{task.category}</div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        task.completed
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {task.completed ? "Done" : "Scheduled"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-col gap-3">
              <div className="flex gap-3 items-start">
                <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-sm text-blue-900">
                  Changes signed by your Clinical Supervisor RN immediately synchronize into upcoming caregiver checklists.
                </p>
              </div>
              <Link
                href="/portal/messages"
                className="min-h-[44px] inline-flex items-center gap-2 bg-blue-100 hover:bg-blue-200 text-blue-900 px-3.5 py-2 rounded-xl text-xs font-semibold w-fit ml-8"
              >
                <AlertCircle className="w-4 h-4" />
                Message Care Coordinator
              </Link>
            </div>

            <form
              onSubmit={handleSubmitChangeRequest}
              className="bg-white rounded-2xl p-6 shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 space-y-3"
            >
              <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand-teal" />
                Request Care Plan Adjustment
              </h2>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder="Describe any task, timing, or mobility update..."
                  className="flex-1 min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 bg-brand-teal text-white text-sm font-semibold rounded-xl hover:bg-teal-600 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Send Request
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {activeTab === "medications" && (
          <motion.div
            key="medications"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl p-6 shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 space-y-4"
          >
            <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
              <Pill className="w-5 h-5 text-brand-teal" />
              Active Medication Schedule &amp; Refills
            </h2>
            {medicationEntries.length === 0 ? (
              <p className="text-sm text-slate-500">
                No medication reminders listed on today&apos;s plan.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {medicationEntries.map(({ visitId, med }) => (
                  <div
                    key={med.id}
                    className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900">
                          {med.medicationName} ({med.dosage})
                        </span>
                        <span
                          className={clsx(
                            "text-[11px] font-semibold px-2.5 py-0.5 rounded-full capitalize",
                            med.status === "took"
                              ? "bg-emerald-100 text-emerald-700"
                              : med.status === "declined"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-blue-100 text-blue-700"
                          )}
                        >
                          {med.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {med.scheduleTime} • {med.instructions}
                      </div>
                      {(med.loggedAt || med.note) && (
                        <div className="text-xs text-slate-600">
                          {med.loggedAt ? `Logged ${med.loggedAt}` : ""}{" "}
                          {med.note ? `• ${med.note}` : ""}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          logPortalMedicationAction({
                            visitId,
                            medId: med.id,
                            action: "took",
                          });
                          toast.success(`Marked ${med.medicationName} as taken.`);
                        }}
                        className="min-h-[44px] px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold cursor-pointer"
                      >
                        Mark Taken
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          logPortalMedicationAction({
                            visitId,
                            medId: med.id,
                            action: "declined",
                            note: "Patient reported side effect / skipped dose; RN notified.",
                          });
                          toast.warning(`Skipped/Side effect logged; RN Supervisor notified.`);
                        }}
                        className="min-h-[44px] px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                      >
                        Report Side Effect / Skip
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          logPortalMedicationAction({
                            visitId,
                            medId: med.id,
                            action: "refill_requested",
                          });
                          toast.success(`Refill request sent for ${med.medicationName}.`);
                        }}
                        className="min-h-[44px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Request Refill
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === "vitals" && (
          <motion.div
            key="vitals"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-2xl p-6 shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 space-y-4">
              <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
                <HeartPulse className="w-5 h-5 text-brand-teal" />
                Recent Vitals &amp; Wellness History
              </h2>
              {vitalsHistory.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No vitals recorded yet. Caregivers log blood pressure, pulse, and temperature during visits.
                </p>
              ) : (
                <div className="space-y-3">
                  {vitalsHistory.map((item) => (
                    <div
                      key={item.visitId}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center"
                    >
                      <div className="text-xs font-bold text-slate-700">{item.dateLabel}</div>
                      <div className="flex items-center gap-2 text-xs text-slate-700">
                        <Activity className="w-4 h-4 text-brand-teal" />
                        BP: <strong>{item.vitals.bp ?? "—"}</strong>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-700">
                        <HeartPulse className="w-4 h-4 text-rose-500" />
                        HR: <strong>{item.vitals.hr ?? "—"}</strong>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-700">
                        <Thermometer className="w-4 h-4 text-amber-500" />
                        Temp: <strong>{item.vitals.temp ?? "—"}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Patient Self-Reported Symptom / Health Concern */}
            <form
              onSubmit={handleReportConcern}
              className="bg-white rounded-2xl p-6 shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 space-y-4"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-rose-600" />
                  Report a Symptom Change or Health Question to RN
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Routes directly to your Clinical Supervisor RN triage queue. For life-threatening emergencies, call 911.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={concernUrgency}
                  onChange={(e) =>
                    setConcernUrgency(
                      e.target.value as "urgent_question" | "condition_change"
                    )
                  }
                  className="min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option value="urgent_question">Clinical Question for RN</option>
                  <option value="condition_change">New Symptom / Condition Change</option>
                </select>
                <input
                  type="text"
                  required
                  value={concernText}
                  onChange={(e) => setConcernText(e.target.value)}
                  placeholder="Describe dizziness, pain, swelling, or medication question..."
                  className="sm:col-span-2 min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" /> Send to Clinical RN
              </button>
            </form>
          </motion.div>
        )}

        {activeTab === "todos" && (
          <motion.div
            key="todos"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl p-6 shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 space-y-3"
          >
            <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-brand-teal" />
              {isClient ? "My Care Checklist & Reminders" : "Family Preparation Reminders"}
            </h2>
            {clientTodos.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => togglePortalTodo(item.id)}
                className="w-full min-h-[44px] text-left p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CheckCircle2
                    className={clsx(
                      "w-5 h-5 shrink-0",
                      item.completed ? "text-emerald-600" : "text-slate-300"
                    )}
                  />
                  <span
                    className={clsx(
                      "text-sm truncate",
                      item.completed ? "line-through text-slate-400" : "text-slate-800 font-medium"
                    )}
                  >
                    {item.text}
                  </span>
                </div>
                <span className="text-xs text-slate-500 shrink-0">{item.dueDate}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
