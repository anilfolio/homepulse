"use client";

import React, { useState } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { FileUp, FileDown, CheckCircle, Play, Sparkles, Download } from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

interface BatchEntry {
  id: string;
  type: string;
  count: number;
  amount: number;
  status: string;
  date: string;
  provider: string;
}

interface EraEntry {
  id: string;
  amount: number;
  paidCount: number;
  deniedCount: number;
  date: string;
}

export function ClaimBatchManager() {
  const {
    state,
    autoGenerateClaimsFromCompletedVisits,
    transmitClaims837Batch,
    reconcileEra835Batch,
  } = useAgencyStore();

  const [batches, setBatches] = useState<BatchEntry[]>([]);
  const [eras, setEras] = useState<EraEntry[]>([]);

  const readyDraftClaims = state.claims.filter(
    (c) => c.status === "Draft" && c.scrubStatus === "Passed"
  );
  const readyDraftTotal = readyDraftClaims.reduce((s, c) => s + c.amount, 0);

  const inFlightClaims = state.claims.filter(
    (c) => c.status === "Submitted" || c.status === "Pending"
  );
  const inFlightTotal = inFlightClaims.reduce((s, c) => s + c.amount, 0);

  const paidClaimsTotal = state.claims
    .filter((c) => c.status === "Paid")
    .reduce((s, c) => s + c.amount, 0);

  const handleGenerateAndTransmit837 = () => {
    const autoBuilt = autoGenerateClaimsFromCompletedVisits();
    const res = transmitClaims837Batch();
    if (res.count === 0) {
      toast.info(
        autoBuilt > 0
          ? `Built ${autoBuilt} draft claim(s) — run transmit again if cleared.`
          : "No clean Draft claims awaiting 837P transmission."
      );
      return;
    }

    setBatches((prev) => [
      {
        id: res.batchId,
        type: "X12 837P Professional",
        count: res.count,
        amount: res.totalAmount,
        status: "Transmitted",
        date: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        provider: "Waystar EDI",
      },
      ...prev,
    ]);
    toast.success(`Transmitted ${res.batchId}`, {
      description: `${res.count} claim(s) · $${res.totalAmount.toLocaleString()} sent to clearinghouse.`,
    });
  };

  const handleAutoPost835 = () => {
    const res = reconcileEra835Batch();
    if (res.paidCount === 0 && res.deniedCount === 0) {
      toast.info("No Submitted or Pending claims awaiting 835 ERA posting.");
      return;
    }
    setEras((prev) => [
      {
        id: `ERA-835-${Math.floor(100 + Math.random() * 899)}`,
        amount: res.totalPaid,
        paidCount: res.paidCount,
        deniedCount: res.deniedCount,
        date: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev,
    ]);
    toast.success("835 ERA Auto-Posting Complete", {
      description: `${res.paidCount} Paid ($${res.totalPaid.toLocaleString()}) · ${res.deniedCount} routed to Denial Queue.`,
    });
  };

  const handleDownload837File = () => {
    const rows = [
      ["ClaimID", "Patient", "Payer", "ServiceCode", "AuthNumber", "AmountUSD", "Status"],
      ...state.claims.map((c) => [
        c.id,
        `"${c.patientName}"`,
        c.payer,
        c.serviceCode,
        c.authNumber,
        String(c.amount),
        c.status,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `homepulse-837p-claims-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded 837P EDI claim manifest CSV.");
  };

  return (
    <Card className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs h-full">
      <CardHeader
        title="837P Outbound &amp; 835 ERA Auto-Reconciliation"
        action={
          <button
            type="button"
            onClick={handleDownload837File}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-full cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export 837 CSV
          </button>
        }
      />

      <div className="mt-4 grid grid-cols-1 xl:grid-cols-2 gap-4 tabular-nums">
        {/* Outbound 837 */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <FileUp className="w-4 h-4 text-[#3F5BD9]" />
              Outbound 837P Queue
            </h3>
            <button
              type="button"
              onClick={handleGenerateAndTransmit837}
              className="hp-primary-btn inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Transmit Ready ({readyDraftClaims.length})
            </button>
          </div>

          <div className="bg-[#EEF2FF]/60 border border-[#C7D2FE] rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-[#141D3C]">
                {readyDraftClaims.length} Cleared Draft Claim(s) Ready
              </div>
              <div className="text-[11px] text-[#3F5BD9]">
                EVV scrubbed &amp; authorization matched
              </div>
            </div>
            <div className="text-base font-extrabold text-[#141D3C]">
              ${readyDraftTotal.toLocaleString()}
            </div>
          </div>

          {batches.map((batch) => (
            <div
              key={batch.id}
              className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between items-center"
            >
              <div>
                <div className="text-xs font-bold text-slate-900">{batch.id}</div>
                <div className="text-[11px] text-slate-500">
                  {batch.type} · {batch.count} claims · {batch.provider}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-slate-900">
                  ${batch.amount.toLocaleString()}
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                  <CheckCircle className="w-3 h-3" /> {batch.status}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Inbound 835 ERA */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <FileDown className="w-4 h-4 text-emerald-600" />
              Inbound 835 ERA Posting
            </h3>
            <button
              type="button"
              onClick={handleAutoPost835}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#141D3C] bg-[#57EAB6] hover:bg-[#46D9A5] px-3.5 py-1.5 rounded-full cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Post 835 ({inFlightClaims.length})
            </button>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-emerald-900">
                {inFlightClaims.length} Submitted / Pending Claim(s)
              </div>
              <div className="text-[11px] text-emerald-700">
                Settled to date: ${paidClaimsTotal.toLocaleString()}
              </div>
            </div>
            <div className="text-base font-extrabold text-emerald-800">
              ${inFlightTotal.toLocaleString()}
            </div>
          </div>

          {eras.map((era) => (
            <div
              key={era.id}
              className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between items-center"
            >
              <div>
                <div className="text-xs font-bold text-slate-900">{era.id}</div>
                <div className="text-[11px] text-slate-500">
                  {era.paidCount} Paid · {era.deniedCount} Denied · {era.date}
                </div>
              </div>
              <span
                className={clsx(
                  "text-xs font-bold px-2 py-0.5 rounded",
                  era.deniedCount > 0
                    ? "bg-amber-50 text-amber-700"
                    : "bg-emerald-50 text-emerald-700"
                )}
              >
                +${era.amount.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
