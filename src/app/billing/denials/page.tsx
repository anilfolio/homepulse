"use client";

import React, { useMemo, useState } from "react";
import { XCircle, RefreshCw, Sparkles, CheckCircle2, FileText, DollarSign, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export default function DenialsPage() {
  const { state, moveClaimStatus, generateAiAppealDraft, logAuditEvent } = useAgencyStore();
  const [appealDrafts, setAppealDrafts] = useState<Record<string, string>>({});
  const [payerFilter, setPayerFilter] = useState<string>("All");

  const deniedClaims = useMemo(
    () => state.claims.filter((c) => c.status === "Denied"),
    [state.claims]
  );

  const filteredDenials = useMemo(
    () =>
      payerFilter === "All"
        ? deniedClaims
        : deniedClaims.filter((c) => c.payer === payerFilter),
    [deniedClaims, payerFilter]
  );

  const deniedVolume = deniedClaims.reduce((sum, c) => sum + c.amount, 0);
  const draftsCount = Object.keys(appealDrafts).length + deniedClaims.filter((c) => Boolean(c.appealDraft)).length;

  const handleResubmit = (claimId: string, patientName: string) => {
    moveClaimStatus(claimId, "Submitted");
    logAuditEvent({
      action: "UPDATE",
      resourceType: "Claim",
      resourceId: claimId,
      summary: `Corrected coding/modifier & resubmitted claim for ${patientName}.`,
      status: "Success",
    });
    toast.success(`Claim ${claimId} corrected and resubmitted to clearinghouse`);
  };

  const handleGenerateAppeal = (claimId: string) => {
    const draft = generateAiAppealDraft(claimId);
    setAppealDrafts((prev) => ({ ...prev, [claimId]: draft }));
    toast.success(`AI appeal letter drafted for ${claimId}`);
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <PageHeroHeader
        title="Claims Denials Recovery Console"
        actions={
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
            {["All", "Medicare", "Medicaid", "Commercial"].map((payer) => (
              <button
                key={payer}
                type="button"
                onClick={() => setPayerFilter(payer)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  payerFilter === payer
                    ? "bg-[#EEF2FF] text-[#3F5BD9] border border-[#6C88FF]/25 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {payer}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
        <Card className="p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Open Denied Claims</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{deniedClaims.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Revenue at Risk</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">${deniedVolume.toLocaleString()}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">AI Appeal Drafts</div>
          <div className="text-2xl font-bold text-[#3F5BD9] mt-1">{draftsCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">EVV Backing Rate</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">100%</div>
        </Card>
      </div>

      {filteredDenials.length === 0 ? (
        <Card className="p-12 text-center border-emerald-200/80 bg-emerald-50/40">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Zero Denied Claims in Queue</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            All filtered denied claims have been resolved, appealed, or cleanly resubmitted to the clearinghouse.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredDenials.map((claim) => {
            const draft = appealDrafts[claim.id] || claim.appealDraft;
            return (
              <Card key={claim.id} className="p-5 sm:p-6 space-y-4 border-slate-200/90">
                <div className="flex flex-col lg:flex-row justify-between items-start gap-4">
                  <div className="flex gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                      <XCircle className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-slate-900 text-base sm:text-lg tracking-tight">
                          Claim #{claim.id}
                        </h3>
                        <Badge variant="brand">{claim.payer}</Badge>
                        <Badge variant="neutral">{claim.serviceCode}</Badge>
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900 tabular-nums bg-slate-100 px-2.5 py-0.5 rounded-full">
                          <DollarSign className="w-3 h-3 text-slate-500" />
                          {claim.amount.toFixed(2)}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span>
                          <strong className="text-slate-800">Client:</strong> {claim.patientName}
                        </span>
                        <span>
                          <strong className="text-slate-800">DOS:</strong> {claim.date}
                        </span>
                        <span>
                          <strong className="text-slate-800">Auth #:</strong>{" "}
                          <span className="font-mono text-xs">{claim.authNumber}</span>
                        </span>
                      </div>
                      <div className="mt-2 bg-rose-50/90 text-rose-900 p-3 rounded-xl border border-rose-200/80 text-xs sm:text-sm flex items-start gap-2">
                        <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>
                          <strong>Denial Reason:</strong>{" "}
                          {claim.denialReason || "Missing EVV attestation or payer modifier alignment required."}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full lg:w-auto justify-end">
                    <button
                      type="button"
                      onClick={() => handleGenerateAppeal(claim.id)}
                      className="bg-indigo-50 text-[#3F5BD9] border border-indigo-200 px-4 py-2.5 rounded-xl text-xs font-semibold hover:bg-indigo-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Draft AI Appeal
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResubmit(claim.id, claim.patientName)}
                      className="hp-primary-btn text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Correct &amp; Resubmit
                    </button>
                  </div>
                </div>

                {draft && (
                  <div className="p-4 bg-gradient-to-br from-slate-50 to-indigo-50/40 border border-indigo-200/70 rounded-xl text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                    <div className="font-bold text-[#3F5BD9] mb-1.5 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" /> AI-Generated Payer Appeal Letter (EVV Attested)
                    </div>
                    {draft}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
