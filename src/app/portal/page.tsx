"use client";

import React, { useMemo, useState } from "react";
import { motion, Variants } from "framer-motion";
import Link from "next/link";
import clsx from "clsx";
import { toast } from "sonner";
import {
  CalendarDays,
  MessageSquare,
  Receipt,
  Clock,
  ChevronRight,
  Heart,
  Star,
  Activity,
  CheckCircle,
  CheckCircle2,
  FileEdit,
  AlertCircle,
  Users,
  FileSignature,
  BellRing,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import {
  filterPortalConversations,
  filterPortalInvoices,
  filterPortalVisits,
  resolvePortalClient,
} from "@/lib/portal/patientScope";

const fadeUpVariant: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

interface PortalActivityItem {
  id: string;
  type: "visit_completed" | "care_plan_updated" | "incident_reported" | "document_action";
  title: string;
  description: string;
  timestamp: string;
  link: string | null;
}

export default function PortalOverviewPage() {
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const {
    state,
    getCaregiverById,
    confirmPortalVisit,
    togglePortalTodo,
  } = useAgencyStore();

  const isClient = currentUser?.role === "CLIENT";
  const [selectedActivity, setSelectedActivity] = useState<PortalActivityItem | null>(null);

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const clientVisits = useMemo(
    () => filterPortalVisits(state.visits, activeClient?.id),
    [state.visits, activeClient?.id]
  );

  const clientInvoices = useMemo(
    () => filterPortalInvoices(state.invoices, activeClient?.id),
    [state.invoices, activeClient?.id]
  );

  const clientConversations = useMemo(
    () => filterPortalConversations(state.conversations, activeClient),
    [state.conversations, activeClient]
  );

  const clientDocuments = useMemo(
    () =>
      activeClient
        ? state.portalDocuments.filter((d) => d.clientId === activeClient.id)
        : [],
    [state.portalDocuments, activeClient]
  );

  const pendingSignatures = useMemo(
    () => clientDocuments.filter((d) => d.needsSignature),
    [clientDocuments]
  );

  const clientTodos = useMemo(
    () =>
      activeClient
        ? state.portalTodos.filter((t) => t.clientId === activeClient.id)
        : [],
    [state.portalTodos, activeClient]
  );

  const liveTodayVisit = useMemo(
    () =>
      clientVisits.find((v) => v.visitDateLabel === "Today" && v.status === "In Progress") ||
      clientVisits.find((v) => v.visitDateLabel === "Today" && v.status === "Scheduled") ||
      clientVisits.find((v) => v.visitDateLabel === "Today" && v.status === "Completed") ||
      clientVisits.find((v) => v.visitDateLabel === "Today"),
    [clientVisits]
  );

  const liveCaregiver = useMemo(
    () => (liveTodayVisit ? getCaregiverById(liveTodayVisit.caregiverId) : undefined),
    [liveTodayVisit, getCaregiverById]
  );

  const upcomingVisits = useMemo(
    () =>
      clientVisits
        .filter((v) => v.id !== liveTodayVisit?.id && v.status !== "Completed")
        .slice(0, 3),
    [clientVisits, liveTodayVisit]
  );

  const unreadMessagesCount = useMemo(
    () => clientConversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [clientConversations]
  );

  const openBalance = useMemo(
    () =>
      clientInvoices
        .filter((inv) => inv.status !== "Paid")
        .reduce((sum, inv) => sum + inv.amount, 0),
    [clientInvoices]
  );

  const activePortalVisit = liveTodayVisit
    ? {
        id: liveTodayVisit.id,
        timeWindow: `${liveTodayVisit.scheduledStart} - ${liveTodayVisit.scheduledEnd}`,
        status:
          liveTodayVisit.status === "In Progress"
            ? "In progress"
            : liveTodayVisit.status === "Completed"
              ? "Completed"
              : liveTodayVisit.status === "Call-Off" || liveTodayVisit.status === "Unfilled"
                ? "Reassigning Caregiver"
                : "Scheduled",
        eta:
          liveTodayVisit.status === "Scheduled"
            ? liveTodayVisit.patientConfirmed
              ? "Confirmed"
              : "On schedule"
            : liveTodayVisit.status === "In Progress"
              ? `Clocked in ${liveTodayVisit.clockInTime ?? "Active"}`
              : "",
        caregiverName: liveCaregiver?.name ?? "Assigning Caregiver",
        caregiverCredentials: liveCaregiver?.credentials?.join(" • ") ?? "Verified Care Team",
        patientConfirmed: Boolean(liveTodayVisit.patientConfirmed),
      }
    : null;

  const getStatusProgress = (status: string) => {
    switch (status) {
      case "Scheduled":
        return 30;
      case "Reassigning Caregiver":
        return 20;
      case "In progress":
        return 75;
      case "Completed":
        return 100;
      default:
        return 0;
    }
  };

  const careTeam = useMemo(() => {
    const primaryCg = liveCaregiver ?? state.caregivers[0];
    const primaryThread = clientConversations.find((c) => c.categoryId === "Clients");
    const rnThread = clientConversations.find((c) => c.categoryId === "Care Team Channels");

    return [
      {
        id: "team-1",
        name: primaryCg?.name ?? "Maria Santos, CNA",
        role: primaryCg?.roleTitle ?? "Primary Caregiver",
        isPrimaryContact: true,
        href: primaryThread ? `/portal/messages?thread=${primaryThread.id}` : "/portal/messages",
      },
      {
        id: "team-2",
        name: "Rachel Miller, RN",
        role: "Clinical Supervisor RN",
        isPrimaryContact: false,
        href: rnThread ? `/portal/messages?thread=${rnThread.id}` : "/portal/messages",
      },
    ];
  }, [liveCaregiver, state.caregivers, clientConversations]);

  const activities = useMemo<PortalActivityItem[]>(() => {
    const list: PortalActivityItem[] = [];
    clientVisits
      .filter((v) => v.status === "Completed" || v.status === "In Progress")
      .slice(0, 3)
      .forEach((v) => {
        const cg = getCaregiverById(v.caregiverId);
        list.push({
          id: `act-${v.id}`,
          type: "visit_completed",
          title: v.status === "In Progress" ? "Visit in progress" : "Visit completed",
          description:
            v.visitNotes ??
            `${cg?.name ?? "Your caregiver"} ${v.status === "In Progress" ? "is currently on-site." : "completed your scheduled care plan visit."}`,
          timestamp: `${v.visitDateLabel} • ${v.scheduledStart}`,
          link: "/portal/visits",
        });
      });

    list.push({
      id: "act-cp",
      type: "care_plan_updated",
      title: `Care Plan v${activeClient?.carePlanVersion ?? "2.4"} active`,
      description:
        activeClient?.carePlanGoals?.[0] ??
        "Fall prevention and daily medication reminders synchronized with your care team.",
      timestamp: "Synced",
      link: "/portal/care-plan",
    });

    if (activeClient) {
      state.incidents
        .filter(
          (inc) =>
            !inc.isRestricted &&
            (inc.linkedVisit?.patientName === activeClient.name ||
              inc.peopleInvolved.some(
                (p) => p.role === "Patient" && p.name === activeClient.name
              ))
        )
        .slice(0, 2)
        .forEach((inc) => {
          list.push({
            id: `act-inc-${inc.id}`,
            type: "incident_reported",
            title: `Safety Update: ${inc.type}`,
            description: inc.description,
            timestamp: inc.incidentDate,
            link: null,
          });
        });
    }

    return list;
  }, [clientVisits, getCaregiverById, activeClient, state.incidents]);

  const firstName =
    activeClient?.name.split(" ")[0] ??
    currentUser?.name.split(" ")[0] ??
    "Patient";

  const nextVisitLabel = upcomingVisits[0]
    ? `${upcomingVisits[0].visitDateLabel}, ${upcomingVisits[0].scheduledStart}`
    : activePortalVisit
      ? `Today, ${liveTodayVisit?.scheduledStart}`
      : "No upcoming visits";

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={staggerContainer}
      className="max-w-7xl mx-auto space-y-5 pb-6"
    >
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <motion.div variants={fadeUpVariant} className="relative z-10">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Good morning,{" "}
              <span className="text-brand-teal">
                {isClient ? firstName : currentUser?.name.split(" ")[0] ?? "Family"}
              </span>
            </h1>
            {!isClient && (
              <span className="bg-brand-teal/10 text-brand-teal text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-brand-teal/20 flex items-center gap-1">
                <Users className="w-3 h-3" />
                Proxy Access
              </span>
            )}
          </div>
          <p className="text-text-secondary text-sm max-w-2xl">
            {isClient
              ? "Here is your live home care schedule, care team updates, and reminders."
              : `Viewing live care updates for ${activeClient?.name ?? "your loved one"}.`}
          </p>
        </motion.div>

        <motion.div variants={fadeUpVariant} className="flex flex-wrap gap-2">
          {pendingSignatures.length > 0 && (
            <Link
              href={`/portal/documents/${pendingSignatures[0].id}`}
              className="min-h-[44px] bg-rose-50 text-rose-700 hover:bg-rose-100 px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 border border-rose-200"
            >
              <FileSignature className="w-4 h-4" />
              {pendingSignatures.length} Document Needs Signature
            </Link>
          )}
          {!isClient && (
            <Link
              href="/portal/settings?tab=notifications"
              className="min-h-[44px] bg-white text-slate-700 hover:bg-slate-50 px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 border border-slate-200"
            >
              <BellRing className="w-4 h-4 text-brand-teal" />
              Manage SMS Alerts
            </Link>
          )}
        </motion.div>
      </div>

      {/* Low Authorization Alert */}
      {activeClient && activeClient.authExpiresInDays <= 14 && (
        <motion.div
          variants={fadeUpVariant}
          className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-amber-950">
                Care Authorization Renewal Reminder ({activeClient.payer})
              </div>
              <p className="text-xs text-amber-800 mt-0.5">
                {activeClient.authorizedUnitsRemaining} of {activeClient.authorizedUnitsTotal} authorized care units remaining • Expires in {activeClient.authExpiresInDays} days.
              </p>
            </div>
          </div>
          <Link
            href="/portal/billing"
            className="min-h-[44px] px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold inline-flex items-center justify-center shrink-0"
          >
            Review Coverage
          </Link>
        </motion.div>
      )}

      {/* Hero: Today's Visit Card */}
      {activePortalVisit ? (
        <motion.div
          variants={fadeUpVariant}
          className="relative overflow-hidden hp-light-hero rounded-2xl p-5 sm:p-6 text-slate-900"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#6C88FF] via-[#57EAB6] to-[#6C88FF]"
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <div className="bg-[#EEF2FF] px-3 py-1.5 rounded-full border border-[#C7D2FE] text-[#3F5BD9] text-xs font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#3F5BD9]" />
                  <span>Today&apos;s Visit • {activePortalVisit.timeWindow}</span>
                </div>
                <div
                  className={clsx(
                    "px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-2",
                    activePortalVisit.status === "In progress"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : activePortalVisit.status === "Completed"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-white text-slate-700 border-slate-200"
                  )}
                >
                  {activePortalVisit.status === "In progress" && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  )}
                  {activePortalVisit.status}
                  {activePortalVisit.eta && <span className="opacity-90">• {activePortalVisit.eta}</span>}
                </div>
              </div>

              <div className="mb-5">
                <div className="flex justify-between text-xs font-medium text-slate-500 mb-2 px-1">
                  <span>Scheduled</span>
                  <span>Confirmed</span>
                  <span>In Progress</span>
                  <span>Completed</span>
                </div>
                <div className="h-2.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${getStatusProgress(activePortalVisit.status)}%` }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full bg-gradient-to-r from-[#6C88FF] to-[#57EAB6] rounded-full hp-shimmer-sweep"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <Link
                  href="/portal/visits"
                  className="flex items-center gap-3.5 bg-white/95 px-4 py-2.5 rounded-xl border border-slate-200/90 hover:border-[#6C88FF]/45 hover:shadow-xs transition-all"
                >
                  <div className="relative">
                    <div className="w-11 h-11 rounded-full bg-[#EEF2FF] text-[#3F5BD9] flex items-center justify-center font-semibold border border-[#C7D2FE]">
                      {activePortalVisit.caregiverName.charAt(0)}
                    </div>
                    <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white w-4 h-4 rounded-full flex items-center justify-center">
                      <Star className="w-2.5 h-2.5 fill-current" />
                    </div>
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-slate-900">
                      {activePortalVisit.caregiverName}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      {activePortalVisit.caregiverCredentials}
                    </div>
                  </div>
                </Link>

                <div className="flex flex-wrap items-center gap-2.5">
                  {activePortalVisit.status === "Scheduled" &&
                    !activePortalVisit.patientConfirmed && (
                      <button
                        type="button"
                        onClick={() => {
                          confirmPortalVisit(activePortalVisit.id);
                          toast.success("Today's visit confirmed with Care Team!");
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-xl hp-primary-btn text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#57EAB6]" />
                        Confirm Today&apos;s Visit
                      </button>
                    )}
                  <Link
                    href="/portal/visits"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    Visit Details <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      ) : (
        <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">No visit scheduled for today</h2>
            <p className="text-xs text-slate-500 mt-1">
              View your upcoming calendar or request a new shift in My Schedule.
            </p>
          </div>
          <Link
            href="/portal/schedule"
            className="min-h-[44px] px-4 py-2 bg-brand-teal text-white rounded-xl text-xs font-semibold flex items-center"
          >
            View Schedule
          </Link>
        </div>
      )}

      {/* Quick Stats Grid */}
      <motion.div variants={staggerContainer} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            icon: CalendarDays,
            label: "Next Visit",
            value: nextVisitLabel,
            bg: "bg-brand-teal/15",
            text: "text-brand-teal",
            href: "/portal/schedule",
          },
          {
            icon: MessageSquare,
            label: "Unread Messages",
            value: unreadMessagesCount,
            bg: "bg-amber-100",
            text: "text-amber-700",
            dot: unreadMessagesCount > 0,
            href: "/portal/messages",
          },
          {
            icon: Receipt,
            label: "Balance Due",
            value: `$${openBalance.toFixed(2)}`,
            bg: "bg-emerald-100",
            text: "text-emerald-700",
            href: "/portal/billing",
          },
        ].map((stat, i) => (
          <Link href={stat.href} key={i} className="block">
            <motion.div
              variants={fadeUpVariant}
              className="group bg-white/85 backdrop-blur-xl p-4 rounded-2xl shadow-[0_6px_32px_rgba(0,0,0,0.04)] border border-slate-200/80 cursor-pointer transition-all hover:shadow-[0_10px_30px_rgba(0,0,0,0.06)] hover:border-brand-primary/40 h-full"
            >
              <div className="relative z-10 flex items-center gap-4">
                <div
                  className={`relative w-11 h-11 rounded-xl ${stat.bg} flex items-center justify-center ${stat.text}`}
                >
                  <stat.icon className="w-5 h-5" />
                  {stat.dot && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-text-secondary mb-0.5">{stat.label}</div>
                  <div className="text-lg font-bold text-text-primary truncate">{stat.value}</div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-brand-teal group-hover:translate-x-1 transition-all" />
              </div>
            </motion.div>
          </Link>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Main Content Area (2/3 width) */}
        <motion.div variants={staggerContainer} className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-teal" />
              Recent Activity Feed
            </h2>
          </div>

          <div className="space-y-3">
            {activities.map((activity) => {
              const isVisit = activity.type === "visit_completed";
              const isCarePlan = activity.type === "care_plan_updated";
              const Icon = isVisit ? CheckCircle : isCarePlan ? FileEdit : AlertCircle;

              const card = (
                <motion.div
                  variants={fadeUpVariant}
                  onClick={() => {
                    if (!activity.link) setSelectedActivity(activity);
                  }}
                  className="bg-white/90 backdrop-blur-xl p-4 rounded-2xl shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200/80 hover:border-brand-primary/40 transition-all group cursor-pointer"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={clsx(
                        "w-10 h-10 rounded-full flex items-center justify-center shrink-0 border",
                        isVisit && "bg-emerald-100 border-emerald-200 text-emerald-700",
                        isCarePlan && "bg-blue-100 border-blue-200 text-blue-700",
                        !isVisit && !isCarePlan && "bg-amber-100 border-amber-200 text-amber-700"
                      )}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                        <span className="font-semibold text-sm text-text-primary">
                          {activity.title}
                        </span>
                        <span className="text-xs font-medium text-text-secondary">
                          {activity.timestamp}
                        </span>
                      </div>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {activity.description}
                      </p>
                      <div className="mt-2.5 flex items-center text-xs font-semibold text-brand-teal">
                        {activity.link ? "View details" : "Inspect safety summary"}{" "}
                        <ChevronRight className="w-4 h-4 ml-0.5 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              );

              return activity.link ? (
                <Link key={activity.id} href={activity.link} className="block">
                  {card}
                </Link>
              ) : (
                <div key={activity.id}>{card}</div>
              );
            })}
          </div>

          {/* Action Checklist */}
          {clientTodos.length > 0 && (
            <div className="bg-white/90 backdrop-blur-xl rounded-2xl p-5 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
                  <Heart className="w-4 h-4 text-brand-teal" />
                  {isClient ? "My Action Items & Reminders" : "Family Action Checklist"}
                </h2>
                <Link
                  href="/portal/care-plan"
                  className="text-xs font-semibold text-brand-teal hover:underline"
                >
                  Open Care Plan
                </Link>
              </div>
              <div className="space-y-2">
                {clientTodos.map((todo) => (
                  <button
                    key={todo.id}
                    type="button"
                    onClick={() => togglePortalTodo(todo.id)}
                    className="w-full min-h-[44px] text-left p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CheckCircle2
                        className={clsx(
                          "w-5 h-5 shrink-0",
                          todo.completed ? "text-emerald-600" : "text-slate-300"
                        )}
                      />
                      <span
                        className={clsx(
                          "text-xs sm:text-sm truncate",
                          todo.completed ? "line-through text-slate-400" : "text-slate-800 font-medium"
                        )}
                      >
                        {todo.text}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 shrink-0">
                      {todo.dueDate}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* Right Sidebar Area (1/3 width) */}
        <motion.div variants={staggerContainer} className="space-y-5">
          {/* Upcoming Visits */}
          <motion.section variants={fadeUpVariant}>
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="text-lg font-semibold text-text-primary">Upcoming</h2>
              <Link
                href="/portal/schedule"
                aria-label="Open full schedule"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-brand-teal hover:bg-brand-teal/10 rounded-full transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </Link>
            </div>
            <div className="bg-white/90 rounded-2xl shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 overflow-hidden">
              {upcomingVisits.length === 0 ? (
                <div className="p-5 text-xs text-slate-500">
                  No additional upcoming shifts scheduled yet.
                </div>
              ) : (
                upcomingVisits.map((visit, idx) => {
                  const cg = getCaregiverById(visit.caregiverId);
                  return (
                    <Link
                      href="/portal/schedule"
                      key={visit.id}
                      className={`block group p-4 hover:bg-slate-50 transition-colors ${
                        idx !== upcomingVisits.length - 1 ? "border-b border-slate-200" : ""
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="text-sm font-semibold text-slate-800">
                          {visit.visitDateLabel}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5" />
                          {visit.scheduledStart} - {visit.scheduledEnd}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <div className="w-7 h-7 rounded-full bg-brand-teal/15 text-brand-teal flex items-center justify-center text-xs font-semibold">
                            {(cg?.name ?? "?").charAt(0)}
                          </div>
                          <span className="text-xs text-slate-700 font-medium">
                            {cg?.name ?? "Assigning Caregiver"}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </motion.section>

          {/* Care Team */}
          <motion.section variants={fadeUpVariant}>
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="text-lg font-semibold text-text-primary">
                {isClient ? "My Care Team" : "Care Team"}
              </h2>
            </div>
            <div className="space-y-3">
              {careTeam.map((member) => (
                <Link
                  href={member.href}
                  key={member.id}
                  className="group bg-white/90 p-4 rounded-2xl shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 flex items-center justify-between hover:border-brand-primary/40 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-semibold border border-slate-200">
                        {member.name.charAt(0)}
                      </div>
                      {member.isPrimaryContact && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-brand-teal rounded-full border-2 border-white flex items-center justify-center">
                          <Star className="w-2 h-2 text-white fill-current" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-text-primary truncate group-hover:text-brand-teal transition-colors">
                        {member.name}
                      </div>
                      <div className="text-xs text-text-secondary truncate">{member.role}</div>
                    </div>
                  </div>
                  <div className="p-2 text-brand-teal group-hover:bg-brand-teal/10 rounded-lg transition-colors shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                </Link>
              ))}
            </div>
          </motion.section>
        </motion.div>
      </div>

      {/* Incident / Safety Activity Modal */}
      {selectedActivity && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedActivity(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-5 border border-slate-200 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">{selectedActivity.title}</h3>
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
                aria-label="Close safety summary"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="text-xs text-slate-500">Logged: {selectedActivity.timestamp}</div>
            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              {selectedActivity.description}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Link
                href="/portal/care-plan?concern=1"
                className="min-h-[44px] px-4 py-2 bg-brand-teal text-white rounded-xl text-xs font-semibold inline-flex items-center"
              >
                Message RN Supervisor
              </Link>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
