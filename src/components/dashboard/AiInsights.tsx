"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { Sparkles, Users, TrendingUp, AlertCircle, FileText } from "lucide-react";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function AiInsights() {
  const router = useRouter();
  const { state, autoFillAllUnfilled } = useAgencyStore();

  const unfilledCount = state.visits.filter(
    (v) => v.status === "Unfilled" || v.status === "Call-Off"
  ).length;
  const evvHoldCount = state.visits.filter((v) => v.evvCompliance === "Exception").length;
  const expiringAuthClients = state.clients.filter(
    (c) => c.authExpiresInDays <= 7 || c.authorizedUnitsRemaining <= 12
  );
  const deniedClaims = state.claims.filter((c) => c.status === "Denied");
  const draftReady = state.claims.filter(
    (c) => c.status === "Draft" && c.scrubStatus === "Passed"
  );

  return (
    <Card className="flex flex-col h-full p-4">
      <CardHeader
        title="All Insights"
        action={
          <button
            type="button"
            onClick={() => autoFillAllUnfilled()}
            className="group flex items-center gap-2 bg-[#EEF2FF] text-[#3F5BD9] border border-[#C7D2FE] px-3.5 py-1.5 rounded-full text-xs font-semibold hover:bg-[#6C88FF] hover:text-white hover:shadow-[0_0_20px_rgba(108,136,255,0.4)] active:scale-95 transition-all duration-200 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-12" />
            Auto-Optimize
          </button>
        }
      />

      <div className="flex-1 flex flex-col gap-3 overflow-y-auto pr-1 thin-scrollbar">
        {/* Staffing */}
        <div
          onClick={() => router.push("/scheduler")}
          className="flex gap-4 p-4 bg-white border border-slate-100 shadow-[0_2px_10px_rgba(20,29,60,0.04)] hover:shadow-[0_10px_24px_rgba(108,136,255,0.14)] hover:border-[#6C88FF]/45 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:translate-x-0.5 cursor-pointer group shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-brand-teal/10 text-brand-teal flex items-center justify-center shrink-0 border border-brand-teal/20 shadow-inner group-hover:scale-110 group-hover:rotate-3 transition-transform duration-200">
            <Users className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="text-[13px] font-bold text-slate-800 group-hover:text-[#3F5BD9] transition-colors mb-1 leading-tight">
              Staffing &amp; Dispatch
            </div>
            <div className="text-[11.5px] font-medium text-text-secondary leading-snug">
              {unfilledCount > 0
                ? `${unfilledCount} open/call-off shift(s) awaiting coverage. Smart Dispatch candidates scored and ready.`
                : "All scheduled shifts are currently assigned and covered."}
            </div>
          </div>
        </div>

        {/* Compliance / EVV */}
        <div
          onClick={() => router.push("/evv-monitoring")}
          className="flex gap-4 p-4 bg-white border border-slate-100 shadow-[0_2px_10px_rgba(20,29,60,0.04)] hover:shadow-[0_10px_24px_rgba(108,136,255,0.14)] hover:border-[#6C88FF]/45 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:translate-x-0.5 cursor-pointer group shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-accent-blue/10 text-accent-blue flex items-center justify-center shrink-0 border border-accent-blue/20 shadow-inner group-hover:scale-110 group-hover:rotate-3 transition-transform duration-200">
            <FileText className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="text-[13px] font-bold text-slate-800 group-hover:text-[#3F5BD9] transition-colors mb-1 leading-tight">
              EVV &amp; Compliance
            </div>
            <div className="text-[11.5px] font-medium text-text-secondary leading-snug">
              {evvHoldCount > 0
                ? `${evvHoldCount} EVV exception(s) currently placing billing on hold. Click to review or auto-resolve.`
                : "100% of completed visits are EVV-verified with zero holds."}
            </div>
          </div>
        </div>

        {/* Authorization Risk */}
        <div
          onClick={() => router.push("/billing/authorizations")}
          className="flex gap-4 p-4 bg-white border border-slate-100 shadow-[0_2px_10px_rgba(20,29,60,0.04)] hover:shadow-[0_10px_24px_rgba(249,115,22,0.14)] hover:border-amber-300/70 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:translate-x-0.5 cursor-pointer group shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-accent-orange/10 text-accent-orange flex items-center justify-center shrink-0 border border-accent-orange/20 shadow-inner group-hover:scale-110 group-hover:rotate-3 transition-transform duration-200">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="text-[13px] font-bold text-slate-800 group-hover:text-amber-700 transition-colors mb-1 leading-tight">
              Authorization Risk
            </div>
            <div className="text-[11.5px] font-medium text-text-secondary leading-snug">
              {expiringAuthClients.length > 0
                ? `${expiringAuthClients[0].name} authorization (${expiringAuthClients[0].authNumber}) expires in ${expiringAuthClients[0].authExpiresInDays} days (${expiringAuthClients[0].authorizedUnitsRemaining} hrs left).`
                : "All active patient payer authorizations have healthy unit balances."}
            </div>
          </div>
        </div>

        {/* Financial */}
        <div
          onClick={() => router.push("/billing/workspace")}
          className="flex gap-4 p-4 bg-white border border-slate-100 shadow-[0_2px_10px_rgba(20,29,60,0.04)] hover:shadow-[0_10px_24px_rgba(245,158,11,0.14)] hover:border-amber-300/70 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:translate-x-0.5 cursor-pointer group shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-accent-amber/10 text-accent-amber flex items-center justify-center shrink-0 border border-accent-amber/20 shadow-inner group-hover:scale-110 group-hover:rotate-3 transition-transform duration-200">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="text-[13px] font-bold text-slate-800 group-hover:text-amber-700 transition-colors mb-1 leading-tight">
              Financial &amp; Claims
            </div>
            <div className="text-[11.5px] font-medium text-text-secondary leading-snug">
              {draftReady.length} clean Draft claim(s) ready for 837 batch • {deniedClaims.length} denied claim(s) eligible for AI Appeal drafting.
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
