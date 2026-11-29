"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  MapPin,
  Clock,
  Calendar,
  Shield,
  PhoneOff,
  UserPlus,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Edit3,
} from "lucide-react";
import type { Shift, Caregiver } from "@/lib/scheduling/mockData";
import { format, parseISO } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import clsx from "clsx";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { validateAssignmentGuardrail } from "@/lib/scheduling/agencyShiftAdapter";

interface ShiftModalProps {
  shift: Shift | null;
  isOpen: boolean;
  onClose: () => void;
  suggestedCaregivers: Caregiver[];
  onAssignCaregiver: (shiftId: string, caregiverId: string) => void;
  onCallOff: (shiftId: string) => void;
}

export function ShiftModal({
  shift,
  isOpen,
  onClose,
  suggestedCaregivers,
  onAssignCaregiver,
  onCallOff,
}: ShiftModalProps) {
  const { state, getRankedCandidates } = useAgencyStore();
  const [showReassignList, setShowReassignList] = useState(false);

  if (!shift) return null;

  const isOpenNeed = shift.status === "Unfilled" || shift.status === "Call-Off";
  const showCandidateList = isOpenNeed || showReassignList;

  const rankedCandidates = getRankedCandidates(shift.id);
  const storeClient = state.clients.find((c) => c.id === shift.patientId);

  const formatTime = (iso: string) => {
    try {
      return format(parseISO(iso), "h:mm a");
    } catch {
      return "";
    }
  };

  const formatDate = (iso: string) => {
    try {
      return format(parseISO(iso), "EEEE, MMM d, yyyy");
    } catch {
      return "";
    }
  };

  const handleAssignWithGuardrail = (caregiverId: string) => {
    const check = validateAssignmentGuardrail(
      shift.id,
      caregiverId,
      state.visits,
      state.caregivers,
      state.clients,
      {
        caregiverTimeOff: state.caregiverTimeOff,
        overtimeWarningHours: Number(state.schedulerSettings.overtimeWarning) || 38,
      }
    );
    if (!check.canAssign) {
      toast.error("Dispatch blocked by safety guardrail", {
        description: check.blockReason,
      });
      return;
    }
    if (check.lowAuthWarning) {
      toast.warning("Authorization alert", { description: check.lowAuthWarning });
    }
    onAssignCaregiver(shift.id, caregiverId);
    setShowReassignList(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setShowReassignList(false);
              onClose();
            }}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-sm z-50"
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 220 }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white/95 backdrop-blur-xl shadow-[-10px_0_32px_rgba(15,23,42,0.14)] z-50 flex flex-col border-l border-slate-200"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#141D3C] text-white">
              <div>
                <h2 className="text-lg font-bold">Shift Dispatch Drawer</h2>
                <p className="text-[11px] text-slate-300 tabular-nums">{shift.shiftNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowReassignList(false);
                  onClose();
                }}
                className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Status Banner */}
              <div
                className={clsx(
                  "p-3.5 rounded-xl border flex items-center justify-between",
                  isOpenNeed
                    ? "bg-rose-50 border-rose-200 text-rose-700"
                    : "bg-[#EEF2FF] border-[#C7D2FE] text-[#3F5BD9]"
                )}
              >
                <div className="font-bold text-xs uppercase tracking-wider">
                  Status: {shift.status}
                </div>
                {storeClient && (
                  <div className="text-xs font-semibold tabular-nums">
                    {storeClient.authorizedUnitsRemaining}u Auth Remaining
                  </div>
                )}
              </div>

              {/* Patient Info */}
              <section>
                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Client &amp; Care Plan
                </h3>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80">
                  <div className="font-bold text-slate-900 text-base mb-1.5">
                    {shift.patientName}
                  </div>
                  <div className="flex items-start gap-2 text-slate-600 text-xs mb-2">
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" />
                    <span>{shift.patientAddress}</span>
                  </div>
                  {storeClient && (
                    <div className="text-[11px] text-slate-500 mb-2.5 tabular-nums">
                      {storeClient.serviceName} ({storeClient.serviceCode}) · {storeClient.payer}
                    </div>
                  )}
                  <Link
                    href="/scheduler/requirements"
                    className="inline-flex items-center gap-1.5 text-[#3F5BD9] text-xs font-semibold hover:underline"
                  >
                    View Care Plan Requirements →
                  </Link>
                </div>
              </section>

              {/* Schedule Info */}
              <section>
                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Schedule Window
                </h3>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-2.5 text-sm">
                  <div className="flex items-center gap-3 text-slate-700">
                    <Calendar className="w-4 h-4 text-[#6C88FF]" />
                    <span className="font-medium">{formatDate(shift.startTime)}</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-700 tabular-nums">
                    <Clock className="w-4 h-4 text-[#6C88FF]" />
                    <span className="font-semibold">
                      {formatTime(shift.startTime)} – {formatTime(shift.endTime)}
                    </span>
                  </div>
                </div>
              </section>

              {/* Requirements */}
              <section>
                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  Required Credentials
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {shift.requiredSkills.map((skill) => (
                    <div
                      key={skill}
                      className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200/80"
                    >
                      <Shield className="w-3 h-3 text-[#3F5BD9]" />
                      {skill}
                    </div>
                  ))}
                </div>
              </section>

              {/* Assignment / Ranked Candidates */}
              <section>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#6C88FF]" />
                    {showCandidateList ? "Ranked Smart Matches" : "Assigned Caregiver"}
                  </h3>
                  {!isOpenNeed && showReassignList && (
                    <button
                      type="button"
                      onClick={() => setShowReassignList(false)}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Cancel reassign
                    </button>
                  )}
                </div>

                {showCandidateList ? (
                  <div className="space-y-2.5">
                    {rankedCandidates.length > 0
                      ? rankedCandidates.map((cand, idx) => {
                          const guard = validateAssignmentGuardrail(
                            shift.id,
                            cand.caregiver.id,
                            state.visits,
                            state.caregivers,
                            state.clients,
                            {
                              caregiverTimeOff: state.caregiverTimeOff,
                              overtimeWarningHours: Number(state.schedulerSettings.overtimeWarning) || 38,
                            }
                          );
                          return (
                            <div
                              key={cand.caregiver.id}
                              className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 hover:border-[#6C88FF]/60 transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 text-sm flex items-center gap-1.5 flex-wrap">
                                  <span className="truncate">{cand.caregiver.name}</span>
                                  {idx === 0 && (
                                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tabular-nums">
                                      {cand.matchScore}% Match
                                    </span>
                                  )}
                                  {cand.overtimeRisk && (
                                    <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] px-1.5 py-0.5 rounded font-semibold inline-flex items-center gap-1">
                                      <AlertTriangle className="w-2.5 h-2.5" /> OT Risk
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                                  {cand.caregiver.distanceMiles} mi · {cand.caregiver.weeklyHoursScheduled}/
                                  {cand.caregiver.maxWeeklyHours}h · {cand.caregiver.rating} ★
                                </div>
                                {!guard.canAssign && (
                                  <div className="text-[10px] text-rose-600 font-medium mt-0.5">
                                    {guard.blockReason}
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                disabled={!guard.canAssign}
                                onClick={() => handleAssignWithGuardrail(cand.caregiver.id)}
                                className={clsx(
                                  "px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors cursor-pointer",
                                  guard.canAssign
                                    ? "bg-[#141D3C] hover:bg-[#1E2B58] text-white"
                                    : "bg-slate-100 text-slate-400 cursor-not-allowed"
                                )}
                              >
                                Assign
                              </button>
                            </div>
                          );
                        })
                      : suggestedCaregivers.map((cg) => (
                          <div
                            key={cg.id}
                            className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between"
                          >
                            <div>
                              <div className="font-medium text-slate-800 text-sm">{cg.name}</div>
                              <div className="text-xs text-slate-500">
                                {cg.distanceMiles} mi · {cg.rating} ★
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAssignWithGuardrail(cg.id)}
                              className="bg-[#141D3C] text-white px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                            >
                              Assign
                            </button>
                          </div>
                        ))}
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-[#EEF2FF] text-[#3F5BD9] flex items-center justify-center font-bold text-sm">
                        {shift.assignedCaregiverName?.substring(0, 2).toUpperCase() || "CG"}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">
                          {shift.assignedCaregiverName || "Assigned Caregiver"}
                        </div>
                        <div className="text-xs text-emerald-600 flex items-center gap-1 mt-0.5 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified &amp; Synced
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Footer Actions */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-2.5">
              {!isOpenNeed ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onCallOff(shift.id);
                      onClose();
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <PhoneOff className="w-4 h-4" />
                    Mark Call-Off
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReassignList((prev) => !prev)}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-[#141D3C] hover:bg-[#1E2B58] text-white px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    Reassign
                  </button>
                </>
              ) : (
                <Link
                  href={`/scheduler/dispatch/visits/${shift.id}/edit`}
                  onClick={onClose}
                  className="w-full flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                  Edit Visit Details
                </Link>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
