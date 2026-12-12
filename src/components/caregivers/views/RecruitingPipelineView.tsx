"use client";

import React, { useState } from "react";
import { PipelineBoard } from "@/components/caregivers/recruiting/PipelineBoard";
import { Search, Filter, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/components/ui/Card";
import { HP_BTN_PRIMARY, HP_BTN_SECONDARY } from "@/components/ui/actionStyles";
import { AddApplicantModal } from "@/components/caregivers/recruiting/AddApplicantModal";

export function RecruitingPipelineView() {
  const [isAddApplicantModalOpen, setIsAddApplicantModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3 max-w-xl">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search applicants by name, role, or skills..."
              className="w-full pl-9 pr-4 py-2.5 bg-white rounded-full border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal/20 focus:border-brand-teal transition-all"
            />
          </div>
          <button
            type="button"
            onClick={() => toast.info("Filters functionality coming soon")}
            className={HP_BTN_SECONDARY}
          >
            <Filter className="w-4 h-4 text-slate-400" />
            Filters
          </button>
        </div>
        <button
          type="button"
          onClick={() => setIsAddApplicantModalOpen(true)}
          className={cn(HP_BTN_PRIMARY, "self-start sm:self-auto")}
        >
          <Plus className="w-4 h-4" />
          Add Applicant
        </button>
      </div>

      <PipelineBoard onAddApplicant={() => setIsAddApplicantModalOpen(true)} />

      <AddApplicantModal
        isOpen={isAddApplicantModalOpen}
        onClose={() => setIsAddApplicantModalOpen(false)}
      />
    </div>
  );
}
