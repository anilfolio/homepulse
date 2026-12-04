"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  HeartHandshake,
  Receipt,
  Settings,
  Users,
  CheckSquare,
  Award,
  BarChart3,
  MessageSquare,
  UserPlus,
} from "lucide-react";
import clsx from "clsx";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";

const navItems = [
  { name: "Home", href: "/dashboard", icon: LayoutDashboard, pattern: ["/dashboard", "/"] },
  { name: "Scheduler", href: "/scheduling", icon: CalendarDays, pattern: ["/scheduling", "/scheduler"] },
  { name: "Caregivers", href: "/caregivers", icon: HeartHandshake, pattern: ["/caregivers"] },
  { name: "Billing", href: "/billing", icon: Receipt, pattern: ["/billing"] },
  { name: "Settings", href: "/settings", icon: Settings, pattern: ["/settings"] },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { currentUser } = useAuth();

  const isItemActive = (patterns: string[]) => {
    if (!pathname) return false;
    return patterns.some((p) =>
      p === "/" || p === "/portal" || p === "/caregiver" || p === "/scheduler" || p === "/field-supervisor" || p === "/billing"
        ? pathname === p || pathname === `${p}/`
        : pathname.startsWith(p)
    );
  };

  const getNavItems = () => {
    if (currentUser?.role === "SCHEDULER") {
      return [
        { name: "Home", href: "/scheduler", icon: LayoutDashboard, pattern: ["/scheduler"] },
        { name: "Shifts", href: "/scheduler/shifts/board", icon: CalendarDays, pattern: ["/scheduler/shifts"] },
        { name: "Visits", href: "/scheduler/dispatch/visits", icon: CheckSquare, pattern: ["/scheduler/dispatch", "/scheduler/requirements"] },
        { name: "Staff", href: "/scheduler/caregivers/availability", icon: Users, pattern: ["/scheduler/caregivers", "/scheduler/patients"] },
        { name: "Settings", href: "/scheduler/settings", icon: Settings, pattern: ["/scheduler/settings", "/scheduler/messages"] },
      ];
    }
    if (currentUser?.role === "CAREGIVER") {
      return [
        { name: "Today", href: "/caregiver", icon: LayoutDashboard, pattern: ["/caregiver"] },
        { name: "EVV", href: "/caregiver/visits/active", icon: CheckSquare, pattern: ["/caregiver/visits"] },
        { name: "Schedule", href: "/caregiver/schedule", icon: CalendarDays, pattern: ["/caregiver/schedule"] },
        { name: "Messages", href: "/caregiver/messages", icon: MessageSquare, pattern: ["/caregiver/messages"] },
        { name: "Settings", href: "/caregiver/settings", icon: Settings, pattern: ["/caregiver/settings", "/caregiver/profile"] },
      ];
    }
    if (currentUser?.role === "CLIENT" || currentUser?.role === "FAMILY") {
      return [
        { name: "Home", href: "/portal", icon: LayoutDashboard, pattern: ["/portal"] },
        { name: "Schedule", href: "/portal/schedule", icon: CalendarDays, pattern: ["/portal/schedule", "/portal/visits"] },
        { name: "Care Plan", href: "/portal/care-plan", icon: HeartHandshake, pattern: ["/portal/care-plan"] },
        { name: "Messages", href: "/portal/messages", icon: MessageSquare, pattern: ["/portal/messages"] },
        { name: "Settings", href: "/portal/settings", icon: Settings, pattern: ["/portal/settings"] },
      ];
    }
    if (currentUser?.role === "INTAKE_COORDINATOR") {
      return [
        { name: "Home", href: "/intake/dashboard", icon: LayoutDashboard, pattern: ["/intake/dashboard"] },
        { name: "Referrals", href: "/intake/referrals", icon: Receipt, pattern: ["/intake/referrals"] },
        { name: "Patients", href: "/intake/patients", icon: HeartHandshake, pattern: ["/intake/patients"] },
        { name: "Reports", href: "/intake/reports", icon: BarChart3, pattern: ["/intake/reports"] },
        { name: "Settings", href: "/intake/settings", icon: Settings, pattern: ["/intake/settings"] },
      ];
    }
    if (currentUser?.role === "FIELD_SUPERVISOR") {
      return [
        { name: "Home", href: "/field-supervisor", icon: LayoutDashboard, pattern: ["/field-supervisor"] },
        { name: "Visits", href: "/field-supervisor/visits", icon: CheckSquare, pattern: ["/field-supervisor/visits", "/field-supervisor/incidents"] },
        { name: "EVV", href: "/field-supervisor/evv-exceptions", icon: Award, pattern: ["/field-supervisor/evv-exceptions"] },
        { name: "Team", href: "/field-supervisor/caregivers", icon: Users, pattern: ["/field-supervisor/caregivers", "/field-supervisor/clients"] },
        { name: "Settings", href: "/field-supervisor/settings", icon: Settings, pattern: ["/field-supervisor/settings", "/field-supervisor/messages"] },
      ];
    }
    if (currentUser?.role === "BILLING_FINANCE_STAFF") {
      return [
        { name: "Home", href: "/billing", icon: LayoutDashboard, pattern: ["/billing", "/billing/workspace"] },
        { name: "Scrub", href: "/billing/qa-scrub", icon: CheckSquare, pattern: ["/billing/qa-scrub"] },
        { name: "Claims", href: "/billing/claims", icon: Receipt, pattern: ["/billing/claims", "/billing/denials", "/billing/private-pay"] },
        { name: "Auth", href: "/billing/authorizations", icon: Award, pattern: ["/billing/authorizations"] },
        { name: "Settings", href: "/billing/settings", icon: Settings, pattern: ["/billing/settings", "/billing/messages"] },
      ];
    }
    if (currentUser?.role === "HR") {
      return [
        { name: "Home", href: "/hr/dashboard", icon: LayoutDashboard, pattern: ["/hr/dashboard"] },
        { name: "Recruit", href: "/hr/recruiting", icon: UserPlus, pattern: ["/hr/recruiting"] },
        { name: "Staff", href: "/hr/caregivers", icon: HeartHandshake, pattern: ["/hr/caregivers", "/hr/training", "/hr/payroll"] },
        { name: "Time-Off", href: "/hr/time-off", icon: CalendarDays, pattern: ["/hr/time-off"] },
        { name: "Settings", href: "/hr/settings", icon: Settings, pattern: ["/hr/settings", "/hr/messages"] },
      ];
    }
    if (currentUser?.role === "CLINICAL_SUPERVISOR_RN") {
      return [
        { name: "Home", href: "/clinical", icon: LayoutDashboard, pattern: ["/clinical", "/clinical/dashboard"] },
        { name: "Patients", href: "/clinical/patients", icon: Users, pattern: ["/clinical/patients"] },
        { name: "Care Plans", href: "/clinical/assessments", icon: CheckSquare, pattern: ["/clinical/assessments", "/clinical/pending-assessments"] },
        { name: "Sup. Visits", href: "/clinical/supervisory-visits", icon: Award, pattern: ["/clinical/supervisory-visits", "/clinical/visit-notes"] },
        { name: "Settings", href: "/clinical/settings", icon: Settings, pattern: ["/clinical/settings"] },
      ];
    }
    return navItems;
  };

  const currentNavItems = getNavItems();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-slate-900/90 backdrop-blur-lg border-t border-slate-800 px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] text-white shadow-2xl">
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {currentNavItems.map((item) => {
          const active = isItemActive(item.pattern);
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={clsx(
                "relative flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all duration-200 min-h-[44px] min-w-[56px] text-center select-none active:scale-95",
                active ? "text-[#57EAB6] font-bold" : "text-slate-400 hover:text-slate-200"
              )}
            >
              {active && (
                <motion.div
                  layoutId="activeMobileNavTab"
                  className="absolute inset-0 bg-gradient-to-b from-[#6C88FF]/25 to-[#57EAB6]/15 rounded-xl border border-[#6C88FF]/40 shadow-[0_0_16px_rgba(108,136,255,0.28)]"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                >
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[#57EAB6] shadow-[0_0_8px_#57EAB6]" />
                </motion.div>
              )}
              <Icon
                className={clsx(
                  "w-5 h-5 relative z-10 transition-transform duration-200",
                  active && "scale-110 drop-shadow-[0_0_6px_rgba(87,234,182,0.55)]"
                )}
              />
              <span className="text-[10px] mt-1 relative z-10 leading-tight tracking-tight font-medium">
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
