"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  Star,
  ShieldAlert,
  ArrowRight,
  Edit2,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Card, cn } from "@/components/ui/Card";
import { CaregiverKpiStrip } from "@/components/caregivers/CaregiverKpiStrip";
import { AddCaregiverModal } from "@/components/caregivers/AddCaregiverModal";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { AgencyCaregiver } from "@/types/agency";

export default function CaregiverRosterPage() {
  const { state, updateCaregiver, deleteCaregiver } = useAgencyStore();
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCg, setEditingCg] = useState<AgencyCaregiver | null>(null);
  const [editRate, setEditRate] = useState("22");
  const [editMaxHrs, setEditMaxHrs] = useState("40");
  const [editCompliant, setEditCompliant] = useState(true);

  const caregiversList = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return state.caregivers.filter(
      (cg) =>
        !q ||
        cg.name.toLowerCase().includes(q) ||
        cg.roleTitle.toLowerCase().includes(q) ||
        cg.skills.some((s) => s.toLowerCase().includes(q))
    );
  }, [searchQuery, state.caregivers]);

  const openEditModal = (cg: AgencyCaregiver) => {
    setEditingCg(cg);
    setEditRate(String(cg.hourlyRate));
    setEditMaxHrs(String(cg.maxWeeklyHours));
    setEditCompliant(cg.complianceValid);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCg) return;
    updateCaregiver(editingCg.id, {
      hourlyRate: Number(editRate) || editingCg.hourlyRate,
      maxWeeklyHours: Number(editMaxHrs) || editingCg.maxWeeklyHours,
      complianceValid: editCompliant,
    });
    toast.success(`Updated ${editingCg.name} — synced across Scheduling, Overtime & Payroll.`);
    setEditingCg(null);
  };

  const handleDelete = (cg: AgencyCaregiver) => {
    deleteCaregiver(cg.id);
    toast.warning(`Removed ${cg.name}; active shifts reopened for dispatch.`);
  };

  const getAssignedCount = (cgId: string) =>
    state.visits.filter((v) => v.caregiverId === cgId).length;

  return (
    <div className="w-full mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Caregiver Roster &amp; Admin CRUD</h2>
          <p className="text-sm text-text-secondary mt-1 tabular-nums">
            {caregiversList.length} live caregiver(s) synced across Scheduling, EVV, and Payroll.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-brand-teal text-white text-sm font-semibold px-4 py-2.5 rounded-full hover:bg-teal-700 transition-colors shadow-sm whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Caregiver
        </button>
      </div>

      <CaregiverKpiStrip />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 mt-4">
        <div className="relative flex-1 max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search caregivers by name, role, or skills..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white rounded-full border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/25"
          />
        </div>
        <div className="flex items-center bg-white p-1 rounded-full border border-slate-200 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={cn(
              "p-2 rounded-full transition-all cursor-pointer",
              viewMode === "grid"
                ? "bg-[#EEF2FF] text-[#3F5BD9]"
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={cn(
              "p-2 rounded-full transition-all cursor-pointer",
              viewMode === "table"
                ? "bg-[#EEF2FF] text-[#3F5BD9]"
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {viewMode === "grid" ? (
          <motion.div
            key="grid"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5 tabular-nums"
          >
            {caregiversList.map((cg) => (
              <Card key={cg.id} className="p-4 flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={cg.avatarUrl}
                        alt={cg.name}
                        fallback={cg.name.substring(0, 2)}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 truncate">{cg.name}</h3>
                        <p className="text-xs text-slate-500 truncate">{cg.roleTitle}</p>
                      </div>
                    </div>
                    <Badge variant={cg.complianceValid ? "success" : "error"}>
                      {cg.complianceValid ? "Compliant" : "Hold"}
                    </Badge>
                  </div>

                  <div className="space-y-2 text-xs mb-4">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Pay / Cap</span>
                      <span className="font-semibold text-slate-900">
                        ${cg.hourlyRate}/hr · {cg.weeklyHoursScheduled}/{cg.maxWeeklyHours}h
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Rating</span>
                      <span className="flex items-center gap-1 font-semibold text-slate-800">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {cg.rating.toFixed(1)}
                      </span>
                    </div>
                    <div className="pt-1 flex flex-wrap gap-1">
                      {cg.skills.slice(0, 3).map((skill) => (
                        <span
                          key={skill}
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(cg)}
                    className="text-xs font-semibold text-[#3F5BD9] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDelete(cg)}
                      className="text-xs font-semibold text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                    {!cg.id.startsWith("cg-1") && (
                      <Link
                        href="/scheduler/caregivers/availability"
                        className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                      >
                        Matrix <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="table"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden tabular-nums"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Caregiver</th>
                    <th className="px-5 py-3.5">Compliance</th>
                    <th className="px-5 py-3.5">Pay Rate</th>
                    <th className="px-5 py-3.5">Weekly Hours</th>
                    <th className="px-5 py-3.5">Assigned Visits</th>
                    <th className="px-5 py-3.5">Rating</th>
                    <th className="px-5 py-3.5 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {caregiversList.map((cg) => (
                    <tr key={cg.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={cg.avatarUrl}
                            alt={cg.name}
                            fallback={cg.name.substring(0, 2)}
                            size="sm"
                          />
                          <div>
                            <div className="font-semibold text-slate-900">{cg.name}</div>
                            <div className="text-xs text-slate-500">{cg.roleTitle}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={cg.complianceValid ? "success" : "error"}>
                          <ShieldAlert className="w-3 h-3" />
                          {cg.complianceValid ? "Dispatch Eligible" : "Compliance Hold"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        ${cg.hourlyRate}/hr
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {cg.weeklyHoursScheduled} / {cg.maxWeeklyHours}h
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {getAssignedCount(cg.id)} Active
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {cg.rating.toFixed(1)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(cg)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EEF2FF] text-[#3F5BD9] text-xs font-semibold hover:bg-[#E0E7FF] cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cg)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AddCaregiverModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />

      {editingCg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit {editingCg.name}</h3>
                <p className="text-xs text-slate-500">
                  Changes sync live to Dispatch Guardrails, Overtime &amp; Payroll.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCg(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Hourly Rate ($/hr)
                </label>
                <input
                  type="number"
                  min={12}
                  value={editRate}
                  onChange={(e) => setEditRate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Max Weekly Hrs
                </label>
                <input
                  type="number"
                  min={10}
                  max={70}
                  value={editMaxHrs}
                  onChange={(e) => setEditMaxHrs(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm tabular-nums"
                />
              </div>
            </div>
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={editCompliant}
                onChange={(e) => setEditCompliant(e.target.checked)}
                className="w-4 h-4 accent-[#141D3C]"
              />
              <span>Credentials Valid (Eligible for Dispatch)</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCg(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="hp-primary-btn px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
