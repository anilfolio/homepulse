"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutGroup, motion } from "framer-motion";
import { Users, UserPlus, FileText, CalendarClock } from "lucide-react";
import { cn } from "@/components/ui/Card";

export type HrNavTab = "roster" | "recruiting" | "onboarding" | "time-off";

interface HRNavHeaderProps {
  activeTab?: HrNavTab;
}

const TABS: { id: HrNavTab; label: string; icon: React.ComponentType<{ className?: string }>; href: string }[] = [
  { id: "roster", label: "Caregiver Roster", icon: Users, href: "/caregivers" },
  { id: "recruiting", label: "Recruiting Pipeline", icon: UserPlus, href: "/caregivers/recruiting" },
  { id: "onboarding", label: "Onboarding & Docs", icon: FileText, href: "/caregivers/onboarding" },
  { id: "time-off", label: "Time-Off Requests", icon: CalendarClock, href: "/caregivers/time-off" },
];

function normalizePath(path: string | null): string {
  if (!path) return "/caregivers";
  const trimmed = path.replace(/\/+$/, "");
  return trimmed || "/";
}

function resolveTabFromPath(normalizedPath: string): HrNavTab {
  if (normalizedPath.startsWith("/caregivers/recruiting")) return "recruiting";
  if (normalizedPath.startsWith("/caregivers/onboarding")) return "onboarding";
  if (normalizedPath.startsWith("/caregivers/time-off")) return "time-off";
  return "roster";
}

export function HRNavHeader({ activeTab }: HRNavHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [pendingNav, setPendingNav] = useState<{
    targetTab: HrNavTab;
    fromPathname: string;
  } | null>(null);

  const normalizedPath = normalizePath(pathname);
  const routeTab = resolveTabFromPath(normalizedPath);
  const effectiveTab =
    activeTab ??
    (pendingNav && pendingNav.fromPathname === normalizedPath
      ? pendingNav.targetTab
      : routeTab);

  // Warm sibling Caregivers & HR tab bundles on mount for instant transitions
  useEffect(() => {
    TABS.forEach((tab) => {
      router.prefetch(tab.href);
    });
  }, [router]);

  return (
    <div className="flex flex-col gap-4 mb-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#141D3C] tracking-tight">
          Caregivers &amp; HR
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Manage your caregiver roster, recruiting pipeline, and HR requests.
        </p>
      </div>

      <LayoutGroup id="hr-nav-tabs">
        <motion.nav
          layoutScroll
          aria-label="Caregivers & HR sections"
          className="flex items-center gap-1 p-1.5 bg-white/95 backdrop-blur-md rounded-2xl overflow-x-auto [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300/80 hover:[&::-webkit-scrollbar-thumb]:bg-slate-400 [&::-webkit-scrollbar-thumb]:rounded-full border border-slate-200/80 w-fit max-w-full shadow-[0_4px_18px_rgba(20,29,60,0.04)]"
        >
          {TABS.map((tab) => {
            const isActive = effectiveTab === tab.id;
            const Icon = tab.icon;

            return (
              <Link
                key={tab.id}
                href={tab.href}
                prefetch={true}
                aria-current={isActive ? "page" : undefined}
                onPointerEnter={() => router.prefetch(tab.href)}
                onFocus={() => router.prefetch(tab.href)}
                onClick={() => {
                  if (tab.id !== effectiveTab) {
                    setPendingNav({ targetTab: tab.id, fromPathname: normalizedPath });
                  }
                }}
                className={cn(
                  "relative flex items-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors duration-200 whitespace-nowrap rounded-xl select-none cursor-pointer active:scale-[0.98]",
                  isActive
                    ? "text-[#3F5BD9]"
                    : "text-slate-500 hover:text-[#141D3C] hover:bg-slate-100/80"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="hr-nav-tab-indicator"
                    className="absolute inset-0 bg-[#EEF2FF] rounded-xl shadow-[0_2px_10px_rgba(108,136,255,0.16)] border border-[#6C88FF]/25"
                    initial={false}
                    transition={{ type: "spring", stiffness: 450, damping: 34, mass: 0.8 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </span>
              </Link>
            );
          })}
        </motion.nav>
      </LayoutGroup>
    </div>
  );
}
