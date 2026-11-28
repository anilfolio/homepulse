"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { X } from "lucide-react";
import { toast } from "sonner";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

interface AddCaregiverModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ROLE_LABELS: Record<string, { roleTitle: string; cred: string }> = {
  hha: { roleTitle: "Home Health Aide (HHA)", cred: "HHA" },
  cna: { roleTitle: "Certified Nursing Assistant (CNA)", cred: "CNA" },
  rn: { roleTitle: "Registered Nurse (RN)", cred: "RN" },
  lpn: { roleTitle: "Licensed Practical Nurse (LPN)", cred: "LPN" },
  pt: { roleTitle: "Physical Therapist (PT)", cred: "PT" },
};

export function AddCaregiverModal({ isOpen, onClose }: AddCaregiverModalProps) {
  const { addCaregiver } = useAgencyStore();
  const [name, setName] = useState("");
  const [roleKey, setRoleKey] = useState("hha");
  const [hourlyRate, setHourlyRate] = useState("22");
  const [maxWeeklyHours, setMaxWeeklyHours] = useState("40");
  const [skills, setSkills] = useState<string[]>(["Personal Care", "CPR"]);
  const [currentSkill, setCurrentSkill] = useState("");

  const handleAddSkill = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && currentSkill.trim()) {
      e.preventDefault();
      if (!skills.includes(currentSkill.trim())) {
        setSkills([...skills, currentSkill.trim()]);
      }
      setCurrentSkill("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const roleMeta = ROLE_LABELS[roleKey] ?? ROLE_LABELS.hha;
    addCaregiver({
      name: name.trim(),
      roleTitle: roleMeta.roleTitle,
      credentials: [roleMeta.cred, "CPR"],
      skills: skills.length > 0 ? skills : ["Personal Care"],
      hourlyRate: Number(hourlyRate) || 22,
      maxWeeklyHours: Number(maxWeeklyHours) || 40,
      complianceValid: true,
    });
    toast.success(`${name.trim()} added to Agency Caregiver Roster & synced to Dispatch/Payroll.`);
    setName("");
    setSkills(["Personal Care", "CPR"]);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New Caregiver"
      description="Syncs immediately to Caregiver Roster, Smart Scheduling Dispatch, and Payroll."
      maxWidth="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-full hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-caregiver-form"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#141D3C] rounded-full hover:bg-[#1E2B58] cursor-pointer"
          >
            Save &amp; Sync Caregiver
          </button>
        </>
      }
    >
      <form id="add-caregiver-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
              placeholder="e.g. Sarah Connor, CNA"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Clinical Role</label>
            <select
              value={roleKey}
              onChange={(e) => setRoleKey(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
            >
              <option value="hha">Home Health Aide (HHA)</option>
              <option value="cna">Certified Nursing Assistant (CNA)</option>
              <option value="rn">Registered Nurse (RN)</option>
              <option value="lpn">Licensed Practical Nurse (LPN)</option>
              <option value="pt">Physical Therapist (PT)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Pay Rate ($/hr)</label>
            <input
              type="number"
              min={12}
              max={150}
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Weekly Max Hours (OT Cap)</label>
            <input
              type="number"
              min={10}
              max={60}
              value={maxWeeklyHours}
              onChange={(e) => setMaxWeeklyHours(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700">Dispatch Skills</label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#EEF2FF] text-[#3F5BD9]"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => setSkills(skills.filter((s) => s !== skill))}
                  className="cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <input
            type="text"
            value={currentSkill}
            onChange={(e) => setCurrentSkill(e.target.value)}
            onKeyDown={handleAddSkill}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
            placeholder="Type a skill (e.g. Hoyer, Dementia) and press Enter"
          />
        </div>
      </form>
    </Modal>
  );
}
