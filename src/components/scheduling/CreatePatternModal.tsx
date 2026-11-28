"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { User, Calendar, Clock, Repeat, ChevronDown, BellRing } from "lucide-react";
import clsx from "clsx";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export interface PatternGeneratePayload {
  clientId: string;
  caregiverId: string | null;
  days: string[];
  startTime: string;
  endTime: string;
  autoBroadcast: boolean;
}

interface PatternSpec {
  clientId?: string;
  caregiverId?: string | null;
  patientName: string;
  rule: string;
  autoBroadcast: boolean;
}

interface CreatePatternModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSavePattern?: (payload: PatternGeneratePayload) => void;
  pattern?: PatternSpec | null;
}

const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function CreatePatternFormBody({
  onClose,
  onSavePattern,
  pattern,
}: {
  onClose: () => void;
  onSavePattern?: (payload: PatternGeneratePayload) => void;
  pattern?: PatternSpec | null;
}) {
  const { state } = useAgencyStore();
  const [selectedDays, setSelectedDays] = useState<string[]>(() => {
    if (pattern) {
      const days = DAYS_OF_WEEK.filter((d) => pattern.rule.includes(d));
      if (days.length > 0) return days;
    }
    return ["Mon", "Wed", "Fri"];
  });
  const [autoBroadcast, setAutoBroadcast] = useState(() =>
    pattern ? pattern.autoBroadcast : true
  );
  const [clientId, setClientId] = useState(() => {
    if (pattern) {
      const matched =
        (pattern.clientId && state.clients.find((c) => c.id === pattern.clientId)) ||
        state.clients.find((c) => c.name === pattern.patientName);
      if (matched) return matched.id;
    }
    return state.clients[0]?.id ?? "";
  });
  const [caregiverId, setCaregiverId] = useState<string>(
    () => pattern?.caregiverId || "auto"
  );
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day]
    );
  };

  const handleSave = () => {
    if (!clientId) {
      onClose();
      return;
    }
    onSavePattern?.({
      clientId,
      caregiverId: caregiverId === "auto" ? null : caregiverId,
      days: selectedDays,
      startTime,
      endTime,
      autoBroadcast,
    });
    onClose();
  };

  return (
    <div className="space-y-4 pt-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <User className="w-4 h-4 text-slate-400" /> Client
          </label>
          <div className="relative">
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full appearance-none bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/25 font-medium cursor-pointer"
            >
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.authorizedUnitsRemaining}u auth)
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-slate-400">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <User className="w-4 h-4 text-slate-400" /> Primary Caregiver
          </label>
          <div className="relative">
            <select
              value={caregiverId}
              onChange={(e) => setCaregiverId(e.target.value)}
              className="w-full appearance-none bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/25 font-medium cursor-pointer"
            >
              <option value="auto">Smart Auto-Match Pool</option>
              {state.caregivers.map((cg) => (
                <option key={cg.id} value={cg.id} disabled={!cg.complianceValid}>
                  {cg.name} ({cg.weeklyHoursScheduled}/{cg.maxWeeklyHours}h)
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-slate-400">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2 md:col-span-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Calendar className="w-4 h-4 text-slate-400" /> Days of Week ({selectedDays.length} selected)
          </label>
          <div className="flex flex-wrap gap-2">
            {DAYS_OF_WEEK.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={clsx(
                  "flex-1 min-w-[3rem] py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border cursor-pointer",
                  selectedDays.includes(day)
                    ? "bg-[#141D3C] text-white border-[#141D3C]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-[#6C88FF]/40"
                )}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Clock className="w-4 h-4 text-slate-400" /> Start Time
          </label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl px-4 py-3 font-medium"
          />
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Clock className="w-4 h-4 text-slate-400" /> End Time
          </label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl px-4 py-3 font-medium"
          />
        </div>
      </div>

      <div className="pt-2">
        <div
          onClick={() => setAutoBroadcast(!autoBroadcast)}
          className={clsx(
            "flex items-start gap-3 p-3 rounded-2xl border transition-all cursor-pointer",
            autoBroadcast
              ? "bg-emerald-50/60 border-emerald-200"
              : "bg-slate-50 border-slate-200"
          )}
        >
          <div className="mt-0.5 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={autoBroadcast}
              className={clsx(
                "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                autoBroadcast ? "bg-emerald-500" : "bg-slate-300"
              )}
            >
              <span
                className={clsx(
                  "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                  autoBroadcast ? "translate-x-6" : "translate-x-1"
                )}
              />
            </button>
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900 flex flex-wrap items-center gap-2">
              Enable Unfilled Shift Auto-Broadcaster
              {autoBroadcast && (
                <span className="flex items-center gap-1 text-[10px] bg-emerald-100 text-emerald-700 px-2 py-1 rounded-md uppercase tracking-wider font-semibold">
                  <BellRing className="w-3 h-3" /> Active
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Automatically runs Smart Match when generating slots without an assigned primary caregiver.
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900 border border-slate-300 bg-white hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="hp-primary-btn px-5 py-2.5 text-sm font-semibold flex items-center gap-2 cursor-pointer"
        >
          <Calendar className="w-4 h-4" />
          {pattern ? "Save & Generate Shifts" : "Generate Pattern Shifts"}
        </button>
      </div>
    </div>
  );
}

export function CreatePatternModal({
  isOpen,
  onClose,
  onSavePattern,
  pattern,
}: CreatePatternModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={pattern ? "Edit Recurring Pattern" : "Create Recurring Pattern"}
      description="Generates real recurring visit slots tied to authorized client care plans."
      icon={
        <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-[#3F5BD9]">
          <Repeat className="w-4 h-4" />
        </div>
      }
      maxWidth="xl"
    >
      {isOpen && (
        <CreatePatternFormBody
          key={pattern?.clientId ?? pattern?.patientName ?? "new-pattern"}
          onClose={onClose}
          onSavePattern={onSavePattern}
          pattern={pattern}
        />
      )}
    </Modal>
  );
}
