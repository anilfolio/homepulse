"use client";

import React, { useMemo } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { clsx } from "clsx";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

const PAYER_BADGES: Record<string, { bg: string; text: string; dot: string }> = {
  Medicare: { bg: "bg-[#EEF2FF]", text: "text-[#3F5BD9]", dot: "bg-[#6C88FF]" },
  Medicaid: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  "Private Pay": { bg: "bg-purple-50", text: "text-purple-700", dot: "bg-purple-500" },
  Commercial: { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-500" },
};

export function PaymentRemittance() {
  const { state } = useAgencyStore();

  const remittances = useMemo(
    () =>
      state.claims
        .filter((c) => c.status === "Paid" || c.status === "Submitted" || c.status === "Pending")
        .slice(0, 6)
        .map((c) => ({
          id: c.id,
          payer: c.payer,
          date: c.date,
          method: c.payer === "Private Pay" ? "Stripe / ACH" : "835 ERA EFT",
          amount: c.amount,
          status: c.status === "Paid" ? "Matched & Posted" : "Awaiting 835",
        })),
    [state.claims]
  );

  return (
    <Card className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col h-full">
      <CardHeader
        title="Payments &amp; 835 Remittance"
        action={
          <span className="text-slate-500 text-xs tabular-nums">
            Live EFT &amp; claim posting feed
          </span>
        }
      />

      <div className="overflow-x-auto flex-1 mt-2 border border-slate-200 rounded-xl tabular-nums">
        <table className="w-full text-sm text-left">
          <thead className="text-[11px] text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Claim / Payer</th>
              <th className="px-4 py-2.5 font-semibold">Date</th>
              <th className="px-4 py-2.5 font-semibold">Method</th>
              <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
              <th className="px-4 py-2.5 font-semibold">ERA Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {remittances.map((item) => {
              const badge = PAYER_BADGES[item.payer] ?? PAYER_BADGES.Medicare;
              return (
                <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-3">
                    <div className="text-xs font-mono text-slate-500 mb-0.5">{item.id}</div>
                    <span
                      className={clsx(
                        "inline-flex px-1.5 py-0.5 rounded-md text-[10px] font-semibold items-center gap-1",
                        badge.bg,
                        badge.text
                      )}
                    >
                      <span className={clsx("w-1 h-1 rounded-full", badge.dot)} />
                      {item.payer}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{item.date}</td>
                  <td className="px-4 py-3 text-slate-600 text-xs font-medium">{item.method}</td>
                  <td className="px-4 py-3 font-bold text-slate-900 text-right">
                    ${item.amount.toLocaleString("en-US")}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={clsx(
                        "text-xs font-semibold",
                        item.status.includes("Matched") ? "text-emerald-700" : "text-amber-600"
                      )}
                    >
                      {item.status}
                    </span>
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
