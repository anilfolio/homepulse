"use client";

import React, { useState } from "react";
import { Map, Server, AlertTriangle, CheckCircle2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import {
  loadAgencyMasterSettings,
  saveAgencyMasterSettings,
  type EvvStateConfig,
} from "@/lib/settings/agencySettingsStore";

export function EVVConfig() {
  const [configs, setConfigs] = useState<EvvStateConfig[]>(
    () => loadAgencyMasterSettings().evvConfigs
  );
  const [newStateName, setNewStateName] = useState("");
  const [newAggregator, setNewAggregator] = useState("Sandata");
  const [newProviderId, setNewProviderId] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const handleAddState = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStateName.trim() || !newProviderId.trim()) return;
    const item: EvvStateConfig = {
      id: `evv-${Date.now()}`,
      stateName: newStateName.trim(),
      aggregator: newAggregator,
      providerId: newProviderId.trim().toUpperCase(),
      status: "Connected",
      alertThresholdHours: 48,
    };
    const next = [...configs, item];
    setConfigs(next);
    const current = loadAgencyMasterSettings();
    saveAgencyMasterSettings({ ...current, evvConfigs: next });
    toast.success(`Connected EVV aggregator for ${item.stateName}.`);
    setNewStateName("");
    setNewProviderId("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">State EVV Configuration</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure Electronic Visit Verification (21st Century Cures Act) state aggregators.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="hp-primary-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Operating State
        </button>
      </div>

      {showAdd && (
        <Card className="p-4 border-[#C7D2FE] bg-[#EEF2FF]/40">
          <form onSubmit={handleAddState} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">State</label>
              <input
                type="text"
                required
                placeholder="e.g. Washington"
                value={newStateName}
                onChange={(e) => setNewStateName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">Aggregator</label>
              <select
                value={newAggregator}
                onChange={(e) => setNewAggregator(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              >
                <option value="HHAeXchange">HHAeXchange</option>
                <option value="Sandata">Sandata</option>
                <option value="Tellus">Tellus</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">Provider ID</label>
              <input
                type="text"
                required
                placeholder="PRV-901200"
                value={newProviderId}
                onChange={(e) => setNewProviderId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              className="bg-[#141D3C] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              Connect State EVV
            </button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {configs.map((cfg) => (
          <Card key={cfg.id} className="p-5 relative overflow-hidden">
            <div className="absolute top-4 right-4">
              <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[11px] font-bold rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> {cfg.status}
              </span>
            </div>

            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-11 h-11 bg-[#EEF2FF] rounded-xl flex items-center justify-center shrink-0">
                <Map className="w-5 h-5 text-[#3F5BD9]" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900">{cfg.stateName}</h4>
                <p className="text-xs text-slate-500">{cfg.aggregator}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Provider ID</span>
                <span className="font-mono font-semibold text-slate-800 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-slate-400" />
                  {cfg.providerId}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Transmission SLA Alert</span>
                <span className="font-semibold text-slate-800 tabular-nums">
                  {cfg.alertThresholdHours} hours
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-semibold text-amber-800 text-sm">EVV Compliance Warning Threshold</h4>
          <p className="text-xs text-amber-700 mt-0.5">
            Administrators are notified when EVV clock captures fail transmission beyond the state SLA window.
          </p>
        </div>
      </div>
    </div>
  );
}
