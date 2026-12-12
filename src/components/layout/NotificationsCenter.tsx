"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Clock, ShieldAlert, CheckCircle2, Info } from "lucide-react";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function NotificationsCenter() {
  const router = useRouter();
  const { state, markNotificationRead, markAllNotificationsRead } = useAgencyStore();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  const getIconMeta = (type: "alert" | "warning" | "info" | "success") => {
    if (type === "alert") return { Icon: ShieldAlert, color: "text-red-500", bg: "bg-red-100" };
    if (type === "warning") return { Icon: Clock, color: "text-amber-500", bg: "bg-amber-100" };
    if (type === "success") return { Icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100" };
    return { Icon: Info, color: "text-blue-500", bg: "bg-blue-100" };
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="group relative h-10 w-10 flex items-center justify-center rounded-xl bg-white border border-border-subtle text-slate-500 hover:text-[#3F5BD9] hover:bg-white hover:border-[#6C88FF]/50 transition-all duration-200 shadow-[0_2px_10px_rgba(20,29,60,0.04)] hover:shadow-[0_6px_18px_rgba(108,136,255,0.22)] active:scale-95 cursor-pointer shrink-0"
        aria-label="Open notifications"
      >
        <Bell className="w-5 h-5 transition-transform duration-200 group-hover:rotate-12" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500 border-2 border-white shadow-[0_0_8px_rgba(239,68,68,0.6)]" />
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-white/95 backdrop-blur-xl rounded-2xl shadow-[0_16px_48px_rgba(20,29,60,0.16)] border border-slate-200/90 overflow-hidden z-50 origin-top-right"
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/90">
              <h3 className="font-semibold text-slate-900">Notifications</h3>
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
                <span className="text-xs font-semibold text-[#3F5BD9] bg-[#EEF2FF] border border-[#C7D2FE] px-2 py-0.5 rounded-lg tabular-nums">
                  {unreadCount} New
                </span>
              </div>
            </div>

            <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-100 thin-scrollbar">
              {state.notifications.slice(0, 8).map((notif) => {
                const { Icon, color, bg } = getIconMeta(notif.type);
                return (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(notif.id);
                      setIsOpen(false);
                      router.push(notif.route);
                    }}
                    className={`w-full text-left p-4 hover:bg-slate-50/90 transition-all duration-200 cursor-pointer flex gap-3 group ${
                      notif.read ? "opacity-70" : "bg-[#6C88FF]/[0.04]"
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}>
                      <Icon className={`w-5 h-5 ${color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-0.5 gap-2">
                        <h4 className="text-sm font-medium text-slate-900 group-hover:text-[#3F5BD9] transition-colors truncate">
                          {notif.title}
                        </h4>
                        <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                          {notif.timeLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">{notif.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
