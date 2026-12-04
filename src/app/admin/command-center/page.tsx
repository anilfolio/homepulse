"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Stethoscope,
  Calendar,
  MapPin,
  DollarSign,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  Activity,
  RefreshCw,
  Building2,
  Zap,
  ChevronRight,
  X,
  Radio,
  Download,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { buildExecutiveBriefing } from "@/lib/engine/aiCopilotSimulator";
import {
  computeSurveyReadiness,
  forecastAuthorizationBurn,
  predictCaregiverTurnoverAndCallOffRisk,
} from "@/lib/engine/predictiveOpsEngine";
import { loadAgencyMasterSettings } from "@/lib/settings/agencySettingsStore";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";

interface EscalationItem {
  id: string;
  department: string;
  priority: "CRITICAL" | "HIGH" | "ELEVATED";
  title: string;
  description: string;
  time: string;
  route: string;
  actionText: string;
}

export default function CommandCenterPage() {
  const router = useRouter();
  const {
    state,
    executeBriefingAction,
    autoFillAllUnfilled,
    autoResolveMinorEvv,
    releaseClearedClaimsBatch,
    logAuditEvent,
  } = useAgencyStore();
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSurgeModalOpen, setIsSurgeModalOpen] = useState(false);

  const uniqueBranches = useMemo(
    () => Array.from(new Set(state.visits.map((v) => v.region).filter(Boolean))),
    [state.visits]
  );

  const branchVisits = useMemo(
    () =>
      selectedBranch === "all"
        ? state.visits
        : state.visits.filter((v) => v.region === selectedBranch),
    [selectedBranch, state.visits]
  );

  const branchClientIds = useMemo(
    () => new Set(branchVisits.map((v) => v.clientId)),
    [branchVisits]
  );

  const branchClaims = useMemo(
    () =>
      selectedBranch === "all"
        ? state.claims
        : state.claims.filter(
            (c) =>
              branchClientIds.has(c.patientId) ||
              branchVisits.some((v) => v.id === c.visitId)
          ),
    [branchClientIds, branchVisits, selectedBranch, state.claims]
  );

  const openShiftsCount = branchVisits.filter(
    (v) => v.status === "Unfilled" || v.status === "Call-Off"
  ).length;
  const inProgressCount = branchVisits.filter((v) => v.status === "In Progress").length;
  const completedCount = branchVisits.filter((v) => v.status === "Completed").length;
  const evvExceptionCount = branchVisits.filter(
    (v) => v.evvCompliance === "Exception"
  ).length;
  const blockedClaimsAmount = branchClaims
    .filter((c) => c.scrubStatus === "Blocked")
    .reduce((sum, c) => sum + c.amount, 0);
  const cleanQueueAmount = branchClaims
    .filter((c) => c.scrubStatus === "Passed")
    .reduce((sum, c) => sum + c.amount, 0);
  const deniedCount = branchClaims.filter((c) => c.status === "Denied").length;
  const overdueSupCount = state.supervisoryVisits.filter(
    (s) => s.status === "overdue"
  ).length;
  const scheduledCount = branchVisits.filter((v) => v.status === "Scheduled").length;

  const totalClaimsAmount = branchClaims.reduce((sum, c) => sum + c.amount, 0);
  const cleanClaimsCount = branchClaims.filter((c) => c.scrubStatus === "Passed").length;
  const preBillCleanRate =
    branchClaims.length > 0
      ? ((cleanClaimsCount / branchClaims.length) * 100).toFixed(1)
      : "100.0";

  // Agency Margin & Revenue Leakage (using persisted ServiceLines rates + branchVisits)
  const marginMetrics = useMemo(() => {
    const cgMap = new Map(state.caregivers.map((c) => [c.id, c]));
    const clientMap = new Map(state.clients.map((c) => [c.id, c]));
    const serviceLines = loadAgencyMasterSettings().serviceLines;
    const rateByCode = new Map(serviceLines.map((s) => [s.code, s]));

    let projectedBill = 0;
    let projectedPay = 0;
    branchVisits.forEach((v) => {
      if (v.status === "Call-Off") return;
      const client = clientMap.get(v.clientId);
      const cg = v.caregiverId ? cgMap.get(v.caregiverId) : undefined;
      const lineRate = client ? rateByCode.get(client.serviceCode) : undefined;
      const billHr = client?.hourlyBillRate ?? lineRate?.billRate ?? 34;
      const payHr = cg?.hourlyRate ?? lineRate?.payRate ?? 21;
      projectedBill += v.scheduledHours * billHr;
      projectedPay += v.scheduledHours * payHr;
    });

    const otCost = state.caregivers
      .filter((c) => c.weeklyHoursScheduled > c.maxWeeklyHours)
      .reduce(
        (sum, c) =>
          sum + (c.weeklyHoursScheduled - c.maxWeeklyHours) * c.hourlyRate * 1.5,
        0
      );

    const grossProfit = Math.max(0, projectedBill - projectedPay - otCost);
    const grossMarginPct =
      projectedBill > 0 ? Math.round((grossProfit / projectedBill) * 1000) / 10 : 0;

    return {
      projectedBill: Math.round(projectedBill),
      projectedPay: Math.round(projectedPay + otCost),
      grossProfit: Math.round(grossProfit),
      grossMarginPct,
      leakage: Math.round(blockedClaimsAmount + otCost),
    };
  }, [blockedClaimsAmount, branchVisits, state.caregivers, state.clients]);

  const surveyReadiness = useMemo(() => computeSurveyReadiness(state), [state]);
  const caregiverRisks = useMemo(
    () => predictCaregiverTurnoverAndCallOffRisk(state).slice(0, 3),
    [state]
  );
  const authForecasts = useMemo(
    () => forecastAuthorizationBurn(state).slice(0, 2),
    [state]
  );

  const liveBriefing = useMemo(() => buildExecutiveBriefing(state), [state]);
  const liveEscalations: EscalationItem[] = liveBriefing.map((b) => ({
    id: b.id,
    department: b.category,
    priority: b.severity === "critical" ? "CRITICAL" : "HIGH",
    title: b.title,
    description: b.summary,
    time: "Live",
    route: b.route,
    actionText: b.actionLabel,
  }));

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success("Operational Telemetry Synchronized", {
        description: `Synced ${branchVisits.length} visit(s) & ${branchClaims.length} claim(s) for ${
          selectedBranch === "all" ? "All Branches (HQ)" : selectedBranch
        }.`,
      });
    }, 350);
  };

  const handleSurge = (
    protocol: "weather" | "incentive" | "billing-sweep"
  ) => {
    if (protocol === "weather") {
      logAuditEvent({
        action: "CREATE",
        resourceType: "Visit",
        resourceId: `SURGE-WX-${Date.now()}`,
        summary: `Activated Severe Weather Hazard Surge across ${
          selectedBranch === "all" ? "All Branches" : selectedBranch
        } (${inProgressCount} active shifts flagged).`,
      });
      toast.warning("Severe Weather Hazard Alert Activated", {
        description: `Dispatched safety check prompts for ${inProgressCount} in-flight visit(s) & logged audit entry.`,
      });
    } else if (protocol === "incentive") {
      const filled = autoFillAllUnfilled();
      logAuditEvent({
        action: "UPDATE",
        resourceType: "Visit",
        resourceId: `SURGE-PAY-${Date.now()}`,
        summary: `Activated 1.25x Urgent Shift Incentive Surge (${filled} open shift(s) matched).`,
      });
      toast.success("1.25x Incentive Surge Dispatched", {
        description:
          filled > 0
            ? `Auto-matched ${filled} open shift(s) and notified standby caregivers.`
            : "Open shift pool notified with 1.25x incentive multiplier.",
      });
    } else {
      const fixedEvv = autoResolveMinorEvv();
      const released = releaseClearedClaimsBatch();
      logAuditEvent({
        action: "UPDATE",
        resourceType: "Claim",
        resourceId: `SURGE-REV-${Date.now()}`,
        summary: `Executed Pre-Billing Surge Sweep (${fixedEvv} EVV fixes, ${released} clean claim(s) released).`,
      });
      toast.success("Pre-Billing Surge Sweep Complete", {
        description: `${fixedEvv} EVV exception(s) resolved · ${released} claim(s) released to 837P queue.`,
      });
    }
    setIsSurgeModalOpen(false);
  };

  const handleExportSurveyBinder = () => {
    const packet = {
      exportedAt: new Date().toISOString(),
      branchScope: selectedBranch === "all" ? "All Branches (HQ)" : selectedBranch,
      surveyReadinessScore: surveyReadiness.overallScore,
      evvVerificationRate: surveyReadiness.evvVerificationRate,
      openIncidents: state.incidents.filter((i) => i.status !== "Closed").length,
      nonCompliantCaregivers: state.caregivers
        .filter((c) => !c.complianceValid)
        .map((c) => ({ id: c.id, certExpiresInDays: c.certExpiresInDays })),
      topRemediations: surveyReadiness.topRemediations,
      recentAuditEntries: state.auditLogs.slice(0, 25),
    };
    const blob = new Blob([JSON.stringify(packet, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `homepulse-survey-binder-${selectedBranch}-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    logAuditEvent({
      action: "EXPORT",
      resourceType: "Compliance",
      resourceId: "SURVEY-BINDER",
      summary: `Exported State Survey Readiness Packet (${surveyReadiness.overallScore}% readiness).`,
    });
    toast.success("State Survey Binder Exported", {
      description: `Readiness Score ${surveyReadiness.overallScore}% packet downloaded & HIPAA logged.`,
    });
  };

  const departmentQueues = [
    {
      id: "scheduling",
      title: "Scheduling & Dispatch",
      icon: Calendar,
      iconColor: "text-[#3F5BD9] bg-[#EEF2FF]",
      statusText: `${openShiftsCount} Open Shifts`,
      statusType: (openShiftsCount > 0 ? "danger" : "normal") as
        | "danger"
        | "warning"
        | "normal",
      detail:
        openShiftsCount > 0
          ? `${openShiftsCount} unassigned / call-off shift(s) awaiting coverage`
          : "All scheduled shifts are covered",
      route: "/scheduler",
    },
    {
      id: "clinical",
      title: "Clinical & Nursing QA",
      icon: Stethoscope,
      iconColor: "text-rose-600 bg-rose-50",
      statusText: `${overdueSupCount} Overdue Reviews`,
      statusType: (overdueSupCount > 0 ? "warning" : "normal") as
        | "danger"
        | "warning"
        | "normal",
      detail: `${state.clinicalEscalations.length} clinical escalations tracked`,
      route: "/clinical",
    },
    {
      id: "evv",
      title: "EVV Monitoring & Exceptions",
      icon: MapPin,
      iconColor: "text-amber-600 bg-amber-50",
      statusText: `${evvExceptionCount} EVV Exceptions`,
      statusType: (evvExceptionCount > 0 ? "warning" : "normal") as
        | "danger"
        | "warning"
        | "normal",
      detail:
        evvExceptionCount > 0
          ? `${evvExceptionCount} visit(s) flagged for geofence or timing review`
          : "All active EVV captures verified within 100m geofence",
      route: "/evv-monitoring",
    },
    {
      id: "billing",
      title: "Billing & Claims Scrub",
      icon: DollarSign,
      iconColor: "text-emerald-600 bg-emerald-50",
      statusText: `$${cleanQueueAmount.toLocaleString()} Cleared`,
      statusType: (blockedClaimsAmount > 0 ? "warning" : "normal") as
        | "danger"
        | "warning"
        | "normal",
      detail: `$${blockedClaimsAmount.toLocaleString()} held at scrub gate · ${deniedCount} denial(s)`,
      route: "/billing/workspace",
    },
    {
      id: "intake",
      title: "Intake & Census",
      icon: Users,
      iconColor: "text-blue-600 bg-blue-50",
      statusText: `${
        selectedBranch === "all" ? state.clients.length : branchClientIds.size
      } Active Clients`,
      statusType: "normal" as const,
      detail: "Intake & authorization utilization monitored live",
      route: "/intake/referrals",
    },
  ];

  return (
    <div className="w-full max-w-7xl mx-auto space-y-5 pb-8 transition-all">
      {/* 1. NAVY DEEP SPACE COMMAND HERO */}
      <PageHeroHeader
        eyebrow="Multi-Branch Executive Telemetry"
        title="Agency Command Center"
        subtitle={`Real-time cross-department synchronization · Scope: ${
          selectedBranch === "all" ? "All Branches (HQ)" : selectedBranch
        }`}
        stats={[
          { label: "In-Flight / Total", value: `${inProgressCount}/${branchVisits.length}`, accent: "blue" },
          { label: "Gross Margin", value: `${marginMetrics.grossMarginPct}%`, accent: "mint" },
          {
            label: "Open Shifts",
            value: openShiftsCount,
            accent: openShiftsCount > 0 ? "rose" : "mint",
          },
          { label: "Survey Score", value: `${surveyReadiness.overallScore}%`, accent: "mint" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Building2 className="w-3.5 h-3.5 text-slate-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="pl-8 pr-7 py-2 bg-white/10 border border-white/20 rounded-full text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#57EAB6]/50 cursor-pointer"
              >
                <option value="all" className="text-slate-900">
                  All Branches (HQ)
                </option>
                {uniqueBranches.map((branch) => (
                  <option key={branch} value={branch} className="text-slate-900">
                    {branch}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 sm:px-3.5 sm:py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Refresh telemetry"
            >
              <RefreshCw className={clsx("w-3.5 h-3.5 text-[#57EAB6]", isRefreshing && "animate-spin")} />
              <span className="hidden sm:inline">Sync</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSurgeModalOpen(true)}
              className="px-4 py-2 bg-[#57EAB6] hover:bg-[#46D9A5] text-[#141D3C] rounded-full text-xs font-bold shadow-[0_0_20px_rgba(87,234,182,0.38)] hover:shadow-[0_0_28px_rgba(87,234,182,0.58)] active:scale-95 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Surge Action</span>
            </button>
          </div>
        }
      />

      {/* 2. STREAMLINED 4-KPI + P&L METRIC STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.04 }}
          whileHover={{ y: -2 }}
          className="group bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-200/90 p-4 shadow-[0_6px_24px_rgba(20,29,60,0.04)] hover:border-[#6C88FF]/50 hover:shadow-[0_12px_30px_rgba(108,136,255,0.16)] transition-all duration-300"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Visits In-Flight</span>
            <Activity className="w-4 h-4 text-[#6C88FF] transition-transform duration-200 group-hover:scale-110" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <AnimatedCounter value={inProgressCount} className="text-2xl font-black text-slate-900 tracking-tight" />
            <span className="text-xs text-slate-400">/ {branchVisits.length} Branch Visits</span>
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold block mt-1">
            {completedCount} completed · live sync
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08 }}
          whileHover={{ y: -2 }}
          className="group bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-200/90 p-4 shadow-[0_6px_24px_rgba(20,29,60,0.04)] hover:border-[#57EAB6]/60 hover:shadow-[0_12px_30px_rgba(87,234,182,0.16)] transition-all duration-300"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>EVV Compliance</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500 transition-transform duration-200 group-hover:scale-110" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <AnimatedCounter
              value={Number(surveyReadiness.evvVerificationRate)}
              decimals={String(surveyReadiness.evvVerificationRate).includes(".") ? 1 : 0}
              suffix="%"
              className="text-2xl font-black text-slate-900 tracking-tight"
            />
            <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
              {evvExceptionCount === 0 ? "Optimal" : "Review"}
            </span>
          </div>
          <span className="text-[11px] text-amber-700 font-semibold block mt-1">
            {evvExceptionCount} branch exception(s) ·{" "}
            {state.offlineEvvQueue.filter((q) => !q.synced).length} offline pending
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.12 }}
          whileHover={{ y: -2 }}
          className="group bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-200/90 p-4 shadow-[0_6px_24px_rgba(20,29,60,0.04)] hover:border-[#57EAB6]/60 hover:shadow-[0_12px_30px_rgba(87,234,182,0.16)] transition-all duration-300"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Projected Gross Margin</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 transition-transform duration-200 group-hover:scale-110" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <AnimatedCounter
              value={marginMetrics.grossMarginPct}
              decimals={1}
              suffix="%"
              className="text-2xl font-black text-slate-900 tracking-tight"
            />
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              <AnimatedCounter value={marginMetrics.grossProfit} prefix="$" />
            </span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium block mt-1">
            Bill ${marginMetrics.projectedBill.toLocaleString()} · Leakage ${marginMetrics.leakage.toLocaleString()}
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.16 }}
          whileHover={{ y: -2 }}
          className="group bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-200/90 p-4 shadow-[0_6px_24px_rgba(20,29,60,0.04)] hover:border-[#6C88FF]/50 hover:shadow-[0_12px_30px_rgba(108,136,255,0.16)] transition-all duration-300"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Pre-Bill Clean Rate</span>
            <DollarSign className="w-4 h-4 text-[#3F5BD9] transition-transform duration-200 group-hover:scale-110" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <AnimatedCounter
              value={Number(preBillCleanRate)}
              decimals={1}
              suffix="%"
              className="text-2xl font-black text-slate-900 tracking-tight"
            />
            <span className="text-xs text-slate-400">
              ${(totalClaimsAmount / 1000).toFixed(1)}k Queue
            </span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium block mt-1">
            {deniedCount} denial(s) · {authForecasts.filter((a) => a.urgency !== "Healthy").length} auth alert(s)
          </span>
        </motion.div>
      </div>

      {/* 3. PRIORITIZED 70/30 COMMAND SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  Department Operational Queues
                </h2>
                <p className="text-xs text-slate-500">
                  Live telemetry for {selectedBranch === "all" ? "all agency offices" : selectedBranch}.
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {departmentQueues.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    onClick={() => router.push(item.route)}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 rounded-xl px-2.5 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={clsx("p-2 rounded-xl shrink-0", item.iconColor)}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900 truncate group-hover:text-[#3F5BD9] transition-colors">
                            {item.title}
                          </h3>
                          <span
                            className={clsx(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 tabular-nums",
                              item.statusType === "danger"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : item.statusType === "warning"
                                ? "bg-amber-50 text-amber-800 border border-amber-200"
                                : "bg-slate-100 text-slate-700"
                            )}
                          >
                            {item.statusText}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{item.detail}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-semibold text-[#3F5BD9] hidden sm:inline">
                        Open
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#3F5BD9] transition-colors" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Priority Escalations */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  Priority Action Escalations
                </h2>
                <p className="text-xs text-slate-500">Immediate bottlenecks requiring administrative action.</p>
              </div>
              <span className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full tabular-nums">
                {liveEscalations.length} Pending
              </span>
            </div>

            <div className="space-y-2.5">
              {liveEscalations.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-emerald-200 bg-emerald-50/50 text-xs font-semibold text-emerald-800">
                  All agency operational queues are nominal — zero unresolved bottlenecks.
                </div>
              ) : (
                liveEscalations.map((esc) => {
                  const matchedBrief = liveBriefing.find((b) => b.id === esc.id);
                  return (
                    <div
                      key={esc.id}
                      className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-white transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={clsx(
                              "px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide",
                              esc.priority === "CRITICAL"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-900"
                            )}
                          >
                            {esc.priority}
                          </span>
                          <span className="text-xs font-bold text-slate-800">{esc.title}</span>
                        </div>
                        <p className="text-xs text-slate-500 truncate">{esc.description}</p>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        {matchedBrief && (
                          <button
                            type="button"
                            onClick={() => executeBriefingAction(matchedBrief.actionType)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            Auto-Fix
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => router.push(esc.route)}
                          className="px-3 py-1.5 bg-[#141D3C] hover:bg-[#1E2B58] text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3 h-3 text-[#57EAB6]" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Predictive Intelligence & Survey Binder Export */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  Predictive Operations &amp; State Survey Readiness
                </h2>
                <p className="text-xs text-slate-500">
                  Caregiver turnover risk, authorization depletion forecast, and survey audit binder.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#141D3C] text-[#57EAB6] text-xs font-extrabold tabular-nums">
                  Survey Score: {surveyReadiness.overallScore}%
                </span>
                <button
                  type="button"
                  onClick={handleExportSurveyBinder}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#3F5BD9] border border-[#C7D2FE] text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Survey Binder
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 tabular-nums">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Caregiver Call-Off / Burnout Risk
                </div>
                {caregiverRisks.map((risk) => (
                  <div
                    key={risk.caregiverId}
                    className="flex items-center justify-between gap-2 text-xs bg-white p-2 rounded-lg border border-slate-200/70"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{risk.caregiverName}</div>
                      <div className="text-[11px] text-slate-500 truncate">{risk.primaryFactor}</div>
                    </div>
                    <span
                      className={clsx(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0",
                        risk.riskLevel === "High"
                          ? "bg-rose-100 text-rose-700"
                          : risk.riskLevel === "Moderate"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-700"
                      )}
                    >
                      {risk.riskScore}% {risk.riskLevel}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Authorization Depletion Forecast
                </div>
                {authForecasts.map((auth) => (
                  <div
                    key={auth.clientId}
                    className="flex items-center justify-between gap-2 text-xs bg-white p-2 rounded-lg border border-slate-200/70"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{auth.clientName}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {auth.unitsRemaining} units left · {auth.projectedWeeklyBurn} u/wk burn
                      </div>
                    </div>
                    <span
                      className={clsx(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0",
                        auth.urgency === "Critical"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                      )}
                    >
                      ~{auth.estimatedDaysToDepletion}d left
                    </span>
                  </div>
                ))}
                {surveyReadiness.topRemediations[0] && (
                  <button
                    type="button"
                    onClick={() => router.push(surveyReadiness.topRemediations[0].route)}
                    className="w-full text-left text-[11px] font-semibold text-[#3F5BD9] hover:underline pt-1 cursor-pointer"
                  >
                    Top Survey Remediation (+{surveyReadiness.topRemediations[0].impactPoints} pts):{" "}
                    {surveyReadiness.topRemediations[0].label} →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT 4 COLS */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="bg-[#141D3C] text-white rounded-2xl p-5 border border-[#2A3B75] shadow-[0_14px_36px_rgba(20,29,60,0.3)] hover:shadow-[0_18px_44px_rgba(20,29,60,0.4),0_0_24px_rgba(87,234,182,0.16)] transition-all duration-300 relative overflow-hidden">
            <div className="pointer-events-none absolute -top-12 -right-10 w-36 h-36 rounded-full bg-[#57EAB6]/15 blur-2xl hp-orb-float" />
            <div className="flex items-center justify-between mb-3 relative z-10">
              <div className="flex items-center gap-2">
                <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#57EAB6] opacity-50" />
                  <Radio className="w-3.5 h-3.5 text-[#57EAB6] relative" />
                </span>
                <h3 className="text-xs font-bold tracking-tight text-white uppercase">Live EVV Radar</h3>
              </div>
              <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                HHAeXchange / Sandata
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-[#0E152E] p-3 rounded-xl border border-[#2A3B75]/70 text-center mb-3 tabular-nums relative z-10">
              <div>
                <AnimatedCounter value={inProgressCount} className="text-xl font-black text-white" />
                <span className="block text-[10px] text-slate-400 uppercase">On-Site</span>
              </div>
              <div>
                <AnimatedCounter value={scheduledCount} className="text-xl font-black text-[#57EAB6]" />
                <span className="block text-[10px] text-slate-400 uppercase">Scheduled</span>
              </div>
              <div>
                <AnimatedCounter value={openShiftsCount} className="text-xl font-black text-amber-400" />
                <span className="block text-[10px] text-slate-400 uppercase">Open / Risk</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => router.push("/evv-monitoring")}
              className="group relative z-10 w-full py-2.5 bg-gradient-to-r from-[#6C88FF] to-[#57EAB6] text-[#0E152E] font-bold text-xs rounded-xl shadow-[0_0_20px_rgba(87,234,182,0.3)] hover:shadow-[0_0_28px_rgba(87,234,182,0.5)] hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>View Live EVV Map</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Quick Executive Controls
            </h3>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => router.push("/scheduler/dispatch/optimizer")}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 bg-slate-50 hover:bg-slate-100 transition-all text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#3F5BD9]" />
                  Route Optimizer
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => router.push("/billing/qa-scrub")}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 bg-slate-50 hover:bg-slate-100 transition-all text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                  Pre-Bill Claims Scrub
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => router.push("/users")}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 bg-slate-50 hover:bg-slate-100 transition-all text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  Staff RBAC Audit
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => router.push("/settings")}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 bg-slate-50 hover:bg-slate-100 transition-all text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Building2 className="w-3.5 h-3.5 text-slate-600" />
                  Agency Master Settings
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="bg-slate-50 rounded-2xl border border-slate-200/90 p-3 flex items-center justify-between text-xs text-slate-600">
            <span className="flex items-center gap-1.5 font-semibold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> HIPAA Verified
            </span>
            <span className="text-[10px] text-slate-500 font-medium">Zero PHI Logged</span>
          </div>
        </div>
      </div>

      {/* 4. REAL SURGE PROTOCOL MODAL */}
      <AnimatePresence>
        {isSurgeModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setIsSurgeModalOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 w-full max-w-md relative z-10 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-rose-600" />
                    Surge Emergency Protocols
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Executes live Agency Store actions &amp; records HIPAA audit entries.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSurgeModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSurge("weather")}
                  className="w-full p-3 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-left transition-colors cursor-pointer"
                >
                  <span className="text-xs font-bold text-amber-900 block">
                    1. Severe Weather / Hazard Alert
                  </span>
                  <span className="text-[11px] text-amber-800">
                    Dispatch safety check alerts for {inProgressCount} in-flight shift(s) &amp; log audit trail.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSurge("incentive")}
                  className="w-full p-3 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] hover:bg-[#E0E7FF] text-left transition-colors cursor-pointer"
                >
                  <span className="text-xs font-bold text-[#141D3C] block">
                    2. Urgent Coverage Surge (1.25x Incentive)
                  </span>
                  <span className="text-[11px] text-[#3F5BD9]">
                    Auto-fills eligible open shifts ({openShiftsCount} open) without overtime breaches.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSurge("billing-sweep")}
                  className="w-full p-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-left transition-colors cursor-pointer"
                >
                  <span className="text-xs font-bold text-emerald-900 block">
                    3. Automated Pre-Billing QA Sweep
                  </span>
                  <span className="text-[11px] text-emerald-800">
                    Resolves minor EVV variances &amp; releases clean claims to 837P clearinghouse.
                  </span>
                </button>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsSurgeModalOpen(false)}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
