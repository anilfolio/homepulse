"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Plus, ListFilter, Kanban, CheckSquare } from "lucide-react";
import { useRouter } from "next/navigation";

import { Referral } from "../../components/referrals/types";
import { KpiCardsRow } from "../../components/referrals/KpiCardsRow";
import { PipelineBoard } from "../../components/referrals/PipelineBoard";
import { SourcePerformanceChart } from "../../components/referrals/SourcePerformanceChart";
import { OnlineReferralQueue } from "../../components/referrals/OnlineReferralQueue";
import { RecentlyDeclinedList } from "../../components/referrals/RecentlyDeclinedList";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

type ViewMode = "pipeline" | "list" | "tasks";

export default function ReferralsPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("pipeline");
  const router = useRouter();
  const { state, updateReferral } = useAgencyStore();

  const handleSetReferrals: React.Dispatch<React.SetStateAction<Referral[]>> = (updater) => {
    const nextList =
      typeof updater === "function" ? updater(state.referrals) : updater;
    nextList.forEach((nextRef) => {
      const prevRef = state.referrals.find((r) => r.id === nextRef.id);
      if (prevRef && prevRef !== nextRef) {
        updateReferral({ ...prevRef, ...nextRef });
      }
    });
  };

  return (
    <div className="w-full mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Referrals &amp; Intake</h2>
          <p className="text-sm text-text-secondary mt-1 tabular-nums">
            {state.referrals.length} live referral(s) synced across Partner, Intake, and Clinical Queues
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-white p-1 rounded-full border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)]">
            <button
              type="button"
              onClick={() => setViewMode("pipeline")}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                viewMode === "pipeline"
                  ? "bg-brand-teal/20 text-brand-teal"
                  : "text-slate-500 hover:text-slate-700"
              }`}
              title="Pipeline View"
            >
              <Kanban className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-brand-teal/20 text-brand-teal"
                  : "text-slate-500 hover:text-slate-700"
              }`}
              title="List View"
            >
              <ListFilter className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("tasks")}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                viewMode === "tasks"
                  ? "bg-brand-teal/20 text-brand-teal"
                  : "text-slate-500 hover:text-slate-700"
              }`}
              title="My Tasks"
            >
              <CheckSquare className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => router.push("/intake/referrals/new")}
            className="inline-flex items-center gap-2 bg-brand-teal hover:bg-teal-600 active:scale-95 transition-all text-white px-4 py-2.5 rounded-full text-sm font-medium shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Referral
          </button>
        </div>
      </div>

      <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
        <motion.div variants={item}>
          <KpiCardsRow />
        </motion.div>

        <motion.div variants={item}>
          <PipelineBoard
            viewMode={viewMode}
            referrals={state.referrals}
            setReferrals={handleSetReferrals}
          />
        </motion.div>

        <motion.div variants={item} className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            <SourcePerformanceChart />
          </div>
          <div className="xl:col-span-1 flex flex-col gap-6">
            <OnlineReferralQueue />
            <RecentlyDeclinedList />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
