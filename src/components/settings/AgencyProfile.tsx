"use client";

import { useState } from "react";
import { Building2, Save } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import {
  loadAgencyMasterSettings,
  saveAgencyMasterSettings,
  type AgencyProfileSettings,
} from "@/lib/settings/agencySettingsStore";

export function AgencyProfile() {
  const [form, setForm] = useState<AgencyProfileSettings>(
    () => loadAgencyMasterSettings().profile
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const current = loadAgencyMasterSettings();
    saveAgencyMasterSettings({ ...current, profile: form });
    setTimeout(() => {
      setIsSaving(false);
      toast.success("Agency Master Profile saved & persisted.");
    }, 250);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div>
        <h3 className="text-lg font-bold text-slate-900">Agency Profile</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage NPI, Tax ID, legal entity details, and primary operating headquarters.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="w-10 h-10 bg-[#EEF2FF] rounded-xl flex items-center justify-center">
              <Building2 className="w-5 h-5 text-[#3F5BD9]" />
            </div>
            <h4 className="font-semibold text-slate-900">Entity &amp; Billing Identifiers</h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Agency Legal Name</label>
              <input
                type="text"
                required
                value={form.legalName}
                onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/25"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Doing Business As (DBA)</label>
              <input
                type="text"
                value={form.dbaName}
                onChange={(e) => setForm({ ...form, dbaName: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/25"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">National Provider Identifier (NPI)</label>
              <input
                type="text"
                required
                value={form.npi}
                onChange={(e) => setForm({ ...form, npi: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums focus:bg-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Tax ID / EIN</label>
              <input
                type="password"
                value={form.taxId}
                onChange={(e) => setForm({ ...form, taxId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums focus:bg-white"
              />
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h4 className="font-semibold text-slate-900 border-b border-slate-100 pb-3">
            Primary HQ Location
          </h4>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Street Address</label>
              <input
                type="text"
                value={form.streetAddress}
                onChange={(e) => setForm({ ...form, streetAddress: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">City</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">State</label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">ZIP Code</label>
                <input
                  type="text"
                  value={form.zipCode}
                  onChange={(e) => setForm({ ...form, zipCode: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm tabular-nums focus:bg-white"
                />
              </div>
            </div>
          </div>
        </Card>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="hp-primary-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {isSaving ? "Saving..." : "Save Agency Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
