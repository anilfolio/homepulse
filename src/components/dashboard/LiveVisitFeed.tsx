"use client";

import React from "react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/components/ui/Card";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function LiveVisitFeed() {
  const { state, getClientById, getCaregiverById } = useAgencyStore();

  const liveFeed = state.visits.slice(0, 6).map((v) => {
    const client = getClientById(v.clientId);
    const cg = getCaregiverById(v.caregiverId);
    const name = cg?.name ?? "Unassigned Shift";
    const initials = name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase();
    const roleTag = cg?.credentials[0] ?? "OPEN";
    const variant: "success" | "info" | "warning" | "error" =
      v.status === "Completed"
        ? "success"
        : v.status === "In Progress"
          ? "info"
          : v.status === "Unfilled" || v.status === "Call-Off"
            ? "error"
            : "warning";

    return {
      id: v.id,
      time: v.scheduledStart,
      initials,
      name,
      role: roleTag,
      address: `${client?.name ?? v.clientId} • ${client?.address ?? v.region}`,
      status: v.status,
      variant,
    };
  });

  return (
    <Card className="flex flex-col h-full p-4">
      <CardHeader
        title={
          <span className="inline-flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#57EAB6] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#57EAB6]" />
            </span>
            Live visit feed
          </span>
        }
        action={
          <Link href="/evv-monitoring">
            <span className="text-[#3F5BD9] text-sm font-medium hover:underline cursor-pointer">
              View all →
            </span>
          </Link>
        }
      />

      <div className="flex-1 space-y-3 overflow-y-auto pr-1 thin-scrollbar">
        {liveFeed.map((item) => (
          <Link
            key={item.id}
            href={`/scheduler/dispatch/visits/${item.id}`}
            className="flex gap-3 items-center bg-white border border-slate-100 shadow-[0_2px_10px_rgba(20,29,60,0.04)] hover:shadow-[0_10px_24px_rgba(108,136,255,0.14)] hover:border-[#6C88FF]/45 rounded-2xl p-3 transition-all duration-200 hover:-translate-y-0.5 hover:translate-x-0.5 group shrink-0"
          >
            <div className="w-14 text-[11px] font-bold text-slate-400 shrink-0 text-right leading-tight tabular-nums">
              {item.time.replace(" ", "\n")}
            </div>
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-[13px] font-bold shrink-0 shadow-inner border border-white/50 bg-[#EEF2FF] text-[#3F5BD9] transition-transform duration-200 group-hover:scale-105 group-hover:shadow-[0_0_12px_rgba(108,136,255,0.28)]")}>
              {item.initials}
            </div>
            <div className="flex-1 min-w-0 flex flex-wrap justify-between items-center gap-2">
              <div className="min-w-0 flex-1 min-w-[140px]">
                <div className="font-bold text-slate-800 group-hover:text-[#3F5BD9] transition-colors text-[13px] truncate flex items-center gap-1.5 mb-0.5 tracking-tight">
                  {item.name}
                  <span className="text-[9px] font-bold text-accent-orange px-1.5 py-0.5 bg-accent-orange/10 rounded-md border border-accent-orange/20 uppercase tracking-wider shrink-0">
                    {item.role}
                  </span>
                </div>
                <div className="text-[11px] font-medium text-text-secondary truncate">
                  {item.address}
                </div>
              </div>
              <Badge variant={item.variant} pulse={item.status === "In Progress"}>
                {item.status}
              </Badge>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  );
}
