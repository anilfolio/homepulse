"use client";

import React, { useState } from "react";
import { X, Calendar, MapPin, FileText, User, Sparkles, ShieldAlert } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import clsx from "clsx";
import type { Shift } from "@/lib/scheduling/mockData";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

const AVAILABLE_SKILLS = ["CNA", "HHA", "Personal Care", "Hoyer", "Dementia", "Skilled RN"];
const REGIONS = ["Springfield North", "Springfield South", "Downtown Hub", "North Valley"];

interface CreateShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (newShift: Shift, options?: { autoMatch?: boolean }) => void;
}

export function CreateShiftModal({ isOpen, onClose, onCreate }: CreateShiftModalProps) {
  const { state } = useAgencyStore();
  const [selectedClientId, setSelectedClientId] = useState(() => state.clients[0]?.id ?? "");
  const [addressOverride, setAddressOverride] = useState<string | null>(null);
  const [region, setRegion] = useState(REGIONS[0]);
  const [date, setDate] = useState("2026-07-22");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [selectedSkills, setSelectedSkills] = useState<string[]>(["CNA", "Personal Care"]);
  const [assignMode, setAssignMode] = useState<string>("auto");
  const [notes, setNotes] = useState("");

  const activeClient =
    state.clients.find((c) => c.id === selectedClientId) ?? state.clients[0];
  const address =
    addressOverride ??
    (activeClient ? `${activeClient.address}, ${activeClient.cityStateZip}` : "");

  if (!isOpen) return null;

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill)
        ? prev.length > 1
          ? prev.filter((s) => s !== skill)
          : prev
        : [...prev, skill]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const client = activeClient;
    if (!client) return;

    const shiftDate = date || "2026-07-22";
    const startIso = `${shiftDate}T${startTime}:00`;
    const endIso = `${shiftDate}T${endTime}:00`;
    const autoMatch = assignMode === "auto";
    const assignedCaregiverId =
      assignMode !== "unfilled" && assignMode !== "auto" ? assignMode : null;
    const assignedCg = assignedCaregiverId
      ? state.caregivers.find((cg) => cg.id === assignedCaregiverId)
      : undefined;

    const newShift: Shift = {
      id: `s-new-${Date.now()}`,
      patientId: client.id,
      patientName: client.name,
      patientAddress: address || `${client.address}, ${client.cityStateZip}`,
      requiredSkills: selectedSkills,
      startTime: startIso,
      endTime: endIso,
      status: assignedCaregiverId ? "Confirmed" : "Unfilled",
      region,
      assignedCaregiverId,
      assignedCaregiverName: assignedCg?.name,
      shiftNumber: `SH-${Math.floor(500 + Math.random() * 499)}`,
      notes,
    };

    onCreate(newShift, { autoMatch });
    onClose();
    setNotes("");
    setAssignMode("auto");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[94vw] sm:w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden flex flex-col max-h-[85vh]"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-[#141D3C] text-white">
              <div>
                <h2 className="text-base font-bold">Schedule New Visit Shift</h2>
                <p className="text-[11px] text-slate-300">
                  Syncs directly to Agency Dispatch, Caregiver Itinerary, and EVV Gate
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <form id="create-shift-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Client / Patient
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <select
                        required
                        value={activeClient?.id ?? ""}
                        onChange={(e) => {
                          setSelectedClientId(e.target.value);
                          setAddressOverride(null);
                        }}
                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#6C88FF]"
                      >
                        {state.clients.map((client) => (
                          <option key={client.id} value={client.id}>
                            {client.name} ({client.authorizedUnitsRemaining}u left)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Region / Zone
                    </label>
                    <select
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#6C88FF]"
                    >
                      {REGIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {activeClient && activeClient.authorizedUnitsRemaining <= 12 && (
                  <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Authorization notice: {activeClient.name} has{" "}
                      <strong>{activeClient.authorizedUnitsRemaining}</strong> units left ({activeClient.authNumber}).
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Service Address
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddressOverride(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6C88FF]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Visit Date
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6C88FF]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6C88FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6C88FF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Required Caregiver Skills
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {AVAILABLE_SKILLS.map((skill) => {
                      const active = selectedSkills.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => toggleSkill(skill)}
                          className={clsx(
                            "px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer",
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

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Dispatch Assignment
                  </label>
                  <div className="relative">
                    <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6C88FF]" />
                    <select
                      value={assignMode}
                      onChange={(e) => setAssignMode(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#6C88FF]"
                    >
                      <option value="auto">Smart Auto-Match Best Compliant Caregiver</option>
                      <option value="unfilled">Leave in Unfilled Queue (Manual Dispatch)</option>
                      {state.caregivers.map((cg) => (
                        <option key={cg.id} value={cg.id} disabled={!cg.complianceValid}>
                          {cg.name} ({cg.weeklyHoursScheduled}/{cg.maxWeeklyHours}h)
                          {!cg.complianceValid ? " — Compliance Hold" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Care Notes / Instructions
                  </label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6C88FF] min-h-[68px]"
                      placeholder="Gate codes, transfer precautions, dietary notes..."
                    />
                  </div>
                </div>
              </form>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="create-shift-form"
                className="hp-primary-btn px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Create & Sync Shift
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
