"use client";

import { useState } from "react";
import { Stethoscope, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import {
  loadAgencyMasterSettings,
  saveAgencyMasterSettings,
  type ServiceLineItem,
} from "@/lib/settings/agencySettingsStore";

export function ServiceLines() {
  const [serviceLines, setServiceLines] = useState<ServiceLineItem[]>(
    () => loadAgencyMasterSettings().serviceLines
  );
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<"Non-Medical" | "Medical">("Non-Medical");
  const [billRate, setBillRate] = useState("35");
  const [payRate, setPayRate] = useState("22");
  const [showAdd, setShowAdd] = useState(false);

  const persist = (next: ServiceLineItem[]) => {
    setServiceLines(next);
    const current = loadAgencyMasterSettings();
    saveAgencyMasterSettings({ ...current, serviceLines: next });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    const item: ServiceLineItem = {
      id: `svc-${Date.now()}`,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      type,
      billRate: Number(billRate) || 30,
      payRate: Number(payRate) || 18,
      status: "Active",
    };
    persist([item, ...serviceLines]);
    toast.success(`Added service line ${item.code} (${item.name}).`);
    setCode("");
    setName("");
    setShowAdd(false);
  };

  const toggleStatus = (id: string) => {
    const next = serviceLines.map((s) =>
      s.id === id
        ? { ...s, status: s.status === "Active" ? ("Inactive" as const) : ("Active" as const) }
        : s
    );
    persist(next);
    toast.success("Service line status updated.");
  };

  const removeLine = (id: string) => {
    persist(serviceLines.filter((s) => s.id !== id));
    toast.info("Service line removed.");
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Service Lines &amp; Margin Rates</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure HCPCS/CPT codes and bill-to-pay rates used in agency gross margin analytics.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="hp-primary-btn inline-flex items-center gap-2 px-4 py-2 text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showAdd ? "Close Form" : "Add Service Line"}
        </button>
      </div>

      {showAdd && (
        <Card className="p-4 border-[#C7D2FE] bg-[#EEF2FF]/40">
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">HCPCS Code</label>
              <input
                type="text"
                required
                placeholder="e.g. T1020"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">Service Name</label>
              <input
                type="text"
                required
                placeholder="Respite Personal Care"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">Category</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as "Non-Medical" | "Medical")}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              >
                <option value="Non-Medical">Non-Medical</option>
                <option value="Medical">Medical</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">Bill / Pay ($/hr)</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  value={billRate}
                  onChange={(e) => setBillRate(e.target.value)}
                  className="w-1/2 px-2 py-2 rounded-xl border border-slate-200 bg-white text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={1}
                  value={payRate}
                  onChange={(e) => setPayRate(e.target.value)}
                  className="w-1/2 px-2 py-2 rounded-xl border border-slate-200 bg-white text-xs tabular-nums"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 bg-[#141D3C] text-white px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#57EAB6]" /> Save
            </button>
          </form>
        </Card>
      )}

      <Card noPadding className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Code / Name</th>
                <th className="px-5 py-3.5 font-semibold">Type</th>
                <th className="px-5 py-3.5 font-semibold text-right">Bill Rate</th>
                <th className="px-5 py-3.5 font-semibold text-right">Pay Rate</th>
                <th className="px-5 py-3.5 font-semibold text-right">Margin</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 tabular-nums">
              {serviceLines.map((svc) => {
                const marginPct =
                  svc.billRate > 0
                    ? Math.round(((svc.billRate - svc.payRate) / svc.billRate) * 100)
                    : 0;
                return (
                  <tr key={svc.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                          <Stethoscope className="w-4 h-4 text-slate-500" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{svc.code}</div>
                          <div className="text-xs text-slate-500">{svc.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2 py-0.5 text-[10px] uppercase tracking-wider font-semibold rounded-full border ${
                          svc.type === "Medical"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}
                      >
                        {svc.type}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900">
                      ${svc.billRate.toFixed(2)}/hr
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900">
                      ${svc.payRate.toFixed(2)}/hr
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-emerald-700">
                      {marginPct}%
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleStatus(svc.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                          svc.status === "Active" ? "text-emerald-700" : "text-slate-400"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            svc.status === "Active" ? "bg-emerald-500" : "bg-slate-300"
                          }`}
                        />
                        {svc.status}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => removeLine(svc.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Remove service line"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
