"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  UserCircle,
  HeartHandshake,
  CalendarDays,
  Loader2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  Activity,
  LockKeyhole,
  Zap,
  RotateCcw,
  Shield,
  ScanEye,
  Cpu,
  Globe,
  Sparkles,
  ArrowRight,
  UserPlus,
  PhoneCall,
  Stethoscope,
  ClipboardCheck,
  GraduationCap
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Role } from "@/types/rbac";
import { HomePulseLogo } from "@/components/brand/HomePulseLogo";

type LoginRole = Role;

interface RoleConfig {
  role: Role;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  email: string;
  badge: string;
  badgeColor: string;
  metrics: { label: string; value: string }[];
  highlights: string[];
  spotlightTitle: string;
  spotlightHighlight: string;
  features: { icon: React.ComponentType<{ className?: string }>; title: string; desc: string }[];
}

const ROLE_DATA: Record<LoginRole, RoleConfig> = {
  ADMIN: {
    role: "ADMIN",
    title: "Agency Executive & Admin",
    subtitle: "Full Governance & Operations",
    description: "Complete agency oversight, financial reporting, compliance auditing, and multi-branch management.",
    icon: ShieldCheck,
    email: "admin@homepulse.com",
    badge: "Full Governance",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    metrics: [
      { label: "Active Staff", value: "248 Staff" },
      { label: "HIPAA Audit", value: "99.9%" },
      { label: "Revenue", value: "$1.42M" },
    ],
    highlights: ["Executive BI Dashboards", "Payroll Engine", "Compliance Audit Trails"],
    spotlightTitle: "Autonomous Home Healthcare",
    spotlightHighlight: "Governance Platform",
    features: [
      {
        icon: ScanEye,
        title: "Automated Security & Compliance Auditing",
        desc: "Continuous EVV telemetry scanning and red-teaming compliance simulations."
      },
      {
        icon: Cpu,
        title: "AI-powered Analysis & Telemetry",
        desc: "Real-time threat detection and revenue forecasting using proprietary neural networks."
      },
      {
        icon: Globe,
        title: "Enterprise-grade Reliability",
        desc: "99.99% uptime with global compliance and sovereign data nodes."
      }
    ]
  },
  INTAKE_COORDINATOR: {
    role: "INTAKE_COORDINATOR",
    title: "Intake Coordinator",
    subtitle: "Referrals & New Inquiries",
    description: "Manage incoming inquiries, schedule initial assessments, and guide families through the onboarding process.",
    icon: PhoneCall,
    email: "intake@homepulse.com",
    badge: "Intake Desk",
    badgeColor: "bg-teal-50 text-teal-700 border-teal-200",
    metrics: [
      { label: "New Inquiries", value: "12 Today" },
      { label: "Avg Wait", value: "14 mins" },
      { label: "Conv. Rate", value: "76%" },
    ],
    highlights: ["Urgency Queue", "Pipeline Kanban", "Quick Assessment Booking"],
    spotlightTitle: "First Contact & Family",
    spotlightHighlight: "Onboarding Experience",
    features: [
      {
        icon: Activity,
        title: "Real-time Urgency Queue",
        desc: "Prioritize hospital discharges and critical leads instantly."
      },
      {
        icon: Globe,
        title: "Integrated Intake Pipeline",
        desc: "Seamless handoff from inquiry to signed care plan."
      },
      {
        icon: ShieldCheck,
        title: "Quick Assessment Booking",
        desc: "Book available RN assessors while on the phone with families."
      }
    ]
  },
  HR: {
    role: "HR",
    title: "HR Manager & Recruiter",
    subtitle: "Staffing & Compliance Portal",
    description: "Recruiting pipelines, candidate onboarding, caregiver roster management, credential watchlist, and training LMS.",
    icon: UserPlus,
    email: "sarah.jenkins@homepulse.com",
    badge: "HR & Recruiting Desk",
    badgeColor: "bg-purple-50 text-purple-700 border-purple-200",
    metrics: [
      { label: "Pipeline", value: "14 Candidates" },
      { label: "Credential Alerts", value: "3 Expiring" },
      { label: "Retention Rate", value: "94.2%" },
    ],
    highlights: ["Recruiting Pipeline Board", "Credential Watchlist", "Roster & Onboarding"],
    spotlightTitle: "Caregiver Talent & Enterprise",
    spotlightHighlight: "HR Management Hub",
    features: [
      {
        icon: ScanEye,
        title: "Automated Candidate Verification",
        desc: "Instant background check tracking, OIG clearances, and license verification."
      },
      {
        icon: Cpu,
        title: "Credential Watchlist Alerts",
        desc: "Proactive automated notifications for expiring CPR, TB, and driver licenses."
      },
      {
        icon: Globe,
        title: "Integrated LMS & Training Desk",
        desc: "Assign required compliance modules and track staff certification completion."
      }
    ]
  },
  SCHEDULER: {
    role: "SCHEDULER",
    title: "Scheduler & Dispatcher",
    subtitle: "AI Shift Matching & Call-Off Queue",
    description: "Real-time dispatch, call-off coverage resolution, OT prevention, and automated caregiver matching.",
    icon: CalendarDays,
    email: "alex.rivera@homepulse.com",
    badge: "Live Dispatcher Hub",
    badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
    metrics: [
      { label: "Fill Rate", value: "98.6%" },
      { label: "Open Call-offs", value: "2 Pending" },
      { label: "Avg Dispatch", value: "< 4 mins" },
    ],
    highlights: ["Interactive Drag & Drop Calendar", "Automated Coverage", "Smart Caregiver Match"],
    spotlightTitle: "Intelligent Shift Dispatch &",
    spotlightHighlight: "AI Route Optimizer",
    features: [
      {
        icon: Zap,
        title: "Instant Shift Coverage Engine",
        desc: "Predictive call-off fill suggestions with distance-aware matching."
      },
      {
        icon: Cpu,
        title: "Overtime Prevention Guard",
        desc: "Real-time scheduling telemetry to eliminate unauthorized OT costs."
      },
      {
        icon: Globe,
        title: "Multi-Branch Synchronization",
        desc: "Seamless live syncing across all regional dispatcher hubs."
      }
    ]
  },
  CAREGIVER: {
    role: "CAREGIVER",
    title: "Caregiver & Field Staff",
    subtitle: "Mobile Visit EVV & Care Charting",
    description: "GPS location verification, digital task charting, care plan sign-off, and open shift discovery.",
    icon: HeartHandshake,
    email: "maria.santos@homepulse.com",
    badge: "GPS EVV Enabled",
    badgeColor: "bg-teal-50 text-teal-700 border-teal-200",
    metrics: [
      { label: "EVV Score", value: "100%" },
      { label: "Assigned Visits", value: "6 Today" },
      { label: "Rating Score", value: "4.95 ★" },
    ],
    highlights: ["One-Tap Visit Clock-In", "Care Plan Access", "Instant Shift Claiming"],
    spotlightTitle: "Mobile Point-of-Care &",
    spotlightHighlight: "Verified EVV Portal",
    features: [
      {
        icon: Shield,
        title: "Offline-First Mobile Verification",
        desc: "Clock-in seamlessly even in low connectivity home health environments."
      },
      {
        icon: ScanEye,
        title: "Instant Care Charting",
        desc: "Voice and touch digital vitals logging with immediate supervisor sync."
      },
      {
        icon: Globe,
        title: "Open Shift Instant Marketplace",
        desc: "Claim premium overtime and open shifts directly from your mobile desk."
      }
    ]
  },
  CLIENT: {
    role: "CLIENT",
    title: "Patient Portal",
    subtitle: "Self-Service Care Portal",
    description: "View your schedule, manage your care plan, and communicate directly with your care team.",
    icon: UserCircle,
    email: "patient@homepulse.com",
    badge: "Patient Desk",
    badgeColor: "bg-pink-50 text-pink-700 border-pink-200",
    metrics: [
      { label: "Next Visit", value: "Today, 2pm" },
      { label: "Care Team", value: "3 Members" },
      { label: "Messages", value: "1 Unread" },
    ],
    highlights: ["My Schedule", "My Care Plan", "Direct Messaging"],
    spotlightTitle: "Personalized Care &",
    spotlightHighlight: "Patient Self-Service",
    features: [
      {
        icon: CalendarDays,
        title: "My Schedule & Visits",
        desc: "View upcoming visits and request changes to your schedule directly."
      },
      {
        icon: HeartHandshake,
        title: "My Active Care Plan",
        desc: "Review your goals and tasks that your caregivers help you with."
      },
      {
        icon: Globe,
        title: "Direct Care Team Access",
        desc: "Securely message your caregivers and coordinators anytime."
      }
    ]
  },
  FAMILY: {
    role: "FAMILY",
    title: "Family Portal",
    subtitle: "Transparent Care Monitoring",
    description: "Live caregiver arrival tracking, visit notes, shift schedules, and direct family communications.",
    icon: UserCircle,
    email: "family@homepulse.com",
    badge: "Family Desk",
    badgeColor: "bg-amber-50 text-amber-700 border-amber-200",
    metrics: [
      { label: "Caregiver Status", value: "En Route" },
      { label: "Completed Visits", value: "34 / Mo" },
      { label: "Satisfaction", value: "100%" },
    ],
    highlights: ["Live GPS Tracker", "Care Plan Verification", "Family Messaging Hub"],
    spotlightTitle: "Real-Time Family Transparency &",
    spotlightHighlight: "Patient Wellness Desk",
    features: [
      {
        icon: ShieldCheck,
        title: "Live Caregiver Arrival Tracking",
        desc: "Real-time map telemetry showing caregiver ETA and visit start times."
      },
      {
        icon: Activity,
        title: "Daily Care Summary Feed",
        desc: "Verified shift notes, meal tracking, and medication check-offs."
      },
      {
        icon: Globe,
        title: "Direct Agency Concierge Line",
        desc: "Encrypted messaging with care coordinators and nursing leads."
      }
    ]
  },
  BILLING_FINANCE_STAFF: {
    role: "BILLING_FINANCE_STAFF",
    title: "Billing & Finance Staff",
    subtitle: "Financial Operations & Claims",
    description: "Manage pre-billing scrubs, claim submissions, accounts receivable, and financial reporting.",
    icon: Activity,
    email: "billing@homepulse.com",
    badge: "Billing Desk",
    badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
    metrics: [
      { label: "Pending Claims", value: "45" },
      { label: "Scrub Error Rate", value: "2.1%" },
      { label: "AR Days", value: "34 Days" },
    ],
    highlights: ["Automated Scrubbing", "Denial Management", "Clean Claim Rate"],
    spotlightTitle: "Financial Hub &",
    spotlightHighlight: "Revenue Cycle",
    features: [
      {
        icon: Activity,
        title: "Pre-Billing Scrubbing",
        desc: "Automated validation rules catch errors before submission."
      },
      {
        icon: ShieldCheck,
        title: "Denial Work Queue",
        desc: "Integrated workflow for appealing and correcting denied claims."
      },
      {
        icon: Globe,
        title: "AR Aging Analysis",
        desc: "Real-time visibility into outstanding accounts receivable."
      }
    ]
  },
  CLINICAL_SUPERVISOR_RN: {
    role: "CLINICAL_SUPERVISOR_RN",
    title: "Clinical Supervisor / RN",
    subtitle: "Clinical Oversight & Compliance",
    description: "Full chart access, care plan authorship, medication oversight, and clinical incident review.",
    icon: Stethoscope,
    email: "rachel.miller@homepulse.com",
    badge: "Clinical Hub",
    badgeColor: "bg-teal-50 text-teal-700 border-teal-200",
    metrics: [
      { label: "Plans Due", value: "8" },
      { label: "Incidents", value: "2 Open" },
      { label: "Visits", value: "4 This Week" },
    ],
    highlights: ["Clinical Escalation Queue", "Care Plan Review", "Incident Sign-off"],
    spotlightTitle: "Clinical Command Center &",
    spotlightHighlight: "Patient Health Oversight",
    features: [
      {
        icon: Activity,
        title: "Clinical Escalation Queue",
        desc: "Real-time condition change reports and urgent clinical questions from the field."
      },
      {
        icon: ShieldCheck,
        title: "Care Plan Review Queue",
        desc: "Automated tracking for periodic reviews, post-hospitalization, and incident-triggered updates."
      },
      {
        icon: Globe,
        title: "Restricted Incident Review",
        desc: "High-priority clinical review for falls, medication errors, and restricted incidents."
      }
    ]
  },
  FIELD_SUPERVISOR: {
    role: "FIELD_SUPERVISOR",
    title: "Field Supervisor",
    subtitle: "On-Site Assessments & Support",
    description: "Conduct supervisory visits, evaluate caregivers in the field, handle on-site incidents, and ensure care quality.",
    icon: ClipboardCheck,
    email: "supervisor@homepulse.com",
    badge: "Field Ops",
    badgeColor: "bg-orange-50 text-orange-700 border-orange-200",
    metrics: [
      { label: "Visits Today", value: "4" },
      { label: "Caregivers", value: "12" },
      { label: "Incidents", value: "0" },
    ],
    highlights: ["Supervisory Visits", "On-site Evaluations", "Incident Reporting"],
    spotlightTitle: "Field Operations &",
    spotlightHighlight: "Quality Assurance",
    features: [
      {
        icon: ScanEye,
        title: "On-Site Caregiver Evaluations",
        desc: "Document and review caregiver performance during actual client visits."
      },
      {
        icon: Activity,
        title: "Supervisory Visit Logs",
        desc: "Complete required supervisory visits and update care plans from the field."
      },
      {
        icon: ShieldCheck,
        title: "Field Incident Management",
        desc: "Respond to and document critical incidents happening at client homes."
      }
    ]
  },
  QA_COMPLIANCE_OFFICER: {
    role: "QA_COMPLIANCE_OFFICER",
    title: "QA & Compliance",
    subtitle: "Audits & Regulatory Oversight",
    description: "Agency-wide audits, restricted incident visibility, state reporting, and compliance verification.",
    icon: ShieldCheck,
    email: "david.chen@homepulse.com",
    badge: "Compliance Hub",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    metrics: [
      { label: "Survey Score", value: "99%" },
      { label: "Restricted", value: "0 Open" },
      { label: "Deadlines", value: "2 Due" },
    ],
    highlights: ["State Reporting Tracker", "Unscoped Incident Queue", "Mock Surveys"],
    spotlightTitle: "Quality Assurance &",
    spotlightHighlight: "Regulatory Compliance",
    features: [
      {
        icon: Activity,
        title: "State Reporting Deadline Tracker",
        desc: "Proactive countdowns for serious incidents to prevent state citations."
      },
      {
        icon: ShieldCheck,
        title: "Agency-Wide Incident Visibility",
        desc: "Full unscoped access to restricted incidents for thorough investigation."
      },
      {
        icon: Globe,
        title: "Compliance Verification Queue",
        desc: "Monitor all 9 tracked compliance categories to maintain survey readiness."
      }
    ]
  },
  PARTNER: {
    role: "PARTNER",
    title: "Partner Portal",
    subtitle: "Referral & Patient Management",
    description: "Manage referrals, track patient admissions, and communicate securely with our intake team.",
    icon: HeartHandshake,
    email: "partner@organization.com",
    badge: "Partner Portal",
    badgeColor: "bg-teal-50 text-teal-700 border-teal-200",
    metrics: [
      { label: "Referrals", value: "14" },
      { label: "Active", value: "8" },
      { label: "Messages", value: "2 New" },
    ],
    highlights: ["Submit Referrals", "Track Admissions", "Direct Messaging"],
    spotlightTitle: "Collaborative Care &",
    spotlightHighlight: "Partner Management",
    features: [
      {
        icon: Zap,
        title: "Fast Referral Submission",
        desc: "Streamlined process for submitting new patient referrals securely."
      },
      {
        icon: Activity,
        title: "Real-time Status Tracking",
        desc: "Monitor the admission progress of your referred patients instantly."
      },
      {
        icon: Globe,
        title: "Secure Communication Hub",
        desc: "Direct and encrypted messaging with our intake and care teams."
      }
    ]
  },
  TRAINER: {
    role: "TRAINER",
    title: "Training Administrator",
    subtitle: "LMS & Content Management",
    description: "Manage the learning management system, build courses, track quiz performance, and map compliance requirements.",
    icon: GraduationCap,
    email: "trainer@homepulse.com",
    badge: "LMS Admin",
    badgeColor: "bg-teal-50 text-teal-700 border-teal-200",
    metrics: [
      { label: "Courses", value: "42" },
      { label: "Enrollments", value: "1,248" },
      { label: "Reviews", value: "3 Pending" },
    ],
    highlights: ["Course Builder", "Quiz Analytics", "Compliance Mapping"],
    spotlightTitle: "Training & Development",
    spotlightHighlight: "LMS Portal",
    features: [
      {
        icon: Globe,
        title: "Advanced Course Builder",
        desc: "Easily author interactive content with video, PDF, and quizzes."
      },
      {
        icon: Activity,
        title: "Quiz Analytics",
        desc: "Track learner performance and identify ambiguous content."
      },
      {
        icon: ShieldCheck,
        title: "Compliance Linked",
        desc: "Map courses directly to state and federal compliance requirements."
      }
    ]
  }
};

