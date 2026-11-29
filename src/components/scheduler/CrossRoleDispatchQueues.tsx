"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CalendarOff,
  CheckCircle2,
  Stethoscope,
  XCircle,
  ArrowRight,
  UserCheck,
} from "lucide-react";
import clsx from "clsx";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

type QueueTab = "client_requests" | "caregiver_pto" | "clinical_intake";

export function CrossRoleDispatchQueues() {
  const {
    state,
    getClientById,
    getCaregiverById,
    reviewPortalScheduleRequest,
    reviewCaregiverTimeOff,
  } = useAgencyStore();
  const [activeTab, setActiveTab] = useState<QueueTab>("client_requests");

  const pendingClientRequests = state.portalScheduleRequests;
  const openClientCount = pendingClientRequests.filter(
    (r) => r.status === "Pending Dispatch"
  ).length;

  const timeOffItems = state.caregiverTimeOff;
  const openPtoCount = timeOffItems.filter((t) => t.status === "Pending").length;

  const clinicalNeeds = state.supervisoryVisits.filter(
    (sv) => sv.status === "pending_scheduling" || sv.status === "overdue"
  );
  const intakeNeeds = state.referrals.filter(
    (r) =>
      r.stage === "Referral Received" ||
      r.stage === "Initial Assessment Scheduled" ||
      r.stage === "Clinical Review" ||
      r.stage === "Assigned to Care Team"
  );
  const crossNeedsCount = clinicalNeeds.length + intakeNeeds.length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-4 mb-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 flex flex-wrap items-center gap-2">
            <span>Cross-Role Coordination Queues</span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-[#3F5BD9] border border-indigo-200/80">
              Client Portal • Caregiver • Intake/RN Sync
            </span>
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
            Live reschedule requests, caregiver PTO approvals, and Intake/RN scheduling handoffs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
          <button
            type="button"
            onClick={() => setActiveTab("client_requests")}
            className={clsx(
              "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5",
              activeTab === "client_requests"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <CalendarClock className="w-3.5 h-3.5 text-[#3F5BD9]" />
            Client Requests ({openClientCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("caregiver_pto")}
            className={clsx(
              "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5",
              activeTab === "caregiver_pto"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <CalendarOff className="w-3.5 h-3.5 text-amber-600" />
            Caregiver Time-Off ({openPtoCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("clinical_intake")}
            className={clsx(
              "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5",
              activeTab === "clinical_intake"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Stethoscope className="w-3.5 h-3.5 text-brand-teal" />
            Intake &amp; RN Handoffs ({crossNeedsCount})
          </button>
        </div>
      </div>

      {activeTab === "client_requests" && (
        <div className="space-y-2.5">
          {pendingClientRequests.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No client schedule change requests in queue.
            </p>
          ) : (
            pendingClientRequests.map((req) => {
              const client = getClientById(req.clientId);
              const isPending = req.status === "Pending Dispatch";
              return (
                <div
                  key={req.id}
                  className={clsx(
                    "p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3",
                    isPending
                      ? "bg-indigo-50/40 border-indigo-200"
                      : "bg-slate-50/70 border-slate-200"
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {client?.name ?? req.clientId}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white border border-slate-200 text-slate-700">
                        {req.requestType.replace("_", " ")}
                      </span>
                      <span
                        className={clsx(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold",
                          req.status === "Approved"
                            ? "bg-emerald-100 text-emerald-700"
                            : req.status === "Declined"
                              ? "bg-rose-100 text-rose-700"
                              : isPending
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-200 text-slate-700"
                        )}
                      >
                        {req.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{req.reason}</p>
                    <p className="text-[11px] text-slate-500">
                      Requested: {req.preferredDate || "Flexible"} •{" "}
                      {req.preferredTimeWindow || "Standard Window"} • {req.createdAtLabel}
                    </p>
                  </div>

                  {isPending && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          reviewPortalScheduleRequest(req.id, "Approved");
                          toast.success(
                            `Approved & synced ${req.requestType} request for ${client?.name ?? "Client"}.`
                          );
                        }}
                        className="px-3 py-2 rounded-lg bg-brand-teal hover:bg-teal-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Sync
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          reviewPortalScheduleRequest(req.id, "Declined");
                          toast.info("Marked request declined and notified client portal.");
                        }}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5 text-rose-500" /> Decline
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "caregiver_pto" && (
        <div className="space-y-2.5">
          {timeOffItems.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No caregiver time-off requests awaiting review.
            </p>
          ) : (
            timeOffItems.map((pto) => {
              const cg = getCaregiverById(pto.caregiverId);
              const isPending = pto.status === "Pending";
              return (
                <div
                  key={pto.id}
                  className={clsx(
                    "p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3",
                    isPending ? "bg-amber-50/50 border-amber-200" : "bg-slate-50/70 border-slate-200"
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {cg?.name ?? pto.caregiverId}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        {pto.startDate} to {pto.endDate}
                      </span>
                      <span
                        className={clsx(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold",
                          pto.status === "Approved"
                            ? "bg-emerald-100 text-emerald-700"
                            : pto.status === "Denied"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-amber-100 text-amber-800"
                        )}
                      >
                        {pto.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{pto.reason}</p>
                    <p className="text-[11px] text-slate-500">Submitted {pto.submittedAt}</p>
                  </div>

                  {isPending ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          reviewCaregiverTimeOff(pto.id, "Approved");
                          toast.success(`Approved PTO for ${cg?.name ?? "Caregiver"} & active guardrail updated.`);
                        }}
                        className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Approve PTO
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          reviewCaregiverTimeOff(pto.id, "Denied");
                          toast.warning(`Denied PTO request for ${cg?.name ?? "Caregiver"}.`);
                        }}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Deny
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-slate-500">
                      {pto.reviewerNote || `Marked ${pto.status}`}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "clinical_intake" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {clinicalNeeds.map((sv) => (
            <div
              key={sv.id}
              className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-bold text-xs text-slate-900">
                  RN Supervisory Visit — {sv.clientName}
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {sv.visitType.replace("_", " ")} • Status: {sv.status.replace("_", " ")}
                </p>
              </div>
              <Link
                href="/scheduler/dispatch/visits/create"
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#3F5BD9] hover:bg-slate-50 flex items-center gap-1 shrink-0"
              >
                Schedule <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          ))}
          {intakeNeeds.slice(0, 4).map((ref) => (
            <div
              key={ref.id}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-bold text-xs text-slate-900">
                  Intake Referral — {ref.clientName}
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {ref.stage} • {ref.serviceRequested || "Personal Care"}
                </p>
              </div>
              <Link
                href="/scheduler/requirements"
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-brand-teal hover:bg-slate-50 flex items-center gap-1 shrink-0"
              >
                Queue <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          ))}
          {crossNeedsCount === 0 && (
            <p className="text-xs text-slate-500 py-6 text-center col-span-2">
              All Intake assessments and RN supervisory visits are scheduled.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
