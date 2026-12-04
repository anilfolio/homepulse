"use client";

import { useState } from "react";
import { CreditCard, Plus, ShieldCheck, FileText, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import {
  loadAgencyMasterSettings,
  saveAgencyMasterSettings,
  type PayerItem,
} from "@/lib/settings/agencySettingsStore";

export function PayerSetup() {
  const [payers, setPayers] = useState<PayerItem[]>(
    () => loadAgencyMasterSettings().payers
  );
  const [name, setName] = useState("");
  const [type, setType] = useState<PayerItem["type"]>("Commercial MCO");
  const [clearinghouse, setClearinghouse] = useState("Waystar");
  const [showAdd, setShowAdd] = useState(false);

  const persist = (next: PayerItem[]) => {
    setPayers(next);
    const current = loadAgencyMasterSettings();
    saveAgencyMasterSettings({ ...current, payers: next });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: PayerItem = {
      id: `pay-${Date.now()}`,
      name: name.trim(),
      type,
      clearinghouse,
      status: "Active",
    };
    persist([item, ...payers]);
    toast.success(`Added payer contract: ${item.name}`);
    setName("");
    setShowAdd(false);
  };

  const toggleStatus = (id: string) => {
    persist(
      payers.map((p) =>
        p.id === id
          ? { ...p, status: p.status === "Active" ? "Pending" : "Active" }
          : p
      )
    );
    toast.success("Payer EDI status updated.");
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Payer Setup &amp; Clearinghouses</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage accepted Medicaid waivers, MCOs, EDI switches, and private-pay billing rules.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="hp-primary-btn inline-flex items-center gap-2 px-4 py-2 text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showAdd ? "Close Form" : "Add Payer"}
        </button>
      </div>

      {showAdd && (
        <Card className="p-4 border-[#C7D2FE] bg-[#EEF2FF]/40">
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">Payer / MCO Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Molina Healthcare"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">Category</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PayerItem["type"])}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              >
                <option value="Government">Government</option>
                <option value="Commercial MCO">Commercial MCO</option>
                <option value="Direct">Direct</option>
              </select>
            </div>
            <div className="flex gap-2">
              <select
                value={clearinghouse}
                onChange={(e) => setClearinghouse(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              >
                <option value="Waystar">Waystar</option>
                <option value="Change Healthcare">Change Healthcare</option>
                <option value="Stripe">Stripe</option>
              </select>
              <button
                type="submit"
                className="bg-[#141D3C] text-white px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-3">
          {payers.map((payer) => (
            <Card key={payer.id} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    payer.type === "Government"
                      ? "bg-emerald-100 text-emerald-800"
                      : payer.type === "Direct"
                      ? "bg-purple-100 text-purple-800"
                      : "bg-[#EEF2FF] text-[#3F5BD9]"
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 text-sm">{payer.name}</h4>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                    <span>{payer.type}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#3F5BD9]" />
                      {payer.clearinghouse}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleStatus(payer.id)}
                  className={`px-2.5 py-1 text-[10px] uppercase tracking-wider font-bold rounded-full border cursor-pointer ${
                    payer.status === "Active"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  }`}
                >
                  {payer.status}
                </button>
                <button
                  type="button"
                  onClick={() => persist(payers.filter((p) => p.id !== payer.id))}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                  title="Remove payer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <div className="hp-light-hero p-5 rounded-2xl text-slate-900 space-y-4">
            <div>
              <h4 className="font-bold text-sm text-[#141D3C]">Clearinghouse Telemetry</h4>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {payers.filter((p) => p.status === "Active").length} active EDI payer routes connected.
              </p>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="bg-white/95 p-3 rounded-xl border border-slate-200/80 shadow-2xs flex justify-between items-center">
                <span className="flex items-center gap-2 font-semibold text-slate-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Waystar 837P/835
                </span>
                <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-[11px] font-semibold">Live</span>
              </div>
              <div className="bg-white/95 p-3 rounded-xl border border-slate-200/80 shadow-2xs flex justify-between items-center">
                <span className="flex items-center gap-2 font-semibold text-slate-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Stripe Private Pay
                </span>
                <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-[11px] font-semibold">Live</span>
              </div>
            </div>
            <div className="pt-1 flex items-center gap-2 text-[11px] text-slate-500">
              <FileText className="w-3.5 h-3.5 text-[#3F5BD9]" />
              Pre-Billing Scrub Gate enforced on all MCO claims
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
