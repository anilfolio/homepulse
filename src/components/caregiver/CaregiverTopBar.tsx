"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SidebarToggleButton } from "@/components/layout/SidebarToggleButton";
import { DemoStudioMenu } from "@/components/layout/DemoStudioMenu";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import {
  filterCaregiverNotifications,
  getCaregiverAssignedClients,
  resolveActiveCaregiver,
} from "@/lib/caregiver/caregiverScope";

interface CaregiverTopBarProps {
  onMenuClick: () => void;
  isClockedIn?: boolean;
  activeClientName?: string;
  nextVisitTime?: string;
  clockInTimeLabel?: string;
  isOffline?: boolean;
  onToggleOffline?: () => void;
  pendingSyncCount?: number;
}

export function CaregiverTopBar({
  onMenuClick,
  isClockedIn = false,
  activeClientName = "No Active Shift",
  nextVisitTime = "08:30 AM",
  clockInTimeLabel,
  isOffline = false,
  onToggleOffline,
  pendingSyncCount = 0,
}: CaregiverTopBarProps) {
  const router = useRouter();
  const { currentUser } = useAuth();
  const { state, markNotificationRead, markAllNotificationsRead } = useAgencyStore();

  const [timerSeconds, setTimerSeconds] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const activeCaregiver = useMemo(
    () => resolveActiveCaregiver(currentUser, state.caregivers),
    [currentUser, state.caregivers]
  );

  const assignedClients = useMemo(
    () => getCaregiverAssignedClients(state.visits, state.clients, activeCaregiver?.id),
    [state.visits, state.clients, activeCaregiver?.id]
  );

  const scopedNotifications = useMemo(
    () => filterCaregiverNotifications(state.notifications, assignedClients, activeCaregiver),
    [state.notifications, assignedClients, activeCaregiver]
  );

  const needsCredentialRenewal =
    Boolean(activeCaregiver && activeCaregiver.certExpiresInDays <= 30) &&
    !state.caregiverPreferences.tbClearanceUploaded;

  const unreadCount =
    scopedNotifications.filter((n) => !n.read).length + (needsCredentialRenewal ? 1 : 0);

  useEffect(() => {
    if (!isClockedIn) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isClockedIn]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const getIconMeta = (type: "alert" | "warning" | "info" | "success") => {
    if (type === "alert") return { Icon: ShieldAlert, color: "text-red-500", bg: "bg-red-100" };
    if (type === "warning") return { Icon: Clock, color: "text-amber-600", bg: "bg-amber-100" };
    if (type === "success") return { Icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100" };
    return { Icon: Info, color: "text-blue-600", bg: "bg-blue-100" };
  };

  return (
    <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <SidebarToggleButton onMobileMenuClick={onMenuClick} />

        {isClockedIn ? (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold shadow-xs truncate">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-teal" />
            </span>
            <span className="truncate">
              Clocked In: <span className="font-bold">{activeClientName}</span>
            </span>
            <span className="hidden sm:inline text-emerald-300">|</span>
            <span className="font-mono bg-emerald-100 text-emerald-900 px-1.5 py-0.5 rounded text-[11px] shrink-0">
              {clockInTimeLabel ? `${clockInTimeLabel} (${formatTimer(timerSeconds)})` : formatTimer(timerSeconds)}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium truncate">
            <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="truncate">
              Next Visit: <span className="font-semibold">{activeClientName}</span> @ {nextVisitTime}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <DemoStudioMenu />

        <button
          type="button"
          onClick={onToggleOffline}
          title={
            isOffline
              ? "Offline Mode Active (Click to reconnect)"
              : "Online (Click to simulate field offline mode)"
          }
          className={`min-h-[44px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
            isOffline
              ? "bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100"
              : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          {isOffline ? (
            <>
              <WifiOff className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
              <span>Offline</span>
              {pendingSyncCount > 0 && (
                <span className="ml-1 bg-rose-600 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                  {pendingSyncCount}
                </span>
              )}
            </>
          ) : (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Online Sync</span>
              {pendingSyncCount > 0 && (
                <span className="ml-1 bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                  {pendingSyncCount}
                </span>
              )}
            </>
          )}
        </button>

        {/* Live Caregiver Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setShowNotifications((prev) => !prev)}
            aria-label="Open caregiver alerts"
            className="min-w-[44px] min-h-[44px] p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 relative transition-colors flex items-center justify-center cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-amber-500 rounded-full ring-2 ring-white" />
            )}
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                  <h4 className="font-semibold text-sm text-slate-900">Caregiver Alerts</h4>
                  <div className="flex items-center gap-2">
                    {scopedNotifications.some((n) => !n.read) && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                    <span className="text-xs bg-brand-teal/10 text-brand-teal px-2 py-0.5 rounded-full font-semibold">
                      {unreadCount} New
                    </span>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {needsCredentialRenewal && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowNotifications(false);
                        router.push("/caregiver/training");
                      }}
                      className="w-full text-left flex items-start gap-3 p-3.5 bg-amber-50/70 hover:bg-amber-100/70 text-xs transition-colors cursor-pointer"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-amber-950">
                          Certification Renewal Window
                        </p>
                        <p className="text-amber-800 mt-0.5">
                          Expires in {activeCaregiver?.certExpiresInDays} days. Complete LMS course or upload clearance.
                        </p>
                      </div>
                    </button>
                  )}

                  {scopedNotifications.slice(0, 6).map((notif) => {
                    const { Icon, color, bg } = getIconMeta(notif.type);
                    const safeRoute = notif.route.startsWith("/caregiver")
                      ? notif.route
                      : "/caregiver";
                    return (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(notif.id);
                          setShowNotifications(false);
                          router.push(safeRoute);
                        }}
                        className={`w-full text-left p-3.5 hover:bg-slate-50 flex items-start gap-3 text-xs cursor-pointer ${
                          notif.read ? "opacity-70" : "bg-blue-50/20"
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-full ${bg} flex items-center justify-center shrink-0`}>
                          <Icon className={`w-4 h-4 ${color}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between gap-2">
                            <span className="font-semibold text-slate-900 truncate">
                              {notif.title}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {notif.timeLabel}
                            </span>
                          </div>
                          <p className="text-slate-600 line-clamp-2 mt-0.5">{notif.description}</p>
                        </div>
                      </button>
                    );
                  })}

                  {!needsCredentialRenewal && scopedNotifications.length === 0 && (
                    <div className="p-5 text-center text-xs text-slate-500">
                      No pending caregiver alerts right now.
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
