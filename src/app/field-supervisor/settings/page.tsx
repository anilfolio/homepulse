"use client";

import React, { useState } from "react";
import {
  User,
  MapPin,
  Bell,
  Save,
  CheckCircle2,
  Sliders,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import type { FieldSupervisorSettingsConfig } from "@/types/agency";

type FieldSettingsTab = "profile" | "supervision" | "notifications";

export default function FieldSupervisorSettingsPage() {
  const { currentUser } = useAuth();
  const { state, updateFieldSupervisorSettings } = useAgencyStore();
  const [activeTab, setActiveTab] = useState<FieldSettingsTab>("profile");
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [draft, setDraft] = useState<Partial<FieldSupervisorSettingsConfig>>({});

  const settings: FieldSupervisorSettingsConfig = {
    ...state.fieldSupervisorSettings,
    name: state.fieldSupervisorSettings.name || currentUser?.name || "Elena Rodriguez",
    email: state.fieldSupervisorSettings.email || currentUser?.email || "elena.rodriguez@homepulse.com",
    ...draft,
  };

  const setField = <K extends keyof FieldSupervisorSettingsConfig>(
    key: K,
    value: FieldSupervisorSettingsConfig[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateFieldSupervisorSettings(settings);
    setDraft({});
    setSavedSuccess(true);
    toast.success("Field Supervisor preferences saved across territory workspace.");
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white/80 backdrop-blur-xl p-4 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-brand-teal text-xs font-bold uppercase tracking-wider">
            <Sliders className="w-4 h-4" /> Field Supervisor Settings
          </div>
          <h1 className="text-xl font-bold text-gray-900 mt-0.5">Territory &amp; Supervisory Rules</h1>
          <p className="text-xs text-gray-500 mt-1">
            Configure supervisory visit cadence, unannounced audit targets, EVV exception alerts, and profile info.
          </p>
        </div>

        {savedSuccess && (
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-4 py-2 rounded-xl text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-brand-teal shrink-0" />
            <span>Settings saved!</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 lg:gap-6">
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] space-y-1 self-start">
          {([
            { id: "profile", label: "Supervisor Profile", icon: User, desc: "Identity & territory" },
            { id: "supervision", label: "Visit & EVV Rules", icon: MapPin, desc: "Cadence & exception thresholds" },
            { id: "notifications", label: "Field Alerts", icon: Bell, desc: "EVV, incidents & care plan" },
          ] as const).map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 cursor-pointer ${
                  isActive
                    ? "bg-brand-teal text-white shadow-xs font-bold"
                    : "text-gray-700 hover:bg-gray-50 hover:text-gray-900 font-medium"
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${isActive ? "text-white" : "text-brand-teal"}`} />
                <div>
                  <div className="text-xs font-bold leading-tight">{t.label}</div>
                  <div className={`text-[11px] mt-0.5 ${isActive ? "text-teal-100" : "text-gray-400 font-normal"}`}>
                    {t.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-3">
          {activeTab === "profile" && (
            <form onSubmit={handleSave} className="bg-white p-4 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div>
                  <h3 className="text-base font-bold text-gray-900">Supervisor Profile &amp; Zone</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Used on visit evaluation logs and field escalation records.</p>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-brand-teal hover:bg-brand-teal/90 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save Profile
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-800">Full Name</label>
                  <input
                    type="text"
                    value={settings.name}
                    onChange={(e) => setField("name", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-800">Title</label>
                  <input
                    type="text"
                    value={settings.title}
                    onChange={(e) => setField("title", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-800">Work Email</label>
                  <input
                    type="email"
                    value={settings.email}
                    onChange={(e) => setField("email", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-gray-800">Mobile / On-Call Phone</label>
                  <input
                    type="text"
                    value={settings.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="font-bold text-gray-800">Assigned Territory Corridor</label>
                  <input
                    type="text"
                    value={settings.territoryName}
                    onChange={(e) => setField("territoryName", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                  />
                </div>
              </div>
            </form>
          )}

          {activeTab === "supervision" && (
            <form onSubmit={handleSave} className="bg-white p-4 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div>
                  <h3 className="text-base font-bold text-gray-900">Supervisory Cadence &amp; EVV Rules</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Benchmarks displayed across your Field Supervisor KPIs.</p>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-brand-teal hover:bg-brand-teal/90 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save Rules
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 bg-gray-50/60 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-bold text-gray-900 block">Supervisory Visit Cadence</span>
                    <span className="text-[11px] text-gray-500">Maximum days between routine supervisory visits.</span>
                  </div>
                  <select
                    value={settings.supervisoryCadenceDays}
                    onChange={(e) => setField("supervisoryCadenceDays", e.target.value)}
                    className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg font-bold"
                  >
                    <option value="30">30 Days</option>
                    <option value="60">60 Days (Standard)</option>
                    <option value="90">90 Days</option>
                  </select>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-gray-50/60 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-bold text-gray-900 block">Unannounced Audit Target (%)</span>
                    <span className="text-[11px] text-gray-500">Annual compliance ratio of unannounced field checks.</span>
                  </div>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={settings.unannouncedTargetPct}
                    onChange={(e) => setField("unannouncedTargetPct", e.target.value)}
                    className="w-24 px-3 py-1.5 bg-white border border-gray-200 rounded-lg font-bold"
                  />
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-gray-50/60 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-bold text-gray-900 block">Auto-Escalate Urgent Findings to RN</span>
                    <span className="text-[11px] text-gray-500">Immediately route urgent field findings to Clinical Supervisor RN.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.autoEscalateUrgentFindings}
                    onChange={(e) => setField("autoEscalateUrgentFindings", e.target.checked)}
                    className="w-4 h-4 accent-brand-teal"
                  />
                </div>
              </div>
            </form>
          )}

          {activeTab === "notifications" && (
            <form onSubmit={handleSave} className="bg-white p-4 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand-teal" />
                  <h3 className="text-base font-bold text-gray-900">Real-Time Field Notifications</h3>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-brand-teal hover:bg-brand-teal/90 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save Alerts
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <label className="flex items-center justify-between p-3.5 bg-gray-50/70 rounded-xl border border-slate-200 cursor-pointer">
                  <div>
                    <span className="font-bold text-gray-900 block">EVV Geofence &amp; Clock Exceptions</span>
                    <span className="text-[11px] text-gray-500">Alert when a field caregiver clocks in outside geofence.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.emailEvvExceptions}
                    onChange={(e) => setField("emailEvvExceptions", e.target.checked)}
                    className="w-4 h-4 accent-brand-teal"
                  />
                </label>
                <label className="flex items-center justify-between p-3.5 bg-gray-50/70 rounded-xl border border-slate-200 cursor-pointer">
                  <div>
                    <span className="font-bold text-gray-900 block">Urgent Field Incident SMS</span>
                    <span className="text-[11px] text-gray-500">Immediate SMS ping on fall or safety incident submissions.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.smsUrgentIncidents}
                    onChange={(e) => setField("smsUrgentIncidents", e.target.checked)}
                    className="w-4 h-4 accent-brand-teal"
                  />
                </label>
                <label className="flex items-center justify-between p-3.5 bg-gray-50/70 rounded-xl border border-slate-200 cursor-pointer">
                  <div>
                    <span className="font-bold text-gray-900 block">Care Plan Review Reminders</span>
                    <span className="text-[11px] text-gray-500">Notify when supervisory reassessment window approaches.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.pushCarePlanAlerts}
                    onChange={(e) => setField("pushCarePlanAlerts", e.target.checked)}
                    className="w-4 h-4 accent-brand-teal"
                  />
                </label>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
