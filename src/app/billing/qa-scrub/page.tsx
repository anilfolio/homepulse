"use client";

import React, { useMemo } from "react";
import { Card } from "@/components/ui/Card";
import { CheckCircle, AlertTriangle, Sparkles, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export default function QAScrubPage() {
  const {
    state,
    getClientById,
    getCaregiverById,
    approveVisitForBilling,
    autoGenerateClaimsFromCompletedVisits,
    logAuditEvent,
  } = useAgencyStore();

  const scrubQueue = useMemo(
    () =>
      state.visits.filter(
        (v) =>
          v.status === "Completed" ||
          v.evvCompliance === "Exception" ||
          v.billingStatus === "Hold" ||
          v.billingStatus === "Pending Review"
      ),
    [state.visits]
  );

  const readyToBillCount = state.visits.filter(
    (v) => v.status === "Completed" && v.evvCompliance === "Verified" && !v.claimId
  ).length;
  const pendingCoSignReviews = state.carePlanReviews.filter(
    (r) => r.status !== "completed" || r.mdCoSignStatus !== "Signed"
  );

  const handleBulkApproveAndGenerate = () => {
    scrubQueue
      .filter((v) => v.status === "Completed" && v.evvCompliance === "Verified")
      .forEach((v) => approveVisitForBilling(v.id, "Bulk Pre-Billing Clean Approval"));
    const created = autoGenerateClaimsFromCompletedVisits();
    toast.success(
      created > 0
        ? `Approved clean visits & auto-generated ${created} 837P Draft Claim(s)!`
        : "Clean completed visits approved; no new unbilled claims pending."
    );
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Pre-Billing QA Scrub Gate
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            {scrubQueue.length} visit(s) in audit queue · {readyToBillCount} completed verified visit(s) ready for 837P Claim generation.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              const count = autoGenerateClaimsFromCompletedVisits();
              toast.success(
                count > 0
                  ? `Auto-generated ${count} 837P Draft Claim(s) & deducted authorized units.`
                  : "All eligible completed visits already have claims."
              );
            }}
            className="inline-flex items-center gap-1.5 bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#3F5BD9] border border-[#C7D2FE] px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            <DollarSign className="w-4 h-4" />
            Auto-Create Claims ({readyToBillCount})
          </button>
          <button
            type="button"
            onClick={handleBulkApproveAndGenerate}
            className="hp-primary-btn px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#57EAB6]" />
            Approve Clean &amp; Build 837
          </button>
        </div>
      </div>

      {pendingCoSignReviews.length > 0 && (
        <Card className="p-4 border-amber-200 bg-amber-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">WellSky Clinical Plan-of-Care / MD Co-Sign Hold ({pendingCoSignReviews.length}):</span>{" "}
              {pendingCoSignReviews.map((r) => `${r.clientName} (${r.mdCoSignStatus})`).join(" · ")}
            </div>
          </div>
          <span className="text-[11px] font-bold text-amber-800 bg-white px-2.5 py-1 rounded-full border border-amber-200 shrink-0">
            Clinical Co-Sign Pending
          </span>
        </Card>
      )}

      <div className="space-y-3.5">
        {scrubQueue.map((visit) => {
          const client = getClientById(visit.clientId);
          const cg = getCaregiverById(visit.caregiverId);
          const isException = visit.evvCompliance === "Exception";

          return (
            <Card key={visit.id} className="p-4 border-slate-200/90">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-slate-900 text-base">
                      {client?.name ?? visit.clientId}
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {visit.evvId}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        isException
                          ? "bg-rose-100 text-rose-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {isException ? "Exception Hold" : "EVV Verified"}
                    </span>
                    {visit.claimId && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#3F5BD9]">
                        Linked: {visit.claimId}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 tabular-nums">
                    Caregiver: <strong>{cg?.name ?? "Unassigned"}</strong> · {visit.visitDateLabel} ({visit.scheduledStart} – {visit.scheduledEnd}, {visit.scheduledHours}h)
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                      isException
                        ? "bg-amber-50 text-amber-800 border-amber-200"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                  >
                    {isException ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle className="w-3.5 h-3.5" />
                    )}
                    {visit.exceptionDetail || "Geofence & clock punches verified."}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {isException && (
                    <button
                      type="button"
                      onClick={() => {
                        logAuditEvent({
                          action: "MESSAGE_SENT",
                          resourceType: "Visit",
                          resourceId: visit.id,
                          summary: `Requested caregiver attestation / signature for ${visit.evvId}.`,
                        });
                        toast.info(`Attestation request sent to ${cg?.name ?? "caregiver"}.`);
                      }}
                      className="bg-white border border-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      Request Attestation
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      approveVisitForBilling(visit.id);
                      toast.success(`Cleared ${visit.evvId} for 837P billing & payroll.`);
                    }}
                    className="bg-[#141D3C] hover:bg-[#1E2B58] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {isException ? "Override & Clear" : "Approve for Billing"}
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
