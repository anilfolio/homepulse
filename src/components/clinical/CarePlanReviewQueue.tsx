"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, ChevronRight, FileText, CalendarDays, AlertTriangle, ArrowUpDown, Stethoscope } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function CarePlanReviewQueue() {
  const { state, completeCarePlanReview, markCarePlanMdSigned } = useAgencyStore();
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [viewMode, setViewMode] = useState<"reviews" | "md_cosign">("reviews");
  const items = state.carePlanReviews.filter((c) => c.status !== "completed");
  const pendingMdItems = state.carePlanReviews.filter((c) => c.mdCoSignStatus === "Pending");

  const handleStartReview = (id: string) => {
    completeCarePlanReview(id);
    toast.success("Care plan review signed off & linked intake clearance updated.");
  };

  const handleMdSign = (id: string, clientName: string) => {
    markCarePlanMdSigned(id);
    toast.success(`Physician co-sign recorded for ${clientName}`);
  };

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const dateA = new Date(a.dueDate).getTime();
      const dateB = new Date(b.dueDate).getTime();
      return sortOrder === "asc" ? dateA - dateB : dateB - dateA;
    });
  }, [items, sortOrder]);

  const toggleSort = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  const getStatusStyles = (status: string) => {
    switch (status) {
      case "overdue":
        return "bg-rose-50 border-rose-200";
      case "approaching":
        return "bg-amber-50 border-amber-200";
      default:
        return "bg-white border-slate-200";
    }
  };

  const formatTriggerReason = (reason: string) => {
    switch (reason) {
      case "periodic_60": return "60-Day Periodic Review";
      case "post_hospitalization": return "Post-Hospitalization";
      case "condition_change": return "Condition Change";
      case "incident": return "Incident Triggered";
      case "family_request": return "Family Request";
      case "initial_admission": return "Initial Admission";
      default: return reason;
    }
  };

  return (
    <div className="bg-white backdrop-blur-xl rounded-2xl p-4 border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)] hover:-translate-y-1 hover:shadow-[0_10px_40px_rgba(0,0,0,0.1)] hover:border-brand-teal/60 transition-all duration-300 relative overflow-hidden flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-3 bg-amber-100 rounded-xl text-amber-500">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-medium text-text-primary">Care Plan Review Queue</h3>
            <p className="text-xs font-normal text-text-secondary mt-0.5">Upcoming renewals &amp; MD co-sign orders</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex bg-slate-100 p-0.5 rounded-full border border-slate-200 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setViewMode("reviews")}
              className={clsx(
                "px-2.5 py-1 rounded-full transition-colors cursor-pointer",
                viewMode === "reviews" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              )}
            >
              RN Reviews ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode("md_cosign")}
              className={clsx(
                "px-2.5 py-1 rounded-full transition-colors cursor-pointer",
                viewMode === "md_cosign" ? "bg-white text-amber-700 shadow-xs" : "text-slate-500"
              )}
            >
              MD Co-Sign ({pendingMdItems.length})
            </button>
          </div>
          {viewMode === "reviews" && (
            <button
              type="button"
              onClick={toggleSort}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.02)]"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              Sort
            </button>
          )}
        </div>
      </div>

      {viewMode === "md_cosign" ? (
        <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar min-h-0 -mx-4 sm:-mx-5 px-4 sm:px-5">
          {pendingMdItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-slate-400">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-2" />
              <p className="text-sm font-medium text-slate-500">All MD co-signs up to date.</p>
            </div>
          ) : (
            pendingMdItems.map((item) => (
              <div
                key={item.id}
                className="p-3 sm:p-4 rounded-xl border border-amber-200 bg-amber-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/clinical/patients/${item.clientId}`}
                      className="font-semibold text-sm text-slate-900 hover:text-brand-teal truncate"
                    >
                      {item.clientName}
                    </Link>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-[10px] font-bold text-amber-800">
                      MD Pending
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                    <Stethoscope className="w-3.5 h-3.5 text-amber-600" />
                    {item.mdName || "Primary Care Physician, MD"} • Plan {item.status}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleMdSign(item.id, item.clientName)}
                  className="px-3.5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Record MD Co-Sign
                </button>
              </div>
            ))
          )}
        </div>
      ) : (
      <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar min-h-0 -mx-4 sm:-mx-5 px-4 sm:px-5">
        <AnimatePresence mode="popLayout">
          {sortedItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-40 text-slate-400"
            >
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-2" />
              <p className="text-sm font-medium text-slate-500">No care plans due for review.</p>
              <p className="text-xs">All plans are up to date.</p>
            </motion.div>
          ) : (
            sortedItems.map((item) => {
              const isOverdue = item.status === "overdue";

              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                  className={clsx(
                    "p-3 sm:p-4 rounded-xl border transition-all duration-300 relative group",
                    getStatusStyles(item.status)
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 ml-1">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <Link href={`/clinical/patients/${item.clientId}`} className="font-semibold text-sm text-slate-900 hover:text-brand-teal transition-colors truncate">
                          {item.clientName}
                        </Link>
                        {isOverdue && (
                          <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-100 border border-rose-200 text-[10px] font-semibold text-rose-600 shrink-0">
                            <AlertTriangle className="w-3 h-3" />
                            Overdue
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <div className={clsx(
                          "flex items-center gap-1.5 font-normal",
                          isOverdue ? "text-rose-600" : "text-amber-600"
                        )}>
                          <CalendarDays className="w-3.5 h-3.5" />
                          <span>
                            Due: {new Date(item.dueDate).toLocaleDateString('en-US')}
                          </span>
                        </div>
                        <span className="text-slate-300">•</span>
                        <div className="text-slate-600 font-normal">
                          Trigger: {formatTriggerReason(item.triggerReason)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto mt-3 sm:mt-0">
                      <Link
                        href={`/clinical/assessments?patientId=${item.clientId}`}
                        className="px-3 py-2 bg-white text-slate-700 border border-slate-200 rounded-full text-xs font-semibold hover:bg-slate-50 transition-colors"
                      >
                        Builder
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleStartReview(item.id)}
                        className="flex-1 sm:flex-none px-4 py-2 bg-brand-teal text-xs text-white border border-brand-teal/20 rounded-full font-normal transition-colors flex items-center justify-center gap-1.5 cursor-pointer hover:bg-brand-teal/90 shadow-[0_6px_32px_rgba(0,0,0,0.06)] shadow-brand-teal/20"
                      >
                        <span>Sign Off</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
      )}
    </div>
  );
}
