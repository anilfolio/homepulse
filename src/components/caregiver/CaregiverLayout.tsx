"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { toast } from "sonner";
import { Sidebar } from "@/components/layout/Sidebar";
import { SessionSecurityGuard } from "@/components/layout/SessionSecurityGuard";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import {
  filterCaregiverAssignedVisits,
  resolveActiveCaregiver,
} from "@/lib/caregiver/caregiverScope";
import { CaregiverTopBar } from "./CaregiverTopBar";
import { OfflineSyncBanner } from "./OfflineSyncBanner";
import { PageTransition } from "@/components/ui/PageTransition";

interface CaregiverLayoutProps {
  children: React.ReactNode;
  isClockedIn?: boolean;
  activeClientName?: string;
  pendingSyncCount?: number;
}

export function CaregiverLayout({
  children,
  isClockedIn: isClockedInProp,
  activeClientName: activeClientNameProp,
  pendingSyncCount: pendingSyncCountProp,
}: CaregiverLayoutProps) {
  const { currentUser } = useAuth();
  const { state, getClientById, syncOfflineEvvQueue } = useAgencyStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const activeCaregiver = useMemo(
    () => resolveActiveCaregiver(currentUser, state.caregivers),
    [currentUser, state.caregivers]
  );

  const assignedVisits = useMemo(
    () => filterCaregiverAssignedVisits(state.visits, activeCaregiver?.id),
    [state.visits, activeCaregiver?.id]
  );

  const inProgressVisit = useMemo(
    () => assignedVisits.find((v) => v.status === "In Progress"),
    [assignedVisits]
  );

  const nextScheduledVisit = useMemo(
    () =>
      assignedVisits.find((v) => v.visitDateLabel === "Today" && v.status === "Scheduled") ??
      assignedVisits.find((v) => v.status === "Scheduled"),
    [assignedVisits]
  );

  const liveClient = useMemo(() => {
    const target = inProgressVisit ?? nextScheduledVisit;
    return target ? getClientById(target.clientId) : undefined;
  }, [inProgressVisit, nextScheduledVisit, getClientById]);

  const realPendingSync = useMemo(
    () => state.offlineEvvQueue.filter((r) => !r.synced).length,
    [state.offlineEvvQueue]
  );

  const isClockedIn = isClockedInProp ?? Boolean(inProgressVisit);
  const activeClientName =
    activeClientNameProp ?? liveClient?.name ?? "No Scheduled Shift";
  const pendingSyncCount = Math.max(pendingSyncCountProp ?? 0, realPendingSync);

  const prefs = state.caregiverPreferences;
  const fontScaleClass =
    prefs.fontSize === "Extra Large"
      ? "text-[17px]"
      : prefs.fontSize === "Large (High Readability)"
        ? "text-[15.5px]"
        : "";

  const handleSyncCompleted = () => {
    const synced = syncOfflineEvvQueue();
    if (synced > 0) {
      setIsOffline(false);
      toast.success(`Synced ${synced} HMAC-signed EVV record(s) to Agency Store.`);
    }
  };

  return (
    <div
      className={clsx(
        "flex h-screen overflow-hidden bg-page-bg",
        fontScaleClass,
        prefs.highContrast && "contrast-125"
      )}
    >
      <SessionSecurityGuard />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden relative">
        <CaregiverTopBar
          onMenuClick={() => setSidebarOpen(true)}
          isClockedIn={isClockedIn}
          activeClientName={activeClientName}
          nextVisitTime={nextScheduledVisit?.scheduledStart}
          clockInTimeLabel={inProgressVisit?.clockInTime ?? undefined}
          isOffline={isOffline}
          onToggleOffline={() => setIsOffline((prev) => !prev)}
          pendingSyncCount={pendingSyncCount}
        />
        <OfflineSyncBanner
          isOffline={isOffline}
          pendingSyncCount={pendingSyncCount}
          onSyncCompleted={handleSyncCompleted}
        />
        <main className="flex-1 overflow-y-auto px-4 lg:px-6 py-5 pb-24 md:pb-10 custom-scrollbar transition-all duration-300 ease-in-out">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
