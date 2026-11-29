"use client";

import React, { useState } from "react";
import { XCircle, ChevronDown, ChevronUp } from "lucide-react";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export function RecentlyDeclinedList() {
  const { state } = useAgencyStore();
  const [isExpanded, setIsExpanded] = useState(false);

  const declined = state.referrals.filter(
    (r) => r.partnerStatus === "Not a Fit" || r.partnerStatus === "Referred Elsewhere"
  );

  return (
    <div className="bg-white backdrop-blur-xl rounded-2xl p-4 border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.06)] hover:-translate-y-1 hover:shadow-[0_10px_40px_rgba(0,0,0,0.1)] hover:border-brand-teal/60 transition-all duration-300 relative overflow-hidden flex-1 flex flex-col max-h-80">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full rounded-xl border border-slate-200 p-4 flex justify-between items-center bg-slate-50 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
      >
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <XCircle className="w-4 h-4 text-slate-400" />
          Recently Declined / Out ({declined.length})
        </h3>
        {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
      </button>

      {isExpanded && (
        <div className="mt-3 space-y-2 bg-white flex-1 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-300">
          {declined.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">No declined referrals in live pipeline.</p>
          ) : (
            declined.map((item) => (
              <div
                key={item.id}
                className="px-3 py-2 bg-slate-50 border border-slate-100 hover:bg-slate-100 rounded-lg transition-colors flex justify-between items-center gap-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-800 truncate">{item.clientName}</div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    {item.sourceDetails || item.source}
                  </div>
                </div>
                <span className="bg-slate-100 text-slate-600 text-[10px] font-medium px-2 py-1 rounded-md border border-slate-200 shrink-0">
                  {item.partnerStatus}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
