"use client";

import React, { useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { AgencyClaim } from "@/types/agency";
import { loadAgencyMasterSettings } from "@/lib/settings/agencySettingsStore";

interface NewClaimModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NewClaimModal({ isOpen, onClose }: NewClaimModalProps) {
  const { state, createClaim } = useAgencyStore();
  const [clientId, setClientId] = useState(() => state.clients[0]?.id ?? "");
  const [visitId, setVisitId] = useState<string>("");
  const [payerOverride, setPayerOverride] = useState<AgencyClaim["payer"] | "">("");
  const [serviceCodeOverride, setServiceCodeOverride] = useState("");
  const [amountOverride, setAmountOverride] = useState("");
  const [authOverride, setAuthOverride] = useState("");
  const [serviceDate, setServiceDate] = useState("2026-07-22");

  const activeClient =
    state.clients.find((c) => c.id === clientId) ?? state.clients[0];

  const clientCompletedVisits = useMemo(
    () =>
      state.visits.filter(
        (v) => v.clientId === activeClient?.id && !v.claimId
      ),
    [activeClient?.id, state.visits]
  );

  const serviceLines = loadAgencyMasterSettings().serviceLines;
  const effectiveServiceCode =
    serviceCodeOverride || activeClient?.serviceCode || serviceLines[0]?.code || "T1019";
  const matchedRate =
    serviceLines.find((s) => s.code === effectiveServiceCode)?.billRate ??
    activeClient?.hourlyBillRate ??
    34;
  const linkedVisit = clientCompletedVisits.find((v) => v.id === visitId);
  const effectiveAmount =
    amountOverride !== ""
      ? amountOverride
      : String(Math.round((linkedVisit?.scheduledHours ?? 4) * matchedRate));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient) return;

    const created = createClaim({
      clientId: activeClient.id,
      visitId: visitId || null,
      payer: (payerOverride || activeClient.payer) as AgencyClaim["payer"],
      serviceCode: effectiveServiceCode,
      amount: Number(effectiveAmount) || 0,
      authNumber: authOverride || activeClient.authNumber,
      date: serviceDate,
    });

    if (created) {
      toast.success(
        `Claim ${created.id} created ($${created.amount}) · Scrub: ${created.scrubStatus}`
      );
    }
    setVisitId("");
    setAmountOverride("");
    setServiceCodeOverride("");
    setAuthOverride("");
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create 837P / CMS-1500 Claim"
      description="Auto-populates client authorization, HCPCS bill rate from Master Settings, and EVV verification."
      maxWidth="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="new-claim-form"
            className="hp-primary-btn px-5 py-2 text-sm font-semibold cursor-pointer"
          >
            Generate &amp; Sync Claim
          </button>
        </>
      }
    >
      <form id="new-claim-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Client *</label>
            <select
              required
              value={activeClient?.id ?? ""}
              onChange={(e) => {
                setClientId(e.target.value);
                setVisitId("");
                setAmountOverride("");
              }}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
            >
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.payer} · {c.authNumber})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Link Unbilled Visit (Optional EVV Anchor)
            </label>
            <select
              value={visitId}
              onChange={(e) => setVisitId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
            >
              <option value="">Standalone Claim (No specific shift)</option>
              {clientCompletedVisits.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.evvId} · {v.scheduledHours}h ({v.evvCompliance})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Payer</label>
            <select
              value={payerOverride || activeClient?.payer || "Medicare"}
              onChange={(e) =>
                setPayerOverride(e.target.value as AgencyClaim["payer"])
              }
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
            >
              <option value="Medicare">Medicare</option>
              <option value="Medicaid">Medicaid</option>
              <option value="Private Pay">Private Pay</option>
              <option value="Commercial">Commercial</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Service Date</label>
            <input
              type="date"
              required
              value={serviceDate}
              onChange={(e) => setServiceDate(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">HCPCS / CPT Code</label>
            <input
              type="text"
              required
              value={effectiveServiceCode}
              onChange={(e) => setServiceCodeOverride(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Authorization #</label>
            <input
              type="text"
              value={authOverride || activeClient?.authNumber || ""}
              onChange={(e) => setAuthOverride(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Billed Amount ($)</label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={effectiveAmount}
              onChange={(e) => setAmountOverride(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm tabular-nums"
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
