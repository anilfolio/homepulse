"use client";

import React from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { CreditCard, Wallet, ArrowUpRight, ArrowDownLeft, Activity } from "lucide-react";
import { clsx } from "clsx";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function StripeOverview() {
  const { state } = useAgencyStore();
  const paidInvoices = state.invoices.filter((i) => i.status === "Paid");
  const openInvoices = state.invoices.filter((i) => i.status !== "Paid");
  const paidTotal = paidInvoices.reduce((sum, i) => sum + i.amount, 0);
  const totalVolume = state.invoices.reduce((sum, i) => sum + i.amount, 0);
  const defaultMethod =
    state.portalPaymentMethods.find((m) => m.isDefault) ?? state.portalPaymentMethods[0];
  const methodLabel = defaultMethod
    ? `${defaultMethod.brand} •••• ${defaultMethod.last4}`
    : state.billingSettings.acceptACH
      ? "ACH / Card"
      : "Card";

  const transactions = state.invoices.slice(0, 6).map((inv) => ({
    id: inv.id,
    patient: inv.clientName,
    amount: inv.amount,
    type: inv.status === "Paid" ? methodLabel : "Invoice Pending Settlement",
    status: inv.status === "Paid" ? "Succeeded" : inv.status === "Sent" ? "Sent to Portal" : "Draft",
    pending: inv.status !== "Paid",
    error: false,
  }));

  return (
    <Card className="bg-white backdrop-blur-xl rounded-2xl p-4 border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)] h-full">
      <CardHeader
        title={`${state.billingSettings.gateway.toUpperCase()} Payment Gateway`}
        action={
          <div className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold border border-indigo-200">
            <Activity className="w-3.5 h-3.5" />
            Connected
          </div>
        }
      />
      <div className="mt-4 grid grid-cols-2 gap-4 mb-4">
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-slate-500 text-sm font-medium mb-1">
            <Wallet className="w-4 h-4 text-indigo-500" />
            Settled Balance
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ${paidTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {paidInvoices.length} paid · {openInvoices.length} open
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-slate-500 text-sm font-medium mb-1">
            <CreditCard className="w-4 h-4 text-indigo-500" />
            Total Private-Pay Volume
          </div>
          <div className="text-2xl font-bold text-slate-900">
            ${totalVolume.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-green-600 font-medium flex items-center mt-1">
            <ArrowUpRight className="w-3 h-3 mr-0.5" /> Synced with Patient Portal
          </div>
        </div>
      </div>

      <h3 className="text-sm font-semibold text-slate-900 mb-3">Live Invoice &amp; Portal Feed</h3>
      <div className="space-y-3">
        {transactions.map((tx) => (
          <div
            key={tx.id}
            className={clsx(
              "p-3 rounded-xl border flex items-center justify-between",
              tx.error ? "bg-rose-50 border-rose-200" : "bg-white border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)]"
            )}
          >
            <div className="flex items-center gap-3">
              <div
                className={clsx(
                  "p-2 rounded-full",
                  tx.error
                    ? "bg-rose-100 text-rose-600"
                    : tx.pending
                      ? "bg-amber-100 text-amber-600"
                      : "bg-green-100 text-green-600"
                )}
              >
                {tx.error ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
              </div>
              <div>
                <div className="font-semibold text-sm text-slate-900">{tx.patient}</div>
                <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                  <span className="font-medium">{tx.type}</span>
                  <span>•</span>
                  <span>{tx.id}</span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-bold text-slate-900">
                ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div
                className={clsx(
                  "text-[10px] font-bold mt-1 px-1.5 py-0.5 rounded uppercase inline-block",
                  tx.error
                    ? "text-rose-700 bg-rose-100"
                    : tx.pending
                      ? "text-amber-700 bg-amber-100"
                      : "text-green-700 bg-green-100"
                )}
              >
                {tx.status}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
