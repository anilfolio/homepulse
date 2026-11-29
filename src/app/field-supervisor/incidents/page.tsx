"use client";

import React, { Suspense, useState } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { toast } from "sonner";
import { Save, ShieldAlert, CheckCircle } from "lucide-react";
import { RecentIncidentsFiled } from "@/components/supervisor/RecentIncidentsFiled";
import { useRouter, useSearchParams } from "next/navigation";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import type { IncidentCategory } from "@/types/incidents";

const INCIDENT_TYPES: IncidentCategory[] = [
  "Fall",
  "Injury",
  "Medication Error",
  "Emergency",
  "Missed Visit",
  "Late Visit",
  "Complaint",
  "Aggressive Behavior",
  "Abuse",
  "Neglect",
  "HIPAA Breach",
];

function IncidentsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, reportIncident } = useAgencyStore();
  const initialClientParam = searchParams.get("client") || "";

  const defaultClient =
    state.clients.find((c) => c.name.toLowerCase() === initialClientParam.toLowerCase()) ??
    state.clients[0];

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [formData, setFormData] = useState({
    type: "Fall" as IncidentCategory,
    date: new Date().toISOString().split("T")[0],
    time: "14:15",
    location: defaultClient?.address || "Patient Home — Hallway",
    clientId: defaultClient?.id ?? "",
    caregiverName: state.caregivers[0]?.name ?? "Maria Santos, CNA",
    description: "",
    actionTaken: "",
    notifiedRN: true,
    notifiedFamily: false,
    notifiedPhysician: false,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const matchedClient =
      state.clients.find((c) => c.id === formData.clientId) ?? state.clients[0];
    const fullDescription = [
      formData.description.trim(),
      formData.actionTaken.trim() ? `Immediate Action: ${formData.actionTaken.trim()}` : "",
      formData.notifiedFamily ? "Family/Emergency contact notified." : "",
      formData.notifiedPhysician ? "Physician/EMS notified." : "",
    ]
      .filter(Boolean)
      .join(" ");

    reportIncident({
      type: formData.type,
      patientName: matchedClient?.name ?? "Assigned Client",
      patientId: matchedClient?.id,
      caregiverName: formData.caregiverName,
      location: formData.location.trim() || "Patient Residence",
      description: fullDescription,
      incidentDate: `${formData.date}T${formData.time || "12:00"}:00`,
      notifySupervisor: formData.notifiedRN,
    });

    setIsSubmitting(false);
    setShowSuccess(true);
    toast.success("Incident Report filed & routed to Clinical RN & QA Compliance.");

    setTimeout(() => {
      setShowSuccess(false);
      router.push("/field-supervisor");
    }, 1500);
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-4">
      <div className="bg-white/80 backdrop-blur-xl p-4 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight">Report a Field Incident</h1>
          <p className="text-xs text-slate-500 font-normal mt-1">
            Document a safety concern, hazard, or critical event. Persists directly to Clinical RN &amp; QA Compliance queues.
          </p>
        </div>
      </div>

      {showSuccess ? (
        <Card className="flex flex-col bg-emerald-50/50 backdrop-blur-xl rounded-2xl border border-emerald-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)] relative overflow-hidden">
          <div className="p-8 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center shadow-sm">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Report Submitted &amp; Synced</h2>
              <p className="text-slate-600 mt-1 text-sm">
                Your incident report has been routed to Clinical Supervisor RN, QA Compliance, and State Deadline tracking.
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Card className="flex flex-col h-full bg-white backdrop-blur-xl rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)] relative overflow-hidden">
            <CardHeader
              title={
                <span className="text-base text-slate-800 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-accent-red" /> Incident Intake Form
                </span>
              }
              className="border-b border-slate-100 bg-slate-50/50 px-4 py-3 mb-0"
            />
            <div className="p-4 pt-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Incident Category</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as IncidentCategory })}
                    className="w-full text-sm px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal"
                  >
                    {INCIDENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Client Involved</label>
                  <select
                    required
                    value={formData.clientId}
                    onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                    className="w-full text-sm px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal"
                  >
                    {state.clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.payer})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Date of Incident</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full text-sm px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Time of Incident</label>
                  <input
                    type="time"
                    required
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    className="w-full text-sm px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Caregiver Involved</label>
                  <select
                    required
                    value={formData.caregiverName}
                    onChange={(e) => setFormData({ ...formData, caregiverName: e.target.value })}
                    className="w-full text-sm px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal"
                  >
                    {state.caregivers.map((cg) => (
                      <option key={cg.id} value={cg.name}>
                        {cg.name} ({cg.roleTitle})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Location (e.g., Bedroom, Hallway)</label>
                  <input
                    type="text"
                    required
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full text-sm px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Factual Description of the Event</label>
                <textarea
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full text-sm px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal resize-none"
                  placeholder="Describe exactly what happened, objectively..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Immediate Action Taken</label>
                <textarea
                  required
                  rows={3}
                  value={formData.actionTaken}
                  onChange={(e) => setFormData({ ...formData, actionTaken: e.target.value })}
                  className="w-full text-sm px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal resize-none"
                  placeholder="What did you do immediately to ensure safety?"
                />
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <label className="text-sm font-semibold text-slate-700">Notification Chain</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 px-3 py-2 bg-white border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.notifiedRN}
                      onChange={(e) => setFormData({ ...formData, notifiedRN: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-brand-teal accent-brand-teal"
                    />
                    <span className="text-xs font-semibold text-slate-700">Clinical Supervisor (RN) notified</span>
                  </label>
                  <label className="flex items-center gap-3 px-3 py-2 bg-white border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.notifiedFamily}
                      onChange={(e) => setFormData({ ...formData, notifiedFamily: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-brand-teal accent-brand-teal"
                    />
                    <span className="text-xs font-semibold text-slate-700">Client&apos;s Family / Emergency Contact notified</span>
                  </label>
                  <label className="flex items-center gap-3 px-3 py-2 bg-white border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.notifiedPhysician}
                      onChange={(e) => setFormData({ ...formData, notifiedPhysician: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-brand-teal accent-brand-teal"
                    />
                    <span className="text-xs font-semibold text-slate-700">Physician / EMS notified (if applicable)</span>
                  </label>
                </div>
              </div>
            </div>
          </Card>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-4 py-2 text-sm rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm rounded-xl bg-accent-red text-white font-semibold shadow-[0_6px_32px_rgba(0,0,0,0.06)] hover:bg-accent-red/90 transition-colors flex items-center gap-2 cursor-pointer"
            >
              {isSubmitting ? "Submitting..." : <><Save className="w-4 h-4" /> Submit Incident</>}
            </button>
          </div>
        </form>
      )}

      <div className="pt-4 border-t border-slate-200">
        <RecentIncidentsFiled />
      </div>
    </div>
  );
}

export default function IncidentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading Incident Intake...</div>}>
      <IncidentsPageContent />
    </Suspense>
  );
}
