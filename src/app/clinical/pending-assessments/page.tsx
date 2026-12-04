"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ClipboardList, Clock, ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export default function PendingAssessmentsPage() {
  const router = useRouter();
  const { state, admitReferralToActiveCare } = useAgencyStore();
  const [searchQuery, setSearchQuery] = useState("");

  const allPending = useMemo(
    () =>
      state.referrals.filter(
        (r) =>
          r.stage !== "Admitted" &&
          r.stage !== "Converted" &&
          r.partnerStatus !== "Not a Fit" &&
          r.partnerStatus !== "Referred Elsewhere"
      ),
    [state.referrals]
  );

  const pendingReferrals = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return allPending;
    return allPending.filter(
      (r) =>
        r.clientName.toLowerCase().includes(q) ||
        (r.insurance?.payer ?? "").toLowerCase().includes(q) ||
        r.stage.toLowerCase().includes(q)
    );
  }, [allPending, searchQuery]);

  const highPriorityCount = allPending.filter((r) => r.urgency === "High").length;
  const scheduledCount = allPending.filter((r) => r.stage === "Initial Assessment Scheduled").length;

  const handleAdmit = (id: string, name: string) => {
    admitReferralToActiveCare(id);
    toast.success(`${name} admitted to Active Care census`);
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <PageHeroHeader
        eyebrow="Clinical Intake Triage"
        title="Pending Initial RN Assessments"
        subtitle="Intake referrals requiring initial home safety evaluation, Care Plan authoring, or clinical admission sign-off."
        stats={[
          { label: "Total in Queue", value: allPending.length, accent: "blue" },
          { label: "High Urgency", value: highPriorityCount, accent: highPriorityCount > 0 ? "amber" : "mint" },
          { label: "Scheduled Visits", value: scheduledCount, accent: "mint" },
          { label: "Active Census", value: state.clients.length },
        ]}
        actions={
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search client, payer, stage..."
              className="pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/30 focus:border-[#6C88FF]/50 w-full sm:w-64"
            />
          </div>
        }
      />

      {pendingReferrals.length === 0 ? (
        <Card className="p-10 text-center border-emerald-200/80 bg-emerald-50/40">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
          <h3 className="text-base font-bold text-slate-900">Assessment Queue Clear</h3>
          <p className="text-xs text-slate-500 mt-1">All active Intake referrals have completed clinical triage or admission.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pendingReferrals.map((ref) => {
            const isHigh = ref.urgency === "High";
            return (
              <Card
                key={ref.id}
                interactive
                className="p-5 flex flex-col justify-between gap-4 border-slate-200/90"
              >
                <div className={`absolute top-0 left-0 w-1 h-full ${isHigh ? "bg-amber-500" : "bg-[#6C88FF]"}`} />
                <div className="pl-2 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base tracking-tight">{ref.clientName}</h3>
                      <p className="text-xs text-slate-500 font-medium">{ref.stage}</p>
                    </div>
                    <Badge variant={isHigh ? "warning" : "info"}>
                      {isHigh ? <><ShieldAlert className="w-3 h-3" /> High Priority</> : ref.urgency ?? "Normal"}
                    </Badge>
                  </div>

                  <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 p-3 text-xs text-slate-600 space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 font-medium">Payer</span>
                      <span className="font-semibold text-slate-800">{ref.insurance?.payer ?? "Pending Verify"}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 font-medium">RN Assessor</span>
                      <span className="font-semibold text-slate-800 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#6C88FF]" />
                        {ref.assessment?.assignedAssessor || ref.assignedCoordinator.name}
                      </span>
                    </div>
                    <div className="pt-1.5 border-t border-slate-200/60 text-slate-700 leading-relaxed line-clamp-2">
                      {ref.diagnosis || ref.serviceRequested || ref.intakeNotes || "ADL & Fall Safety baseline evaluation"}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pl-2">
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        ref.admittedClientId
                          ? `/clinical/assessments?patientId=${ref.admittedClientId}&referralId=${ref.id}`
                          : `/clinical/assessments?referralId=${ref.id}`
                      )
                    }
                    className="flex-1 hp-primary-btn text-white py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ClipboardList className="w-3.5 h-3.5" /> Start Assessment <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdmit(ref.id, ref.clientName)}
                    className="bg-emerald-50 text-emerald-700 border border-emerald-200 py-2.5 px-3.5 rounded-xl text-xs font-semibold hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Admit
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
