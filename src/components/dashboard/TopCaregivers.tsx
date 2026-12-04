"use client";

import React from "react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Star } from "lucide-react";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function TopCaregivers() {
  const { state } = useAgencyStore();

  const ranked = [...state.caregivers]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 4);

  return (
    <Card className="flex flex-col h-full">
      <CardHeader
        title="Top Performing Caregivers"
        action={
          <Link href="/caregivers">
            <span className="text-[#3F5BD9] text-xs font-semibold hover:underline cursor-pointer">
              Full roster →
            </span>
          </Link>
        }
      />

      <div className="flex-1 space-y-3.5">
        {ranked.map((cg, index) => {
          const scorePct = Math.min(100, Math.round(cg.rating * 20));
          return (
            <div
              key={cg.id}
              className="flex gap-3 items-center p-2 -mx-2 rounded-xl hover:bg-slate-50/90 transition-all duration-200 hover:translate-x-1 group"
            >
              <div className="text-xs font-bold text-slate-400 group-hover:text-[#3F5BD9] w-4 text-center tabular-nums transition-colors">
                {index + 1}
              </div>
              <Avatar src={cg.avatarUrl || ""} fallback={cg.name.charAt(0)} size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-1">
                  <div className="font-semibold text-slate-900 text-sm truncate flex items-center gap-1.5">
                    <span className="truncate">{cg.name}</span>
                    <span className="text-[10px] text-slate-600 font-semibold px-1.5 py-0.5 bg-slate-100 rounded">
                      {cg.credentials[0] ?? cg.roleTitle}
                    </span>
                  </div>
                  <AnimatedCounter value={scorePct} className="text-xs font-bold text-slate-900" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5 text-amber-500 text-xs font-semibold w-10 tabular-nums">
                    {cg.rating.toFixed(1)} <Star className="w-3 h-3 fill-current" />
                  </div>
                  <ProgressBar progress={scorePct} height="h-1.5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