function RoleSelectorGrid({
  selectedRole,
  onSelect,
}: {
  selectedRole: LoginRole;
  onSelect: (roleKey: LoginRole) => void;
}) {
  return (
    <div className="flex flex-col space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C7D2FE] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#57EAB6]" />
          Select Workspace Role
        </span>
        <span className="text-[11px] text-[#A8B7DC]/75 hidden sm:inline-block">
          Auto-fills demo credentials
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-1.5 sm:gap-2">
        {(Object.keys(ROLE_DATA) as LoginRole[]).map((roleKey) => {
          const rItem = ROLE_DATA[roleKey];
          const isSel = selectedRole === roleKey;
          const RIcon = rItem.icon;

          return (
            <button
              key={roleKey}
              type="button"
              onClick={() => onSelect(roleKey)}
              className={`px-2.5 py-2 rounded-xl border text-left transition-all duration-200 flex items-center gap-2 cursor-pointer hover:-translate-y-0.5 ${
                isSel
                  ? "bg-[#1E2B58] border-[#6C88FF] text-white shadow-[0_4px_16px_rgba(108,136,255,0.28)] ring-1 ring-[#6C88FF]/40"
                  : "bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-slate-300 hover:text-white"
              }`}
            >
              <div
                className={`p-1.5 rounded-lg shrink-0 transition-colors ${
                  isSel ? "bg-gradient-to-br from-[#6C88FF] to-[#5371F3] text-white" : "bg-white/10 text-[#A8B7DC]"
                }`}
              >
                <RIcon className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[11px] truncate leading-tight">
                  {rItem.title.split(" ")[0]}
                </div>
                <div className="text-[9.5px] text-[#A8B7DC]/75 truncate leading-tight mt-0.5">
                  {rItem.badge}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [selectedRole, setSelectedRole] = useState<LoginRole>("ADMIN");
  const [email, setEmail] = useState<string>(ROLE_DATA.ADMIN.email);
  const [password, setPassword] = useState<string>("••••••••••••");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [showForgotModal, setShowForgotModal] = useState<boolean>(false);
  const [resetSent, setResetSent] = useState<boolean>(false);

  // Auto update form credentials when a role is selected
  const handleRoleSelect = (role: LoginRole) => {
    setSelectedRole(role);
    setEmail(ROLE_DATA[role].email);
    setPassword("••••••••••••");
  };

  const handleResetCredentials = () => {
    const current = ROLE_DATA[selectedRole];
    setEmail(current.email);
    setPassword("••••••••••••");
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    setTimeout(() => {
      login(selectedRole);
      setIsLoading(false);

      if (selectedRole === "ADMIN") {
        router.push("/dashboard");
      } else if (selectedRole === "SCHEDULER") {
        router.push("/scheduler");
      } else if (selectedRole === "HR") {
        router.push("/hr/dashboard");
      } else if (selectedRole === "CLIENT" || selectedRole === "FAMILY") {
        router.push("/portal");
      } else if (selectedRole === "CAREGIVER") {
        router.push("/caregiver");
      } else if (selectedRole === "INTAKE_COORDINATOR") {
        router.push("/intake/dashboard");
      } else if (selectedRole === "BILLING_FINANCE_STAFF") {
        router.push("/billing");
      } else if (selectedRole === "CLINICAL_SUPERVISOR_RN") {
        router.push("/clinical");
      } else if (selectedRole === "QA_COMPLIANCE_OFFICER") {
        router.push("/compliance");
      } else if (selectedRole === "FIELD_SUPERVISOR") {
        router.push("/field-supervisor");
      } else if (selectedRole === "PARTNER") {
        router.push("/partner");
      } else if (selectedRole === "TRAINER") {
        router.push("/training-admin");
      } else {
        router.push("/dashboard");
      }
    }, 750);
  };

  const currentRoleInfo = ROLE_DATA[selectedRole];
  const CurrentRoleIcon = currentRoleInfo.icon;

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full bg-[#F4F6FC] font-sans flex items-center justify-center p-3 sm:p-4 lg:p-5 relative overflow-x-hidden select-none">
      {/* Ambient Enterprise Backdrop */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 -left-40 w-[750px] h-[750px] rounded-full bg-[#6C88FF]/15 blur-[150px]" />
        <div className="absolute top-1/2 -right-40 w-[750px] h-[750px] rounded-full bg-[#141D3C]/12 blur-[160px]" />
        <div className="absolute bottom-0 left-1/3 w-[600px] h-[600px] rounded-full bg-[#57EAB6]/12 blur-[130px]" />

        {/* Subtle grid pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `radial-gradient(#141D3C 1px, transparent 1px)`,
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      {/* Main Responsive Container Card */}
      <div className="relative z-10 w-full max-w-[1480px] lg:h-full lg:max-h-[820px] flex flex-col justify-center">

        {/* Main Header (Visible on Mobile & Tablet above split, hidden on Desktop left panel) */}
        <div className="lg:hidden w-full bg-gradient-to-r from-[#141D3C] via-[#1A254B] to-[#0E152E] rounded-2xl p-3.5 text-white mb-3 border border-[#6C88FF]/30 flex items-center justify-between shadow-sm">
          <HomePulseLogo
            variant="horizontal"
            size="md"
            showSubtitle={true}
            subtitleText="Healthcare Enterprise Platform"
            theme="dark"
            animated
          />
        </div>

        {/* MOBILE & TABLET ROLE SELECTOR CONTAINER */}
        <div className="lg:hidden w-full bg-[#141D3C] rounded-2xl p-3.5 sm:p-4 text-white mb-3 border border-[#6C88FF]/20 shadow-sm">
          <RoleSelectorGrid selectedRole={selectedRole} onSelect={handleRoleSelect} />
        </div>

        {/* 2-COLUMN SPLIT LAYOUT (Desktop: 70/30 Split | Tablet: 50/50 Side-by-Side Split | Mobile: Stacked) */}
        <div className="lg:flex-1 lg:min-h-0 flex flex-col md:flex-row gap-3 sm:gap-4 lg:gap-5 items-stretch">

          {/* ========================================================================= */}
          {/* LEFT PANEL: Enterprise Spotlight & Details (Desktop 70% | Tablet 50%) */}
          {/* ========================================================================= */}
          <div className="order-2 md:order-1 w-full md:w-1/2 lg:w-[68%] xl:w-[70%] bg-gradient-to-br from-[#141D3C] via-[#1A254B] to-[#0E152E] rounded-2xl lg:rounded-[28px] p-4 sm:p-5 lg:p-6 xl:p-7 flex flex-col justify-between text-white relative overflow-hidden shadow-[0_18px_50px_-14px_rgba(20,29,60,0.28)] border border-[#2A3B75]/75">
            {/* Background Ambient Spotlight Glow */}
            <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[#57EAB6]/45 to-transparent" />
            <div className="absolute -top-24 -right-24 w-80 h-80 bg-[#6C88FF]/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 left-1/4 w-72 h-72 bg-[#57EAB6]/12 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between gap-3">
              <div>
                {/* Desktop Header Bar */}
                <div className="hidden lg:flex items-center justify-between w-full shrink-0 mb-5 xl:mb-6">
                  <HomePulseLogo
                    variant="horizontal"
                    size="xl"
                    showSubtitle={true}
                    subtitleText="Healthcare Enterprise Platform"
                    theme="dark"
                    animated
                  />
                </div>

                {/* Desktop Role Selector Grid */}
                <div className="hidden lg:block shrink-0">
                  <RoleSelectorGrid selectedRole={selectedRole} onSelect={handleRoleSelect} />
                </div>
              </div>

              {/* Main Role Headline & Description */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedRole}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className="my-auto py-1"
                >
                  <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#57EAB6]/15 text-[#57EAB6] border border-[#57EAB6]/30 mb-2.5">
                    <CurrentRoleIcon className="w-3.5 h-3.5" />
                    <span>{currentRoleInfo.title}</span>
                  </div>

                  <h1 className="text-xl sm:text-2xl lg:text-[26px] xl:text-[30px] font-bold text-white tracking-tight leading-[1.18] mb-2">
                    {currentRoleInfo.spotlightTitle}{" "}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6C88FF] via-[#57EAB6] to-[#818CF8]">
                      {currentRoleInfo.spotlightHighlight}
                    </span>
                  </h1>
                  <p className="text-xs sm:text-[13px] text-[#C7D2FE]/85 max-w-2xl leading-relaxed line-clamp-2">
                    {currentRoleInfo.description}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Capability Features Grid */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedRole + "_feats"}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 lg:gap-3 shrink-0"
                >
                  {currentRoleInfo.features.map((feat, idx) => {
                    const FeatIcon = feat.icon;
                    return (
                      <div
                        key={idx}
                        className="bg-white/[0.045] backdrop-blur-md border border-white/10 hover:border-[#6C88FF]/45 hover:bg-white/[0.07] transition-all duration-200 p-3 rounded-xl flex items-start gap-2.5"
                      >
                        <div className="w-7 h-7 rounded-lg bg-[#1E2B58] text-[#57EAB6] flex items-center justify-center shrink-0 border border-[#6C88FF]/25">
                          <FeatIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-white mb-0.5 leading-snug truncate">
                            {feat.title}
                          </div>
                          <div className="text-[11px] text-[#A8B7DC]/80 leading-snug line-clamp-2">
                            {feat.desc}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Left Panel Footer */}
            <div className="relative z-10 pt-3 mt-3 border-t border-white/10 flex flex-wrap items-center justify-between w-full text-[11px] text-[#8E9CBE] gap-2 shrink-0">
              <span>&copy; 2026 HomePulse. All rights reserved.</span>
              <div className="flex items-center space-x-3 text-[11px] text-[#A8B7DC]/75">
                <span className="flex items-center space-x-1">
                  <LockKeyhole className="w-3.5 h-3.5 text-[#57EAB6]" />
                  <span>256-Bit SSL</span>
                </span>
                <span>•</span>
                <span>HIPAA Compliant</span>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* RIGHT PANEL: Authentication Form (Desktop 30% | Tablet 50%) */}
          {/* ========================================================================= */}
          <div className="order-1 md:order-2 w-full md:w-1/2 lg:w-[32%] xl:w-[30%] bg-white/95 backdrop-blur-xl rounded-2xl lg:rounded-[28px] p-5 sm:p-6 lg:p-7 flex flex-col justify-between border border-slate-200/90 shadow-[0_18px_48px_-14px_rgba(20,29,60,0.12)] relative overflow-hidden">
            <div className="pointer-events-none absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-[#6C88FF] via-[#57EAB6] to-[#6C88FF] opacity-80" />

            <div className="flex flex-col h-full justify-between">
              {/* Form Header */}
              <div className="shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#EEF2FF] text-[#3F5BD9] border border-[#C7D2FE]">
                    <CurrentRoleIcon className="w-3.5 h-3.5" />
                    <span className="truncate">{currentRoleInfo.title}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleResetCredentials}
                    className="text-xs font-semibold text-slate-600 hover:text-[#3F5BD9] flex items-center space-x-1 bg-slate-50 hover:bg-[#EEF2FF] px-2.5 py-1 rounded-xl transition-colors border border-slate-200 hover:border-[#6C88FF]/40 cursor-pointer shrink-0"
                    title="Reset credentials to role default"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 flex flex-col justify-center py-4 gap-4">
                {/* Header Text */}
                <div className="flex flex-col">
                  <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                    Welcome Back
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Sign-in to your workspace to continue
                  </p>
                </div>
                {/* Login Form */}
                <form onSubmit={handleLogin} className="space-y-3.5">
                  {/* Email Address */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#141D3C] block">
                      Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#141D3C] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6C88FF] focus:border-transparent transition-all"
                      />
                    </div>
                  </div>

                  {/* Password Field */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-xs font-semibold text-[#141D3C] block">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowForgotModal(true)}
                        className="text-xs font-semibold text-[#3F5BD9] hover:underline cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-[#141D3C] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6C88FF] focus:border-transparent transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-gray-900 transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Keep Me Signed In Checkbox */}
                  <div className="flex items-center justify-between pt-0.5">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 text-[#6C88FF] border-gray-300 rounded focus:ring-[#6C88FF] accent-[#6C88FF] cursor-pointer"
                      />
                      <span className="text-xs text-slate-600 font-medium">Keep me signed in</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full mt-1 bg-gradient-to-r from-[#6C88FF] to-[#5371F3] hover:from-[#5A77FF] hover:to-[#4362E6] active:scale-[0.98] text-white font-semibold py-2.5 px-4 rounded-xl transition-all duration-200 flex items-center justify-center space-x-2 shadow-md shadow-[#6C88FF]/25 hover:shadow-lg disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer text-sm"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Authenticating...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
              {/* Form Footer Link */}
              <div className="pt-3.5 border-t border-slate-100 text-center shrink-0">
                <p className="text-xs text-slate-500">
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="font-semibold text-[#3F5BD9] hover:underline cursor-pointer"
                  >
                    Request Access
                  </button>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password / Request Access Modal */}
      <AnimatePresence>
        {showForgotModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative"
            >
              <h3 className="text-lg font-bold text-[#141D3C] mb-1">Request Corporate Access / Reset</h3>
              <p className="text-xs text-gray-500 mb-4">
                Enter your work email address below and our security administrator will verify your credentials.
              </p>

              {resetSent ? (
                <div className="p-4 bg-[#57EAB6]/10 border border-[#57EAB6]/30 rounded-xl text-[#0D6B4E] text-xs space-y-2 mb-4">
                  <div className="flex items-center space-x-2 font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-[#57EAB6]" />
                    <span>Access Request Submitted!</span>
                  </div>
                  <p>Check your inbox at <strong>{email}</strong> for authorization instructions.</p>
                </div>
              ) : (
                <div className="space-y-4 mb-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-700 block mb-1">Corporate Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6C88FF]"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotModal(false);
                    setResetSent(false);
                  }}
                  className="px-4 py-2 text-xs font-medium text-gray-500 hover:text-gray-900 cursor-pointer"
                >
                  Close
                </button>
                {!resetSent && (
                  <button
                    type="button"
                    onClick={() => setResetSent(true)}
                    className="px-4 py-2 text-xs font-semibold bg-[#6C88FF] text-white rounded-xl hover:bg-[#5371F3] transition-colors shadow-sm cursor-pointer"
                  >
                    Submit Request
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
