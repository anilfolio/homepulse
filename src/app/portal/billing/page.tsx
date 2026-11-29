"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  Receipt,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { AgencyPrivatePayInvoice } from "@/types/agency";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import {
  downloadStatementReceipt,
  filterPortalInvoices,
  maskPhi,
  resolvePortalClient,
} from "@/lib/portal/patientScope";

export default function PortalBillingPage() {
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const {
    state,
    markInvoicePaid,
    logAuditEvent,
    requestAuthorizationRenewal,
    addPortalPaymentMethod,
    setDefaultPaymentMethod,
    updatePortalPreferences,
  } = useAgencyStore();

  const isClient = currentUser?.role === "CLIENT";

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const clientInvoices = useMemo(
    () => filterPortalInvoices(state.invoices, activeClient?.id),
    [state.invoices, activeClient?.id]
  );

  const openInvoices = useMemo(
    () => clientInvoices.filter((inv) => inv.status !== "Paid"),
    [clientInvoices]
  );

  const currentBalance = useMemo(
    () => openInvoices.reduce((sum, inv) => sum + inv.amount, 0),
    [openInvoices]
  );

  const [panelType, setPanelType] = useState<
    "pay-balance" | "view-details" | "add-payment" | null
  >(null);
  const [selectedInvoice, setSelectedInvoice] = useState<AgencyPrivatePayInvoice | null>(null);
  const [showAuthId, setShowAuthId] = useState(false);

  // Add Payment Method Form State
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardBrand, setCardBrand] = useState<"Visa" | "Mastercard" | "Amex">("Visa");

  const defaultMethod =
    state.portalPaymentMethods.find((m) => m.isDefault) ?? state.portalPaymentMethods[0];

  const handleOpenPanel = (
    type: "pay-balance" | "view-details" | "add-payment",
    invoice?: AgencyPrivatePayInvoice
  ) => {
    setPanelType(type);
    setSelectedInvoice(invoice ?? null);
  };

  const closePanel = () => {
    setPanelType(null);
    setSelectedInvoice(null);
  };

  const handleConfirmPayment = () => {
    if (selectedInvoice) {
      markInvoicePaid(selectedInvoice.id);
      toast.success(
        `Payment of $${selectedInvoice.amount.toFixed(2)} processed for ${selectedInvoice.id}`
      );
    } else {
      openInvoices.forEach((inv) => markInvoicePaid(inv.id));
      toast.success(`Full balance of $${currentBalance.toFixed(2)} processed successfully!`);
    }
    closePanel();
  };

  const handleDownloadInvoice = (inv: AgencyPrivatePayInvoice) => {
    if (activeClient) {
      downloadStatementReceipt({ invoice: inv, client: activeClient });
    }
    logAuditEvent({
      action: "EXPORT",
      resourceType: "Invoice",
      resourceId: inv.id,
      summary: `Client/Family portal downloaded statement ${inv.id}.`,
      status: "Success",
    });
    toast.success(`Downloaded statement ${inv.id}`);
  };

  const handleSavePaymentMethod = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\D/g, "");
    if (!cardName.trim() || digits.length < 12 || !/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
      toast.error("Please enter a valid cardholder name, card number, and MM/YY expiry.");
      return;
    }
    addPortalPaymentMethod({
      brand: cardBrand,
      last4: digits.slice(-4),
      expiry: cardExpiry.trim(),
      cardholderName: cardName.trim(),
    });
    setCardName("");
    setCardNumber("");
    setCardExpiry("");
    toast.success("Payment method verified & saved as default!");
    setPanelType(openInvoices.length > 0 ? "pay-balance" : null);
  };

  const toggleRevealAuth = () => {
    const next = !showAuthId;
    setShowAuthId(next);
    if (next && activeClient) {
      logAuditEvent({
        action: "VIEW_PHI",
        resourceType: "Authorization",
        resourceId: activeClient.id,
        summary: `Revealed masked insurance/authorization identifier for ${activeClient.id}.`,
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 relative">
      <PageHeroHeader
        eyebrow="Patient & Family Billing Vault"
        title={isClient ? "My Statements & Authorization" : "Billing & Private-Pay Portal"}
        subtitle="Manage care statements, monitor insurance authorization units, enable autopay, and download itemized receipts."
        stats={[
          {
            label: "Current Balance Due",
            value: `$${currentBalance.toFixed(2)}`,
            accent: currentBalance > 0 ? "amber" : "mint",
          },
          { label: "Open Statements", value: openInvoices.length },
          {
            label: "Authorized Remaining",
            value: `${activeClient?.authorizedUnitsRemaining ?? 0} units`,
            accent:
              (activeClient?.authorizedUnitsRemaining ?? 0) <= 12 ? "amber" : "mint",
          },
          {
            label: "Plan Coverage",
            value: activeClient?.payer ?? "Active",
            accent: "blue",
          },
        ]}
        actions={
          currentBalance > 0 ? (
            <button
              type="button"
              onClick={() => handleOpenPanel("pay-balance")}
              className="min-h-[44px] hp-primary-btn text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Pay Balance (${currentBalance.toFixed(2)})
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-white rounded-2xl p-5 shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-text-secondary font-medium">Current Balance Due</div>
                <div className="text-2xl font-bold text-text-primary">
                  ${currentBalance.toFixed(2)}
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
              <input
                type="checkbox"
                checked={state.portalPreferences.autopayEnabled}
                onChange={(e) => {
                  updatePortalPreferences({ autopayEnabled: e.target.checked });
                  toast.success(
                    e.target.checked ? "Autopay enabled for monthly statements." : "Autopay paused."
                  );
                }}
                className="w-4 h-4 accent-brand-teal rounded"
              />
              Auto-Pay Enabled
            </label>
          </div>

          {currentBalance > 0 ? (
            <div className="flex flex-wrap items-center gap-3 mt-4">
              <button
                type="button"
                onClick={() => handleOpenPanel("pay-balance")}
                className="flex-1 min-h-[44px] bg-brand-teal hover:bg-teal-600 text-white font-semibold py-2.5 px-4 rounded-xl transition-colors text-sm cursor-pointer"
              >
                Pay Balance Now
              </button>
              <button
                type="button"
                onClick={() => handleOpenPanel("view-details")}
                className="flex-1 min-h-[44px] bg-white border border-slate-200 text-text-primary font-semibold py-2.5 px-4 rounded-xl hover:bg-slate-50 transition-colors text-sm cursor-pointer"
              >
                Balance Breakdown
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 mt-4">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              All statements are paid up to date!
            </div>
          )}
        </div>

        {/* Saved Payment Methods */}
        <div className="bg-white rounded-2xl p-5 shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 space-y-3">
          <h2 className="text-sm font-semibold text-text-primary">Payment Methods</h2>
          <div className="space-y-2">
            {state.portalPaymentMethods.map((pm) => (
              <button
                key={pm.id}
                type="button"
                onClick={() => {
                  setDefaultPaymentMethod(pm.id);
                  toast.success(`${pm.brand} •••• ${pm.last4} set as default.`);
                }}
                className={`w-full text-left p-3 border rounded-xl flex items-center justify-between transition-colors cursor-pointer ${
                  pm.isDefault
                    ? "border-brand-teal bg-brand-teal/5"
                    : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="w-4 h-4 text-slate-600" />
                  <div>
                    <div className="text-xs font-semibold text-text-primary">
                      {pm.brand} ending in {pm.last4}
                    </div>
                    <div className="text-[11px] text-text-secondary">
                      Expires {pm.expiry}
                    </div>
                  </div>
                </div>
                {pm.isDefault && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-teal/15 text-brand-teal">
                    Default
                  </span>
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => handleOpenPanel("add-payment")}
            className="w-full min-h-[44px] text-xs text-brand-teal font-semibold hover:underline text-left cursor-pointer"
          >
            + Add Payment Method
          </button>
        </div>
      </div>

      {/* Coverage & Masked Member ID Card */}
      <div className="bg-emerald-50/70 shadow-[0_6px_32px_rgba(0,0,0,0.02)] border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-emerald-950 flex flex-wrap items-center gap-2">
              <span>Coverage &amp; Authorization Summary</span>
              {activeClient && (
                <button
                  type="button"
                  onClick={toggleRevealAuth}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-emerald-200 text-[11px] font-semibold text-emerald-900 cursor-pointer"
                >
                  {showAuthId ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  ID:{" "}
                  {showAuthId
                    ? activeClient.authNumber
                    : maskPhi(activeClient.authNumber, 4)}
                </button>
              )}
            </div>
            <p className="text-xs sm:text-sm text-emerald-900 mt-1">
              {activeClient
                ? `${activeClient.payer} plan • ${activeClient.authorizedUnitsRemaining} of ${activeClient.authorizedUnitsTotal} authorized care units remaining (${activeClient.authExpiresInDays} days left).`
                : "Active care authorization verified with Billing."}
            </p>
          </div>
        </div>

        {activeClient && activeClient.authExpiresInDays <= 14 && (
          <button
            type="button"
            onClick={() => {
              requestAuthorizationRenewal(activeClient.id);
              toast.success("Authorization renewal request sent to Billing & Intake.");
            }}
            className="min-h-[44px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Request Auth Renewal
          </button>
        )}
      </div>

      {/* Scoped Invoice History */}
      <div className="bg-white rounded-2xl shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-text-primary">
            My Statements &amp; Receipts ({clientInvoices.length})
          </h2>
        </div>

        {clientInvoices.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No released statements on your account yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {clientInvoices.map((invoice) => (
              <div
                key={invoice.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold w-16 text-center ${
                      invoice.status === "Paid"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {invoice.status}
                  </div>
                  <div>
                    <div className="font-semibold text-text-primary text-sm">
                      {invoice.visitCount} visit(s) • {invoice.totalHours} hours
                    </div>
                    <div className="text-xs text-text-secondary">
                      {invoice.id} • {invoice.scheduledDateLabel}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 justify-between sm:justify-end">
                  <div className="font-bold text-text-primary">${invoice.amount.toFixed(2)}</div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadInvoice(invoice)}
                      className="min-w-[44px] min-h-[44px] px-3 py-2 text-slate-600 hover:text-brand-teal hover:bg-brand-teal/10 rounded-xl transition-colors inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                      title="Download Statement"
                    >
                      <Download className="w-4 h-4" />
                      <span className="hidden sm:inline">Receipt</span>
                    </button>
                    {invoice.status !== "Paid" && (
                      <button
                        type="button"
                        onClick={() => handleOpenPanel("pay-balance", invoice)}
                        className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-brand-teal text-white rounded-xl hover:bg-teal-600 transition-colors cursor-pointer"
                      >
                        Pay
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {panelType && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closePanel}
              className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-50 flex flex-col border-l border-border-subtle"
            >
              <div className="flex items-center justify-between p-6 border-b border-border-subtle">
                <h2 className="text-lg font-semibold text-text-primary">
                  {panelType === "pay-balance"
                    ? "Make a Payment"
                    : panelType === "view-details"
                      ? "Balance Breakdown"
                      : "Add Payment Method"}
                </h2>
                <button
                  type="button"
                  onClick={closePanel}
                  aria-label="Close billing panel"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-text-secondary hover:bg-slate-100 rounded-full cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 flex-1 overflow-y-auto">
                {panelType === "pay-balance" && (
                  <div className="space-y-6">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                      <span className="text-sm font-medium text-text-secondary">Amount to pay</span>
                      <span className="text-xl font-bold text-text-primary">
                        $
                        {selectedInvoice
                          ? selectedInvoice.amount.toFixed(2)
                          : currentBalance.toFixed(2)}
                      </span>
                    </div>

                    {defaultMethod && (
                      <div>
                        <h3 className="text-sm font-medium text-text-primary mb-3">
                          Selected Payment Method
                        </h3>
                        <div className="border border-brand-teal ring-1 ring-brand-teal rounded-xl p-4 flex items-center justify-between bg-white">
                          <div className="flex items-center gap-3">
                            <CreditCard className="w-5 h-5 text-brand-teal" />
                            <div>
                              <div className="text-sm font-medium text-text-primary">
                                {defaultMethod.brand} ending in {defaultMethod.last4}
                              </div>
                              <div className="text-xs text-text-secondary">
                                Expires {defaultMethod.expiry}
                              </div>
                            </div>
                          </div>
                          <div className="w-5 h-5 rounded-full border-[5px] border-brand-teal bg-white" />
                        </div>
                        <button
                          type="button"
                          onClick={() => setPanelType("add-payment")}
                          className="mt-3 text-xs text-brand-teal font-semibold hover:underline cursor-pointer"
                        >
                          + Use a different card
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleConfirmPayment}
                      className="w-full min-h-[44px] py-3 bg-brand-teal text-white rounded-xl text-sm font-semibold hover:bg-teal-600 transition-colors cursor-pointer"
                    >
                      Confirm &amp; Pay Now
                    </button>
                  </div>
                )}

                {panelType === "view-details" && (
                  <div className="space-y-4">
                    {openInvoices.map((invoice) => (
                      <div
                        key={invoice.id}
                        className="flex justify-between items-center p-3.5 border border-slate-200 rounded-xl"
                      >
                        <div>
                          <div className="text-sm font-semibold text-text-primary">{invoice.id}</div>
                          <div className="text-xs text-text-secondary">
                            {invoice.scheduledDateLabel}
                          </div>
                        </div>
                        <div className="font-bold text-text-primary">
                          ${invoice.amount.toFixed(2)}
                        </div>
                      </div>
                    ))}
                    <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                      <span className="font-semibold text-text-primary">Total Balance</span>
                      <span className="text-lg font-bold text-text-primary">
                        ${currentBalance.toFixed(2)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPanelType("pay-balance")}
                      className="w-full min-h-[44px] py-2.5 bg-brand-teal text-white rounded-xl text-sm font-semibold hover:bg-teal-600 cursor-pointer"
                    >
                      Pay Full Balance
                    </button>
                  </div>
                )}

                {panelType === "add-payment" && (
                  <form onSubmit={handleSavePaymentMethod} className="space-y-4 text-xs">
                    <p className="text-sm text-text-secondary">
                      Add a tokenized payment card for instant settlement or autopay.
                    </p>
                    <div>
                      <label className="block font-bold text-text-primary mb-1">Card Brand</label>
                      <select
                        value={cardBrand}
                        onChange={(e) =>
                          setCardBrand(e.target.value as "Visa" | "Mastercard" | "Amex")
                        }
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white"
                      >
                        <option value="Visa">Visa</option>
                        <option value="Mastercard">Mastercard</option>
                        <option value="Amex">American Express</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-text-primary mb-1">Name on Card</label>
                      <input
                        type="text"
                        required
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="Robert Alvarez"
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-text-primary mb-1">Card Number</label>
                      <input
                        type="text"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4242 4242 4242 4242"
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-text-primary mb-1">
                        Expiration (MM/YY)
                      </label>
                      <input
                        type="text"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="08/29"
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full min-h-[44px] py-2.5 bg-brand-teal text-white rounded-xl text-sm font-semibold hover:bg-teal-600 cursor-pointer"
                    >
                      Save Payment Method
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
