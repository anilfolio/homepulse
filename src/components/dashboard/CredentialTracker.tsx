"use client";

import React from "react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function CredentialTracker() {
  const { state } = useAgencyStore();

  const sortedWatch = [...state.caregivers]
    .sort((a, b) => a.certExpiresInDays - b.certExpiresInDays)
    .slice(0, 4);

  return (
    <Card className="flex flex-col h-full">
      <CardHeader
        title="Credential Expiry"
        action={
          <Link href="/compliance">
            <span className="text-[#3F5BD9] text-xs font-semibold hover:underline cursor-pointer">
              Manage →
            </span>
          </Link>
        }
      />

      <div className="flex-1 space-y-3.5">
        {sortedWatch.map((cg) => {
          const variant =
            !cg.complianceValid || cg.certExpiresInDays <= 7
              ? "error"
              : cg.certExpiresInDays <= 30
              ? "warning"
              : "success";

          return (
            <div
              key={cg.id}
              className="flex gap-3 items-center pb-3 border-b border-slate-100 last:border-0 last:pb-0 transition-all duration-200 hover:translate-x-1 group"
            >
              <Avatar src={cg.avatarUrl || ""} fallback={cg.name.charAt(0)} size="md" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-slate-900 group-hover:text-[#3F5BD9] transition-colors text-sm truncate">
                  {cg.name}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {cg.credentials.join(" · ") || cg.roleTitle}
                </div>
              </div>
              <Badge variant={variant} pulse={cg.certExpiresInDays <= 7} className="shrink-0 tabular-nums">
                {cg.certExpiresInDays <= 0 ? "Expired" : `${cg.certExpiresInDays}d left`}
              </Badge>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
