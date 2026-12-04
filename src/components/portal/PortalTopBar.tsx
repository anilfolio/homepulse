"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  PhoneCall,
  ShieldAlert,
  Siren,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { SidebarToggleButton } from "@/components/layout/SidebarToggleButton";
import {
  filterPortalNotifications,
  resolvePortalClient,
} from "@/lib/portal/patientScope";

export function PortalTopBar({ onMenuClick }: { onMenuClick?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const { state, markNotificationRead, markAllNotificationsRead, logAuditEvent } =
    useAgencyStore();

  const [notifOpen, setNotifOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const isClient = currentUser?.role === "CLIENT";
  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const scopedNotifications = useMemo(
    () => filterPortalNotifications(state.notifications, activeClient),
    [state.notifications, activeClient]
  );

  const unreadCount = scopedNotifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const getPageTitle = () => {
    if (!pathname || pathname === "/portal") return "Overview";
    if (pathname.startsWith("/portal/visits")) return isClient ? "My Visits" : "Visit History";
    if (pathname.startsWith("/portal/schedule")) return isClient ? "My Schedule" : "Scheduling";
    if (pathname.startsWith("/portal/messages")) return "Messages";
    if (pathname.startsWith("/portal/billing")) return isClient ? "My Billing" : "Billing & Payments";
    if (pathname.startsWith("/portal/documents")) return isClient ? "My Documents" : "Documents";
    if (pathname.startsWith("/portal/care-plan")) return isClient ? "My Care Plan" : "Care Plan Summary";
    if (pathname.startsWith("/portal/settings")) return "Account & Accessibility Settings";
    return "Overview";
  };

  const getIconMeta = (type: "alert" | "warning" | "info" | "success") => {
    if (type === "alert") return { Icon: ShieldAlert, color: "text-red-500", bg: "bg-red-100" };
    if (type === "warning") return { Icon: Clock, color: "text-amber-600", bg: "bg-amber-100" };
    if (type === "success") return { Icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100" };
    return { Icon: Info, color: "text-blue-600", bg: "bg-blue-100" };
  };

  return (
    <>
      <header className="h-16 sm:h-20 px-4 sm:px-6 flex items-center justify-between gap-2 bg-page-bg/90 backdrop-blur-md sticky top-0 z-30 border-b border-slate-200/60 transition-all duration-300">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <SidebarToggleButton onMobileMenuClick={onMenuClick} />
          <h1
            suppressHydrationWarning
            className="text-base sm:text-xl font-semibold text-text-primary truncate max-w-[160px] sm:max-w-none"
          >
            {getPageTitle()}
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {currentUser?.role === "FAMILY" && activeClient && (
            <div className="hidden lg:flex flex-col items-end mr-1 px-3 py-1.5 rounded-xl bg-white/80 border border-slate-200/80">
              <span className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                Viewing: {activeClient.name}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </span>
              <span className="text-[11px] text-text-secondary">Authorized Proxy Access</span>
            </div>
          )}

          {/* 24/7 On-Call Nurse / Emergency Quick Help */}
          <button
            type="button"
            onClick={() => {
              setEmergencyOpen(true);
              if (activeClient) {
                logAuditEvent({
                  action: "VIEW_PHI",
                  resourceType: "Client",
                  resourceId: activeClient.id,
                  summary: "Opened 24/7 On-Call Nurse & Emergency ICE card from Portal TopBar.",
                });
              }
            }}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            aria-label="Urgent help and 24/7 on-call nurse"
          >
            <PhoneCall className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">On-Call Nurse</span>
          </button>

          {/* Scoped Portal Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Open patient notifications"
              className="group relative min-w-[44px] min-h-[44px] p-2.5 rounded-full bg-white border border-border-subtle text-slate-600 hover:text-[#3F5BD9] hover:border-[#6C88FF]/50 hover:shadow-[0_6px_20px_rgba(108,136,255,0.2)] active:scale-95 transition-all shadow-[0_6px_24px_rgba(20,29,60,0.06)] flex items-center justify-center cursor-pointer"
            >
              <Bell className="w-5 h-5 transition-transform duration-200 group-hover:rotate-12" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 border-2 border-white" />
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.12)] border border-slate-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                  <h3 className="font-semibold text-sm text-slate-900">My Care Notifications</h3>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                    <span className="text-xs font-semibold text-brand-teal bg-brand-teal/10 px-2 py-0.5 rounded-full">
                      {unreadCount} New
                    </span>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {scopedNotifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      You&apos;re all caught up! Visit reminders and care plan alerts will appear here.
                    </div>
                  ) : (
                    scopedNotifications.slice(0, 8).map((notif) => {
                      const { Icon, color, bg } = getIconMeta(notif.type);
                      const safeRoute = notif.route.startsWith("/portal") ? notif.route : "/portal";
                      return (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(notif.id);
                            setNotifOpen(false);
                            router.push(safeRoute);
                          }}
                          className={`w-full text-left p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex gap-3 ${
                            notif.read ? "opacity-70" : "bg-blue-50/25"
                          }`}
                        >
                          <div className={`w-9 h-9 rounded-full ${bg} flex items-center justify-center shrink-0`}>
                            <Icon className={`w-4 h-4 ${color}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start gap-2">
                              <span className="text-xs font-semibold text-slate-900 truncate">
                                {notif.title}
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0">
                                {notif.timeLabel}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                              {notif.description}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Emergency & 24/7 On-Call Nurse Modal */}
      <AnimatePresence>
        {emergencyOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setEmergencyOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden"
            >
              <div className="p-5 bg-rose-50 border-b border-rose-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center">
                    <Siren className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-rose-950">Urgent &amp; 24/7 Clinical Support</h2>
                    <p className="text-xs text-rose-700">Immediate help &amp; In-Case-of-Emergency card</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEmergencyOpen(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-rose-100 text-rose-700 cursor-pointer"
                  aria-label="Close emergency dialog"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-sm">
                <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 text-rose-900 text-xs leading-relaxed">
                  <strong>Medical Emergency:</strong> If you are experiencing chest pain, trouble breathing, a serious fall, or a life-threatening emergency, call <strong>911</strong> immediately.
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    24/7 On-Call Supervising RN
                  </div>
                  <div className="text-base font-bold text-slate-900">Rachel Miller, RN • (217) 555-0199</div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href="tel:+12175550199"
                      className="min-h-[44px] px-4 py-2 bg-brand-teal text-white rounded-xl text-xs font-semibold inline-flex items-center gap-2 hover:bg-teal-600"
                    >
                      <PhoneCall className="w-4 h-4" /> Call On-Call Nurse
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setEmergencyOpen(false);
                        router.push("/portal/care-plan?concern=1");
                      }}
                      className="min-h-[44px] px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                    >
                      Report Symptom Change
                    </button>
                  </div>
                </div>

                {activeClient && (
                  <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5 text-xs">
                    <div className="font-bold text-slate-900">In Case of Emergency (ICE) Profile</div>
                    <div className="text-slate-600">
                      Patient: <span className="font-semibold text-slate-900">{activeClient.name}</span> ({activeClient.mrn})
                    </div>
                    <div className="text-slate-600">
                      Address: {activeClient.address}, {activeClient.cityStateZip}
                    </div>
                    <div className="text-slate-600">
                      Fall Risk Level: <span className="font-semibold text-amber-700">{activeClient.fallRiskLevel}</span>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
