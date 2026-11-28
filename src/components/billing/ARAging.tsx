"use client";

import React, { useMemo } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { clsx } from "clsx";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { AgencyClaim } from "@/types/agency";

const PAYER_BADGES: Record<string, { bg: string; text: string; dot: string }> = {
  Medicare: { bg: "bg-[#EEF2FF]", text: "text-[#3F5BD9]", dot: "bg-[#6C88FF]" },
  Medicaid: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  "Private Pay": { bg: "bg-purple-50", text: "text-purple-700", dot: "bg-purple-500" },
  Commercial: { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-500" },
};

function parseAgeDays(ageLabel: string, dateStr: string): number {
  const num = parseInt(ageLabel, 10);
  if (!Number.isNaN(num)) return num;
  const parsed = Date.parse(dateStr);
  if (!Number.isNaN(parsed)) {
    return Math.max(0, Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24)));
  }
  return 0;
}

export function ARAging({ onClaimClick }: { onClaimClick?: (claim: AgencyClaim) => void }) {
  const { state, logAuditEvent } = useAgencyStore();

  const { openClaims, segments } = useMemo(() => {
    const unpaid = state.claims
      .filter((c) => c.status !== "Paid")
      .map((c) => ({ claim: c, days: parseAgeDays(c.age, c.date) }))
      .sort((a, b) => b.days - a.days);

    const b0 = unpaid.filter((x) => x.days <= 30).reduce((s, x) => s + x.claim.amount, 0);
    const b31 = unpaid
      .filter((x) => x.days > 30 && x.days <= 60)
      .reduce((s, x) => s + x.claim.amount, 0);
    const b61 = unpaid
      .filter((x) => x.days > 60 && x.days <= 90)
      .reduce((s, x) => s + x.claim.amount, 0);
    const b90 = unpaid.filter((x) => x.days > 90).reduce((s, x) => s + x.claim.amount, 0);
    const total = Math.max(1, b0 + b31 + b61 + b90);

    return {
      openClaims: unpaid,
      segments: [
        { label: "0-30 days", amount: b0, pct: Math.round((b0 / total) * 100), color: "bg-[#6C88FF]", text: "text-[#3F5BD9]" },
        { label: "31-60 days", amount: b31, pct: Math.round((b31 / total) * 100), color: "bg-amber-500", text: "text-amber-600" },
        { label: "61-90 days", amount: b61, pct: Math.round((b61 / total) * 100), color: "bg-orange-500", text: "text-orange-600" },
        { label: "90+ days", amount: b90, pct: Math.round((b90 / total) * 100), color: "bg-rose-500", text: "text-rose-600" },
      ],
    };
  }, [state.claims]);

  return (
    <Card className="bg-white rounded-2xl border border-slate-200 shadow-xs h-full flex flex-col overflow-hidden">
      <CardHeader
        title="AR Aging (Live Claims Ledger)"
        action={
          <span className="text-slate-500 text-xs tabular-nums">
            {openClaims.length} open claim balance(s)
          </span>
        }
        className="p-4 border-b border-slate-200 mb-0"
      />

      <div className="px-4 py-3 border-b border-slate-200 tabular-nums">
        <div className="flex justify-between text-xs font-medium mb-1.5">
          {segments.map((seg) => (
            <div key={seg.label} className="flex flex-col">
              <span className="text-slate-700">{seg.label}</span>
              <span className={clsx("text-[11px] font-bold", seg.text)}>
                ${seg.amount.toLocaleString("en-US")}
              </span>
            </div>
          ))}
        </div>
        <div className="h-2 rounded-full flex overflow-hidden bg-slate-100">
          {segments.map((seg) => (
            <div
              key={seg.label}
              className={clsx("h-full transition-all", seg.color)}
              style={{ width: `${Math.max(seg.amount > 0 ? 4 : 0, seg.pct)}%` }}
            />
          ))}
        </div>
      </div>

      <div className="overflow-y-auto overflow-x-auto flex-1">
        <table className="w-full text-sm text-left tabular-nums">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-3.5 py-2.5 font-semibold">Claim / Patient</th>
              <th className="px-3.5 py-2.5 font-semibold">Payer</th>
              <th className="px-3.5 py-2.5 font-semibold text-right">Amount</th>
              <th className="px-3.5 py-2.5 font-semibold text-right">Age</th>
              <th className="px-3.5 py-2.5 font-semibold">Stage</th>
              <th className="px-3.5 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {openClaims.map(({ claim, days }) => {
              const badge = PAYER_BADGES[claim.payer] ?? PAYER_BADGES.Medicare;
              return (
                <tr
                  key={claim.id}
                  onClick={() => onClaimClick?.(claim)}
                  className={clsx(
                    "hover:bg-slate-50 transition-colors cursor-pointer",
                    days >= 90 || claim.status === "Denied" ? "bg-rose-50/40" : ""
                  )}
                >
                  <td className="px-3.5 py-2.5">
                    <div className="font-semibold text-slate-900 text-xs">{claim.patientName}</div>
                    <div className="text-[10px] font-mono text-slate-400">{claim.id}</div>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span
                      className={clsx(
                        "inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold items-center gap-1.5",
                        badge.bg,
                        badge.text
                      )}
                    >
                      <span className={clsx("w-1.5 h-1.5 rounded-full", badge.dot)} />
                      {claim.payer}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 font-bold text-slate-900 text-right">
                    ${claim.amount.toLocaleString("en-US")}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-semibold text-xs text-slate-700">
                    {days}d
                  </td>
                  <td className="px-3.5 py-2.5 text-xs font-medium text-slate-600">
                    {claim.status}
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        logAuditEvent({
                          action: "UPDATE",
                          resourceType: "Claim",
                          resourceId: claim.id,
                          summary: `Logged AR follow-up escalation on claim ${claim.id}.`,
                        });
                        toast.success(`Follow-up task logged for ${claim.id}`);
                      }}
                      className="text-[11px] font-semibold text-[#3F5BD9] bg-[#EEF2FF] px-2.5 py-1 rounded-lg hover:bg-[#E0E7FF] cursor-pointer"
                    >
                      Follow up
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
