"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  FileText,
  Calendar,
  DollarSign,
  Activity,
  Paperclip,
  Sparkles,
  CheckCircle2,
  Edit2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { AgencyClaim } from "@/types/agency";

interface ClaimDetailPanelProps {
  claim: AgencyClaim;
  onClose: () => void;
}

export function ClaimDetailPanel({ claim, onClose }: ClaimDetailPanelProps) {
  const {
    state,
    generateAiAppealDraft,
    moveClaimStatus,
    updateClaim,
    deleteClaim,
    postPatientResponsibilityInvoice,
  } = useAgencyStore();
  const liveClaim = state.claims.find((c) => c.id === claim.id) ?? claim;
  const [appealText, setAppealText] = useState(liveClaim.appealDraft ?? "");
  const [isEditing, setIsEditing] = useState(false);
  const [editAmount, setEditAmount] = useState(String(liveClaim.amount));
  const [editServiceCode, setEditServiceCode] = useState(liveClaim.serviceCode);
  const [editAuthNumber, setEditAuthNumber] = useState(liveClaim.authNumber);
  const [copayAmount, setCopayAmount] = useState("35");

  const patientName = liveClaim.patientName;
  const initials = patientName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2);
  const amount = "$" + liveClaim.amount.toLocaleString("en-US") + ".00";

  const handleGenerateAppeal = () => {
    const draft = generateAiAppealDraft(liveClaim.id);
    setAppealText(draft);
    toast.success("AI Appeal letter generated with EVV audit trail evidence.");
  };

  const handleSaveEdits = (e: React.FormEvent) => {
    e.preventDefault();
    updateClaim(liveClaim.id, {
      amount: Math.max(0, Number(editAmount) || liveClaim.amount),
      serviceCode: editServiceCode.trim() || liveClaim.serviceCode,
      authNumber: editAuthNumber.trim() || liveClaim.authNumber,
      scrubStatus: "Passed",
      scrubIssues: [],
    });
    setIsEditing(false);
    toast.success(`Updated ${liveClaim.id} & cleared pre-bill scrub.`);
  };

  const handleVoidClaim = () => {
    deleteClaim(liveClaim.id);
    toast.warning(`Voided claim ${liveClaim.id}.`);
    onClose();
  };

  const handleSubmitClaim = () => {
    if (liveClaim.scrubStatus === "Blocked") {
      toast.error("Cannot submit while EVV scrub hold is active.");
      return;
    }
    moveClaimStatus(liveClaim.id, "Submitted");
    toast.success(`Claim ${liveClaim.id} submitted to clearinghouse.`);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        <motion.div
          className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />

        <motion.div
          className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
        >
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-[#141D3C] text-white">
            <div>
              <h2 className="text-base font-bold">Claim Workspace Drawer</h2>
              <p className="text-[11px] text-slate-300 font-mono">{liveClaim.id}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsEditing((p) => !p)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 cursor-pointer"
                title="Edit codes / amount"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleVoidClaim}
                className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-300 cursor-pointer"
                title="Void / Delete Claim"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="bg-slate-50 px-4 py-3 rounded-xl border border-slate-200/80 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-[#EEF2FF] text-[#3F5BD9] flex items-center justify-center font-bold text-sm uppercase">
                {initials}
              </div>
              <div>
                <div className="font-semibold text-slate-900 text-base">{patientName}</div>
                <div className="text-xs text-slate-500">
                  Payer: {liveClaim.payer} · Auth: {liveClaim.authNumber}
                </div>
              </div>
            </div>

            {isEditing ? (
              <form
                onSubmit={handleSaveEdits}
                className="p-3.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/40 space-y-3"
              >
                <div className="text-xs font-bold text-[#141D3C]">Edit Claim Codes &amp; Amount</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Amount ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      HCPCS Code
                    </label>
                    <input
                      type="text"
                      value={editServiceCode}
                      onChange={(e) => setEditServiceCode(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Authorization Reference
                  </label>
                  <input
                    type="text"
                    value={editAuthNumber}
                    onChange={(e) => setEditAuthNumber(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="hp-primary-btn px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Save &amp; Re-Scrub
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-2 gap-3 tabular-nums">
                <div className="bg-white border border-slate-200 rounded-xl p-3">
                  <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium mb-1">
                    <DollarSign className="w-3.5 h-3.5" /> Amount
                  </div>
                  <div className="font-bold text-slate-900 text-base">{amount}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3">
                  <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium mb-1">
                    <Activity className="w-3.5 h-3.5" /> Status
                  </div>
                  <div className="font-bold text-slate-900 text-base">{liveClaim.status}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3 col-span-2">
                  <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium mb-1">
                    <Calendar className="w-3.5 h-3.5" /> Pre-Billing Scrub Check
                  </div>
                  <div className="font-semibold text-xs">
                    {liveClaim.scrubStatus === "Passed" ? (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> EVV &amp; Authorization Verified
                      </span>
                    ) : (
                      <span className="text-rose-700">
                        Blocked: {liveClaim.scrubIssues[0]}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs border-t border-slate-100 pt-3">
              <div className="flex justify-between">
                <span className="text-slate-500">Service Code (CPT/HCPCS)</span>
                <span className="font-mono font-semibold text-slate-900">{liveClaim.serviceCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Authorization Ref</span>
                <span className="font-mono font-semibold text-[#3F5BD9]">{liveClaim.authNumber}</span>
              </div>
            </div>

            {(liveClaim.status === "Denied" || appealText || liveClaim.appealDraft) && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">AI Denial Appeal Draft</span>
                  <button
                    type="button"
                    onClick={handleGenerateAppeal}
                    className="inline-flex items-center gap-1 text-xs font-bold bg-[#141D3C] text-white px-2.5 py-1 rounded-lg hover:bg-[#1E2B58] cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-[#57EAB6]" />
                    Generate Draft
                  </button>
                </div>
                <textarea
                  rows={7}
                  value={appealText || liveClaim.appealDraft || ""}
                  onChange={(e) => setAppealText(e.target.value)}
                  placeholder="Click Generate Draft to assemble EVV evidence and appeal letter..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 font-mono"
                />
              </div>
            )}

            <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
              <div className="w-8 h-8 rounded-lg bg-[#EEF2FF] text-[#3F5BD9] flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  EVV_Audit_Attestation_{liveClaim.id}.pdf
                </div>
                <div className="text-[11px] text-slate-500">Auto-attached from EVV Store</div>
              </div>
              <Paperclip className="w-4 h-4 text-slate-400 shrink-0" />
            </div>

            {/* Patient Copay / Responsibility -> Private-Pay & Client Portal Sync */}
            <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Patient Responsibility / Copay Statement
                </span>
                <span className="text-[10px] font-semibold text-indigo-700 bg-white px-2 py-0.5 rounded-full border border-indigo-200">
                  Syncs to Portal
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={copayAmount}
                  onChange={(e) => setCopayAmount(e.target.value)}
                  className="w-24 px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => {
                    const parsed = Number.parseFloat(copayAmount);
                    if (!Number.isFinite(parsed) || parsed <= 0) {
                      toast.error("Enter a valid dollar amount.");
                      return;
                    }
                    const inv = postPatientResponsibilityInvoice({
                      claimId: liveClaim.id,
                      amount: parsed,
                    });
                    if (inv) {
                      toast.success(
                        `Issued ${inv.id} ($${inv.amount.toFixed(2)}) to Private Pay & Client Portal.`
                      );
                    }
                  }}
                  className="flex-1 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Bill Patient Responsibility
                </button>
              </div>
            </div>
          </div>

          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex gap-2.5">
            {liveClaim.status === "Denied" ? (
              <button
                type="button"
                onClick={handleGenerateAppeal}
                className="flex-1 bg-[#141D3C] text-white font-semibold py-2.5 rounded-xl hover:bg-[#1E2B58] cursor-pointer flex items-center justify-center gap-1.5 text-xs"
              >
                <Sparkles className="w-4 h-4 text-[#57EAB6]" />
                AI Appeal Draft
              </button>
            ) : (
              <button
                type="button"
                onClick={handleVoidClaim}
                className="px-4 bg-white border border-rose-200 text-rose-600 font-semibold py-2.5 rounded-xl hover:bg-rose-50 cursor-pointer text-xs"
              >
                Void Claim
              </button>
            )}
            <button
              type="button"
              onClick={handleSubmitClaim}
              className="flex-1 hp-primary-btn font-bold py-2.5 rounded-xl cursor-pointer text-xs"
            >
              {liveClaim.status === "Denied" ? "Resubmit Claim" : "Submit Claim"}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
