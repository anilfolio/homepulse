"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  DollarSign,
  Download,
  FileCheck,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Settings,
  Star,
  Upload,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { CaregiverLayout } from "@/components/caregiver/CaregiverLayout";
import { INITIAL_CAREGIVER_PROFILE } from "@/lib/caregiver/caregiverPortalData";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { Avatar } from "@/components/ui/Avatar";
import {
  downloadPayStubReceipt,
  filterCaregiverAssignedVisits,
  getCaregiverAssignedClients,
  resolveActiveCaregiver,
} from "@/lib/caregiver/caregiverScope";

type ProfileTab = "overview" | "performance" | "payroll" | "compliance";

export default function CaregiverProfilePage() {
  const { currentUser, logout } = useAuth();
  const router = useRouter();
  const { state, uploadCaregiverComplianceDoc, logAuditEvent } = useAgencyStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");

  const activeCaregiver = useMemo(
    () => resolveActiveCaregiver(currentUser, state.caregivers),
    [currentUser, state.caregivers]
  );

  const assignedVisits = useMemo(
    () => filterCaregiverAssignedVisits(state.visits, activeCaregiver?.id),
    [state.visits, activeCaregiver?.id]
  );

  const assignedClients = useMemo(
    () => getCaregiverAssignedClients(state.visits, state.clients, activeCaregiver?.id),
    [state.visits, state.clients, activeCaregiver?.id]
  );

  const completedVisits = useMemo(
    () => assignedVisits.filter((v) => v.status === "Completed"),
    [assignedVisits]
  );

  const liveHoursThisPeriod = useMemo(
    () => completedVisits.reduce((sum, v) => sum + v.scheduledHours, 0),
    [completedVisits]
  );

  const liveMileageMiles = useMemo(
    () => completedVisits.reduce((sum, v) => sum + (v.mileageRecorded ?? 0), 0),
    [completedVisits]
  );

  const hourlyRate = activeCaregiver?.hourlyRate ?? 24;
  const liveGrossEstimate = Number(
    (liveHoursThisPeriod * hourlyRate + liveMileageMiles * 0.67).toFixed(2)
  );

  const evvVerifiedCount = assignedVisits.filter((v) => v.evvCompliance === "Verified").length;
  const liveEvvScore =
    assignedVisits.length > 0
      ? Math.round((evvVerifiedCount / assignedVisits.length) * 100)
      : 98;

  const prefs = state.caregiverPreferences;
  const payStubs = useMemo(
    () =>
      activeCaregiver
        ? state.caregiverPayStubs.filter((s) => s.caregiverId === activeCaregiver.id)
        : state.caregiverPayStubs,
    [state.caregiverPayStubs, activeCaregiver]
  );

  const certifications = useMemo(() => {
    const base = INITIAL_CAREGIVER_PROFILE.certifications.map((cert) => {
      if (cert.id === "cert-4" && prefs.tbClearanceUploaded) {
        return { ...cert, status: "Active" as const, expiryDate: "2027-07-22" };
      }
      if (cert.id === "cert-2" && (activeCaregiver?.certExpiresInDays ?? 0) > 60) {
        return { ...cert, status: "Active" as const };
      }
      return cert;
    });
    return base;
  }, [prefs.tbClearanceUploaded, activeCaregiver?.certExpiresInDays]);

  const handleUploadTB = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeCaregiver) return;
    uploadCaregiverComplianceDoc(activeCaregiver.id, file.name);
    toast.success(`"${file.name}" uploaded & synced to HR & QA Compliance!`);
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <CaregiverLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Caregiver Identity Banner */}
        <div className="bg-white/85 backdrop-blur-xl p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <Avatar
              src={activeCaregiver?.avatarUrl ?? INITIAL_CAREGIVER_PROFILE.avatarUrl}
              name={activeCaregiver?.name ?? "Maria Santos, CNA"}
              size="xl"
              className="w-20 h-20 rounded-2xl border-2 border-white shadow-md ring-2 ring-brand-teal/30"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-gray-900">
                  {activeCaregiver?.name ?? "Maria Santos, CNA"}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Active W2 Employee
                </span>
              </div>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                {activeCaregiver?.roleTitle ?? "Certified Nursing Assistant"} • EMP-8842 • North Regional Branch
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 mt-2">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-brand-teal" /> {prefs.email}
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-blue-500" /> {prefs.phone}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" /> {prefs.address}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-2xl border border-slate-200 shrink-0">
            <div className="text-center px-3 border-r border-gray-200">
              <span className="text-xs text-gray-400 font-medium block">EVV Score</span>
              <span className="text-base font-bold text-brand-teal">{liveEvvScore}%</span>
            </div>
            <div className="text-center px-3 border-r border-gray-200">
              <span className="text-xs text-gray-400 font-medium block">Rating</span>
              <span className="text-base font-bold text-amber-500 flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 inline" />{" "}
                {activeCaregiver?.rating ?? 4.9}
              </span>
            </div>
            <div className="text-center px-3">
              <span className="text-xs text-gray-400 font-medium block">Pay Rate</span>
              <span className="text-base font-bold text-gray-900">
                ${hourlyRate.toFixed(2)}/hr
              </span>
            </div>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "overview", label: "Overview", icon: User },
                { id: "performance", label: "Performance", icon: Star },
                { id: "payroll", label: "Payroll & Hours", icon: DollarSign },
                { id: "compliance", label: "Compliance & Docs", icon: FileCheck },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer ${
                    isActive
                      ? "bg-brand-teal text-white shadow-xs font-bold"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/caregiver/settings"
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center gap-1.5"
            >
              <Settings className="w-4 h-4" />
              Account &amp; EVV Settings
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Log Out
            </button>
          </div>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-4">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <User className="w-4 h-4 text-brand-teal" /> Assigned Clients Caseload (
                {assignedClients.length})
              </h3>
              <div className="space-y-3">
                {assignedClients.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-xl border border-gray-100 flex items-center justify-between bg-gray-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={c.name} size="md" className="rounded-xl" />
                      <div>
                        <h4 className="font-bold text-sm text-gray-900">{c.name}</h4>
                        <span className="text-xs text-gray-500 font-mono">
                          {c.mrn} • {c.serviceName}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs bg-white text-gray-700 font-medium px-2.5 py-1 rounded-full border border-slate-200">
                      {c.fallRiskLevel} Risk
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-4">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-brand-teal" /> Certifications &amp; Licensure
              </h3>
              <div className="space-y-3">
                {certifications.map((cert) => (
                  <div
                    key={cert.id}
                    className="p-3.5 rounded-xl border border-gray-100 flex items-center justify-between"
                  >
                    <div>
                      <h4 className="font-bold text-xs text-gray-900">{cert.name}</h4>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Issuer: {cert.issuer} • Exp: {cert.expiryDate}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        cert.status === "Active"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {cert.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PERFORMANCE */}
        {activeTab === "performance" && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5">
            <h3 className="text-base font-bold text-gray-900">
              Live Caregiver Performance Analytics
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                <span className="text-xs font-semibold text-emerald-800 block">
                  Live EVV Compliance
                </span>
                <span className="text-2xl font-bold text-emerald-950 mt-1 block">
                  {liveEvvScore}%
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-center">
                <span className="text-xs font-semibold text-blue-800 block">
                  Completed Shifts (Store)
                </span>
                <span className="text-2xl font-bold text-blue-950 mt-1 block">
                  {completedVisits.length}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center">
                <span className="text-xs font-semibold text-amber-800 block">
                  Client Rating
                </span>
                <span className="text-2xl font-bold text-amber-950 mt-1 block">
                  {activeCaregiver?.rating ?? 4.9} / 5.0
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-center">
                <span className="text-xs font-semibold text-purple-800 block">
                  Weekly Scheduled Hours
                </span>
                <span className="text-2xl font-bold text-purple-950 mt-1 block">
                  {activeCaregiver?.weeklyHoursScheduled ?? 28} /{" "}
                  {activeCaregiver?.maxWeeklyHours ?? 40}h
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PAYROLL */}
        {activeTab === "payroll" && (
          <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Live Earnings &amp; Pay Stubs
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Synchronized with completed EVV visits (${hourlyRate.toFixed(2)}/hr + $0.67/mi).
                </p>
              </div>
              <span className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-full font-bold">
                Current Cycle Est: {liveHoursThisPeriod}h • {liveMileageMiles.toFixed(1)} mi • $
                {liveGrossEstimate.toFixed(2)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase font-semibold border-b border-gray-100">
                  <tr>
                    <th className="p-3">Pay Period</th>
                    <th className="p-3">Pay Date</th>
                    <th className="p-3">Reg Hours</th>
                    <th className="p-3">OT Hours</th>
                    <th className="p-3">Gross Pay</th>
                    <th className="p-3">Mileage</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Statement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {payStubs.map((stub) => (
                    <tr key={stub.id} className="hover:bg-gray-50/60 font-medium">
                      <td className="p-3 font-bold text-gray-900">{stub.payPeriod}</td>
                      <td className="p-3 text-gray-600">{stub.payDate}</td>
                      <td className="p-3 text-gray-800">{stub.regularHours} hrs</td>
                      <td className="p-3 text-amber-700 font-bold">{stub.otHours} hrs</td>
                      <td className="p-3 font-bold text-brand-teal">${stub.grossPay.toFixed(2)}</td>
                      <td className="p-3 text-gray-700">${stub.mileageAmount.toFixed(2)}</td>
                      <td className="p-3">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          {stub.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            downloadPayStubReceipt({
                              stub,
                              caregiverName: activeCaregiver?.name ?? "Maria Santos, CNA",
                              hourlyRate,
                            });
                            logAuditEvent({
                              action: "PAYROLL_EXPORT",
                              resourceType: "Payroll",
                              resourceId: stub.id,
                              summary: `Caregiver downloaded pay stub ${stub.id}.`,
                            });
                            toast.success(`Downloaded pay stub ${stub.id}`);
                          }}
                          className="min-h-[36px] text-xs text-brand-teal font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: COMPLIANCE */}
        {activeTab === "compliance" && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5">
            <h3 className="text-base font-bold text-gray-900">
              Background Checks &amp; Document Clearance
            </h3>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={handleUploadTB}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-bold text-xs text-gray-900">
                    State &amp; Federal FBI Background Check
                  </span>
                  <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                    CLEARED
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  Screened on Mar 15, 2024. Next renewal Mar 2027.
                </p>
              </div>

              {prefs.tbClearanceUploaded ? (
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold text-xs text-emerald-950">
                      Annual TB Screening Clearance
                    </span>
                    <span className="text-xs bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> SUBMITTED
                    </span>
                  </div>
                  <p className="text-xs text-emerald-800">
                    Clearance uploaded ({prefs.tbClearanceUploadedAt ?? "Today"}) and synced to HR Compliance.
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold text-xs text-amber-950">
                      Annual TB Screening Clearance
                    </span>
                    <span className="text-xs bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                      ACTION REQUIRED
                    </span>
                  </div>
                  <p className="text-xs text-amber-800">
                    Upload updated TB result document to keep HR clearance active.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload Clearance PDF / Image
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </CaregiverLayout>
  );
}
