"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { toast } from "sonner";
import {
  ArrowLeft,
  User,
  MapPin,
  Clock,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Save,
  Navigation,
  FileText,
  AlertCircle,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import {
  calculateHoursBetween,
  formatTime24ToLabel,
} from "@/lib/scheduling/agencyShiftAdapter";

const SKILL_OPTIONS = ["CNA", "HHA", "Personal Care", "Hoyer", "Dementia", "Skilled RN"];

export default function CreateVisitPage() {
  const router = useRouter();
  const { state, createShift, autoAssignBestCaregiver } = useAgencyStore();

  const [clientId, setClientId] = useState(() => state.clients[0]?.id ?? "");
  const [addressOverride, setAddressOverride] = useState<string | null>(null);
  const [region, setRegion] = useState("Springfield North");
  const [visitDate, setVisitDate] = useState("2026-07-22");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [assignMode, setAssignMode] = useState("auto");
  const [requiredSkills, setRequiredSkills] = useState<string[]>(["CNA", "Personal Care"]);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedClient = state.clients.find((c) => c.id === clientId) ?? state.clients[0];
  const address =
    addressOverride ??
    (selectedClient ? `${selectedClient.address}, ${selectedClient.cityStateZip}` : "");

  const toggleSkill = (skill: string) => {
    setRequiredSkills((prev) =>
      prev.includes(skill)
        ? prev.length > 1
          ? prev.filter((s) => s !== skill)
          : prev
        : [...prev, skill]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;

    setIsSubmitting(true);
    const directCaregiverId =
      assignMode !== "auto" && assignMode !== "unfilled" ? assignMode : null;

    const created = createShift({
      clientId: selectedClient.id,
      caregiverId: directCaregiverId,
      scheduledStart: formatTime24ToLabel(startTime),
      scheduledEnd: formatTime24ToLabel(endTime),
      scheduledHours: calculateHoursBetween(startTime, endTime),
      requiredSkills,
      region,
      visitDate,
      visitNotes: notes,
    });

    if (created && assignMode === "auto") {
      autoAssignBestCaregiver(created.id);
    }

    toast.success(
      created
        ? `Visit ${created.shiftNumber} created for ${selectedClient.name}.`
        : "Unable to create visit."
    );
    router.push("/scheduler/dispatch/visits");
  };

  const estimatedHours = calculateHoursBetween(startTime, endTime);

  return (
    <div className="w-full animate-in fade-in duration-500 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <Link
            href="/scheduler/dispatch/visits"
            className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-[#3F5BD9] transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Visits
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Create New Dispatch Visit
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Schedule a live visit synchronized with Agency Dispatch, Caregiver Itinerary, and EVV Gate.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-5">
              <User className="w-5 h-5 text-[#6C88FF]" />
              Client &amp; Care Plan Context
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Client</label>
                <select
                  required
                  value={selectedClient?.id ?? ""}
                  onChange={(e) => {
                    setClientId(e.target.value);
                    setAddressOverride(null);
                  }}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/25 bg-white"
                >
                  {state.clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.serviceCode} ({c.authorizedUnitsRemaining}u left)
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Service Region</label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/25 bg-white"
                >
                  <option value="Springfield North">Springfield North</option>
                  <option value="Springfield South">Springfield South</option>
                  <option value="Downtown Hub">Downtown Hub</option>
                  <option value="North Valley">North Valley</option>
                </select>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-5">
              <Clock className="w-5 h-5 text-emerald-500" />
              Schedule &amp; Caregiver Assignment
            </h2>
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Date</label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="date"
                      required
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 text-sm bg-white"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Start Time</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl border border-slate-200 text-sm bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">End Time</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl border border-slate-200 text-sm bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Required Skills</label>
                <div className="flex flex-wrap gap-2">
                  {SKILL_OPTIONS.map((skill) => {
                    const active = requiredSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={clsx(
                          "px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer",
                          active
                            ? "bg-[#EEF2FF] text-[#3F5BD9] border-[#6C88FF]"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        )}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Assign Caregiver</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <select
                    value={assignMode}
                    onChange={(e) => setAssignMode(e.target.value)}
                    className="w-full pl-10 pr-8 py-3 rounded-xl border border-slate-200 text-sm bg-white appearance-none"
                  >
                    <option value="auto">Smart Auto-Match Best Compliant Caregiver</option>
                    <option value="unfilled">Leave Unfilled (Add to Open Shift Queue)</option>
                    {state.caregivers.map((cg) => (
                      <option key={cg.id} value={cg.id} disabled={!cg.complianceValid}>
                        {cg.name} ({cg.roleTitle} · {cg.weeklyHoursScheduled}/{cg.maxWeeklyHours}h)
                        {!cg.complianceValid ? " — Compliance Hold" : ""}
                      </option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                    <ChevronRight className="w-4 h-4 text-slate-400 rotate-90" />
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-amber-500" />
              Visit Notes &amp; Instructions
            </h2>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add special instructions, gate codes, or clinical handoff notes..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm bg-slate-50/50 focus:bg-white resize-none"
            />
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <MapPin className="w-5 h-5 text-rose-500" />
              Service Location
            </h2>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Address</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddressOverride(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                />
              </div>
              <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-3 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <p className="text-xs text-blue-800 font-medium leading-relaxed">
                  100m EVV geofence anchor is pre-linked to the client home coordinates.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Navigation className="w-4 h-4 text-[#6C88FF]" />
                <span>
                  Window: {formatTime24ToLabel(startTime)} – {formatTime24ToLabel(endTime)} ({estimatedHours}h)
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-[#141D3C] border-slate-800 text-white">
            <h3 className="font-semibold text-lg mb-4 text-white">Dispatch Summary</h3>
            <ul className="space-y-3 mb-6 text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#57EAB6] shrink-0 mt-0.5" />
                <span>Client: {selectedClient?.name ?? "Selecting..."}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#57EAB6] shrink-0 mt-0.5" />
                <span>Duration: {estimatedHours} billed hour(s)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#57EAB6] shrink-0 mt-0.5" />
                <span>
                  Dispatch:{" "}
                  {assignMode === "auto"
                    ? "Smart Auto-Match"
                    : assignMode === "unfilled"
                    ? "Open Shift Queue"
                    : "Direct Caregiver Assignment"}
                </span>
              </li>
            </ul>

            <button
              type="submit"
              disabled={isSubmitting || !selectedClient || !address}
              className="w-full py-3 rounded-xl bg-[#6C88FF] hover:bg-[#5B77EE] text-white font-semibold text-sm active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {isSubmitting ? "Creating Visit..." : "Confirm & Sync Visit"}
            </button>
          </Card>
        </div>
      </form>
    </div>
  );
}
