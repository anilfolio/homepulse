"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HRNavHeader, HrNavTab } from "@/components/caregivers/HRNavHeader";
import { CaregiverRosterView } from "@/components/caregivers/views/CaregiverRosterView";
import { RecruitingPipelineView } from "@/components/caregivers/views/RecruitingPipelineView";
import { OnboardingDocsView } from "@/components/caregivers/views/OnboardingDocsView";
import { TimeOffRequestsView } from "@/components/caregivers/views/TimeOffRequestsView";

interface CaregiversWorkspaceProps {
  initialTab: HrNavTab;
}

export function CaregiversWorkspace({ initialTab }: CaregiversWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<HrNavTab>(initialTab);
  const [prevInitialTab, setPrevInitialTab] = useState<HrNavTab>(initialTab);

  if (initialTab !== prevInitialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(initialTab);
  }

  return (
    <div className="w-full mx-auto space-y-6">
      <HRNavHeader activeTab={activeTab} onTabSelect={setActiveTab} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        >
          {activeTab === "roster" && <CaregiverRosterView />}
          {activeTab === "recruiting" && <RecruitingPipelineView />}
          {activeTab === "onboarding" && <OnboardingDocsView />}
          {activeTab === "time-off" && <TimeOffRequestsView />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
