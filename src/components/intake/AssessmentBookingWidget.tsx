"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarCheck,
  MapPin,
  User,
  CheckCircle2,
  ArrowRight,
  Map,
  Users
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { toast } from "sonner";

export function AssessmentBookingWidget() {
  const router = useRouter();
  const { state, completeSupervisoryVisit, reassignSupervisoryRn } = useAgencyStore();
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());

  const assessments = state.supervisoryVisits
    .filter((v) => v.visitType === "initial_30" || v.status === "scheduled")
    .map((v) => ({
      id: v.id,
      patientId: v.clientId,
      clientName: v.clientName,
      address: v.location,
      time: new Date(v.dueDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      assessor: v.assignedRn,
    }));

  const handleMarkComplete = (id: string) => {
    const assessment = assessments.find((a) => a.id === id);
    if (!assessment) return;

    setCompletedIds((prev) => new Set(prev).add(id));
    setTimeout(() => {
      completeSupervisoryVisit(id);
      toast.success(`Initial assessment completed for ${assessment.clientName}.`);
      setCompletedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      router.push("/clinical/assessments");
    }, 500);
  };

  return (
    <Card className="flex flex-col h-full bg-white shadow-[0_6px_32px_rgba(0,0,0,0.06)] border border-slate-200">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-2xl">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 border border-blue-200">
            <CalendarCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Today&apos;s Assessments</h3>
            <p className="text-[11px] text-slate-500">Scheduled initial visits</p>
          </div>
        </div>
        <div className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
          {assessments.length} Remaining
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        <AnimatePresence mode="popLayout">
          {assessments.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-32 text-slate-400"
            >
              <CheckCircle2 className="w-10 h-10 mb-3 text-emerald-400 opacity-50" />
              <p className="text-sm font-medium">All assessments complete!</p>
            </motion.div>
          ) : (
            assessments.map((a) => {
              const isCompleting = completedIds.has(a.id);
              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                  key={a.id}
                  className="mb-3 p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:shadow-slate-500/5 transition-all relative"
                >
                  <AnimatePresence>
                    {isCompleting && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="absolute inset-0 z-10 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center gap-2 text-emerald-600 font-semibold text-sm"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        Handing off to Care Plan...
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex flex-col 2xl:flex-row gap-3 justify-between">
                    <div className="w-full">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="font-bold text-slate-900 text-sm">{a.time}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                        <span className="font-semibold text-slate-700 text-sm">{a.clientName}</span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          Assessor: {a.assessor}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {a.address}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-2 2xl:mt-0 w-full 2xl:w-auto">
                      <button
                        onClick={() => window.open(`https://maps.google.com/?q=${encodeURIComponent(a.address)}`, '_blank')}
                        className="flex items-center justify-center bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-600 w-8 h-8 rounded-full transition-colors group relative shrink-0"
                        title="View Route Map"
                      >
                        <Map className="w-4 h-4" />
                      </button>
                      <div className="relative group/reassign flex-1 sm:flex-none min-w-[110px]">
                        <button className="flex items-center justify-center gap-1.5 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-600 text-slate-600 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer w-full">
                          <Users className="w-3.5 h-3.5" />
                          Reassign
                        </button>
                        {/* Dropdown for reassign */}
                        <div className="absolute bottom-full right-0 mb-2 w-48 bg-white border border-slate-200 rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.12)] opacity-0 invisible group-hover/reassign:opacity-100 group-hover/reassign:visible transition-all z-20 overflow-hidden transform group-hover/reassign:translate-y-0 translate-y-2">
                          <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 border-b border-slate-100">Available RNs (Active)</div>
                          {["Rachel Miller, RN", "Emily Chen, RN", "Michael Ross, RN"].map((rn) => (
                            <button
                              key={rn}
                              type="button"
                              onClick={() => {
                                reassignSupervisoryRn(a.id, rn);
                                toast.success(`Reassigned ${a.clientName} initial assessment to ${rn}`);
                              }}
                              className="w-full text-left px-3 py-2.5 text-xs text-slate-700 hover:bg-brand-teal/5 hover:text-brand-teal font-medium flex justify-between items-center cursor-pointer"
                            >
                              {rn}
                              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => handleMarkComplete(a.id)}
                        disabled={isCompleting}
                        className="flex items-center justify-center gap-1.5 bg-brand-teal hover:bg-brand-teal/90 text-white px-3 py-1.5 rounded-full text-xs font-semibold transition-colors shadow-[0_4px_14px_rgba(14,163,131,0.2)] active:scale-95 cursor-pointer flex-1 sm:flex-none min-w-[110px]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Complete <ArrowRight className="w-3 h-3 ml-0.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </Card>
  );
}
