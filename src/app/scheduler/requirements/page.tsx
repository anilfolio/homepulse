"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Calendar, User, FileText, ArrowRight, CheckCircle2, PlusCircle } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

export default function SchedulerRequirementsPage() {
  const router = useRouter();
  const { state, createShift, autoAssignBestCaregiver } = useAgencyStore();

  const requirements = useMemo(() => {
    return state.clients.map((client) => {
      const clientVisits = state.visits.filter((v) => v.clientId === client.id);
      const signedReview = state.carePlanReviews.find(
        (r) => r.clientId === client.id && r.status === "completed"
      );
      return {
        client,
        visitCount: clientVisits.length,
        signedLabel:
          signedReview?.signedAt ||
          (client.carePlanUpdatedAt ? "Recently Signed" : "Active Care Plan"),
      };
    });
  }, [state.clients, state.visits, state.carePlanReviews]);

  const highRiskClients = requirements.filter((r) => r.client.fallRiskLevel === "High").length;
  const totalScheduled = requirements.reduce((s, r) => s + r.visitCount, 0);

  const handleGenerateShift = (clientId: string, clientName: string, serviceName: string) => {
    const created = createShift({
      clientId,
      caregiverId: null,
      scheduledStart: "02:00 PM",
      scheduledEnd: "05:00 PM",
      scheduledHours: 3,
      requiredSkills: serviceName.toLowerCase().includes("hoyer")
        ? ["HHA", "Hoyer"]
        : ["CNA", "Personal Care"],
      region: "Springfield North",
    });
    if (created) {
      autoAssignBestCaregiver(created.id);
      toast.success(`Shift generated & auto-staffed for ${clientName}.`);
      router.push("/scheduler/shifts/board");
    }
  };

  return (
    <div className="w-full animate-in fade-in duration-500 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Scheduling Requirements
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Translate signed RN Care Plans and payer authorizations directly into auto-staffed shifts ({totalScheduled} active visits, {highRiskClients} high fall risk).
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {requirements.map(({ client, visitCount, signedLabel }) => (
          <Card key={client.id} className="p-5 border-slate-200/90">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-indigo-50 border border-indigo-200/80 rounded-xl text-[#3F5BD9] mt-0.5 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-slate-900 text-base sm:text-lg">{client.name}</h3>
                    <Badge variant="success">
                      <CheckCircle2 className="w-3 h-3" /> {visitCount} Active Shift(s)
                    </Badge>
                    <Badge variant={client.fallRiskLevel === "High" ? "error" : "default"}>
                      {client.fallRiskLevel} Fall Risk
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-[#6C88FF]" />
                      {client.serviceName} ({client.serviceCode}) •{" "}
                      <strong className="text-slate-900">{client.authorizedUnitsRemaining}</strong> units left
                    </span>
                    <span className="flex items-center gap-1.5">
                      <User className="w-4 h-4 text-slate-400" />
                      {client.payer} • {client.authNumber}
                    </span>
                  </div>
                  <div className="text-xs text-[#3F5BD9] font-semibold">
                    Care Plan Status: {signedLabel}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleGenerateShift(client.id, client.name, client.serviceName)}
                className="hp-primary-btn text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                Generate &amp; Auto-Staff Shift
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
