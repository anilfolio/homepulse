"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Globe,
  Key,
  Laptop,
  Lock,
  Plus,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Smartphone,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { Avatar } from "@/components/ui/Avatar";
import { PortalFamilyMemberAccess, PortalUserPreferences } from "@/types/agency";
import { resolvePortalClient } from "@/lib/portal/patientScope";

type SettingsTab = "profile" | "family" | "notifications" | "security" | "preferences";

export default function PortalSettingsPage() {
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const {
    state,
    updateClient,
    updatePortalPreferences,
    invitePortalFamilyMember,
    updatePortalFamilyAccess,
    removePortalFamilyMember,
    submitCoppaPrivacyRequest,
    logAuditEvent,
  } = useAgencyStore();

  const isClient = currentUser?.role === "CLIENT";

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active || typeof window === "undefined") return;
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (
        tabParam === "profile" ||
        tabParam === "family" ||
        tabParam === "notifications" ||
        tabParam === "security" ||
        tabParam === "preferences"
      ) {
        setActiveTab(tabParam);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Profile Form Draft Overrides synced cleanly with active patient
  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftEmail, setDraftEmail] = useState<string | null>(null);
  const [draftPhone, setDraftPhone] = useState<string | null>(null);
  const [draftAddress, setDraftAddress] = useState<string | null>(null);
  const [emergencyContact, setEmergencyContact] = useState(
    "Linda Alvarez (Daughter) - (217) 555-0189"
  );
  const [primaryDoctor, setPrimaryDoctor] = useState("Dr. Aris Thorne, MD - (217) 555-0114");

  const name = draftName ?? activeClient?.name ?? currentUser?.name ?? "Robert Alvarez";
  const email = draftEmail ?? currentUser?.email ?? "patient@homepulse.com";
  const phone = draftPhone ?? activeClient?.phone ?? "(217) 555-0142";
  const address =
    draftAddress ??
    (activeClient
      ? `${activeClient.address}, ${activeClient.cityStateZip}`
      : "789 Oak Ridge Lane, Springfield, IL 62702");

  // Family Access State from Store
  const familyMembers = useMemo(
    () =>
      activeClient
        ? state.portalFamilyMembers.filter((m) => m.clientId === activeClient.id)
        : state.portalFamilyMembers,
    [state.portalFamilyMembers, activeClient]
  );

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRelationship, setInviteRelationship] = useState("Daughter");
  const [inviteAccess, setInviteAccess] =
    useState<PortalFamilyMemberAccess["accessLevel"]>("Read Only");

  // Security & 2FA State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mfaEnabled, setMfaEnabled] = useState(true);
  const [expungementReason, setExpungementReason] = useState("");
  const [sessions, setSessions] = useState([
    {
      id: "s-1",
      device: "Chrome / Desktop Browser (This Device)",
      location: "Springfield, IL",
      lastActive: "Active Now",
      isCurrent: true,
    },
    {
      id: "s-2",
      device: "HomePulse Patient Portal App (iPad)",
      location: "Springfield West",
      lastActive: "4 hours ago",
      isCurrent: false,
    },
  ]);

  const prefs = state.portalPreferences;

  const flashSaved = () => {
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2800);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeClient) {
      const [streetPart, ...rest] = address.split(",");
      updateClient(activeClient.id, {
        name: name.trim() || activeClient.name,
        phone: phone.trim() || activeClient.phone,
        address: streetPart?.trim() || activeClient.address,
        cityStateZip: rest.join(",").trim() || activeClient.cityStateZip,
      });
      logAuditEvent({
        action: "UPDATE",
        resourceType: "Client",
        resourceId: activeClient.id,
        summary: `Updated patient portal contact details for ${activeClient.id}.`,
      });
    }
    flashSaved();
    toast.success("Profile updated and synced with your Care Team.");
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    logAuditEvent({
      action: "UPDATE",
      resourceType: "Session",
      resourceId: currentUser?.id ?? "portal-user",
      summary: "Password rotated via Portal Security settings.",
    });
    flashSaved();
    toast.success("Password updated securely.");
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim() || !activeClient) return;
    invitePortalFamilyMember({
      clientId: activeClient.id,
      name: inviteName,
      relationship: inviteRelationship,
      email: inviteEmail,
      accessLevel: inviteAccess,
    });
    setInviteName("");
    setInviteEmail("");
    setShowInviteModal(false);
    flashSaved();
    toast.success("Family proxy invitation sent & audit logged.");
  };

  const tabs: { id: SettingsTab; label: string; icon: typeof User; desc: string }[] = [
    {
      id: "profile",
      label: "Personal Profile",
      icon: User,
      desc: "Contact info & emergency card",
    },
    {
      id: "family",
      label: "Family Access",
      icon: Users,
      desc: "Care plan permissions & proxies",
    },
    {
      id: "notifications",
      label: "Notifications & Alerts",
      icon: Bell,
      desc: "SMS, push & email alerts",
    },
    {
      id: "security",
      label: "Security & Privacy",
      icon: Lock,
      desc: "Password, 2FA, HIPAA & COPPA",
    },
    {
      id: "preferences",
      label: "Accessibility & Display",
      icon: Globe,
      desc: "Text size, high contrast & language",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white/85 backdrop-blur-xl p-5 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-brand-teal text-xs font-bold uppercase tracking-wider">
            <Sliders className="w-4 h-4" />
            {isClient ? "Patient Portal Settings" : "Family & Proxy Settings"}
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-0.5">
            Account, Accessibility &amp; Privacy
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage your contact information, family proxy permissions, accessibility display scaling, and HIPAA/COPPA privacy rights.
          </p>
        </div>

        {savedBanner && (
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-4 py-2 rounded-xl text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Changes saved &amp; synced!</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Left Tab Navigation */}
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-1 self-start">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`w-full min-h-[44px] text-left p-3 rounded-xl transition-all flex items-start gap-3 cursor-pointer ${
                  isActive
                    ? "bg-brand-teal text-white shadow-xs font-bold"
                    : "text-slate-700 hover:bg-slate-50 font-medium"
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    isActive ? "text-white" : "text-brand-teal"
                  }`}
                />
                <div>
                  <div className="text-xs font-bold leading-tight">{t.label}</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      isActive ? "text-white/80" : "text-slate-400 font-normal"
                    }`}
                  >
                    {t.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Panel */}
        <div className="lg:col-span-3">
          {/* TAB 1: PROFILE */}
          {activeTab === "profile" && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Patient Profile Information
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Synchronized directly with your HomePulse Care Team chart.
                  </p>
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save Profile
                </button>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <Avatar
                  src={currentUser?.avatarUrl}
                  name={name}
                  size="xl"
                  className="w-16 h-16 rounded-2xl border-2 border-white shadow-sm"
                />
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{name}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Medical Record: {activeClient?.mrn ?? "MRN-33920"} • Plan:{" "}
                    {activeClient?.serviceName ?? "Home Health Aide"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setDraftEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Primary Contact Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setDraftPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Primary Physician</label>
                  <input
                    type="text"
                    value={primaryDoctor}
                    onChange={(e) => setPrimaryDoctor(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="font-bold text-slate-800">Home Residence Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setDraftAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="font-bold text-slate-800">
                    Emergency Contact Person &amp; Phone
                  </label>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: FAMILY ACCESS */}
          {activeTab === "family" && (
            <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Family &amp; Caregiver Access Permissions
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Control which authorized loved ones can view schedules, notes, or billing statements.
                  </p>
                </div>
                {isClient && (
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(true)}
                    className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Invite Family Member
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {familyMembers.map((member) => (
                  <div
                    key={member.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <Avatar name={member.name} size="md" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">{member.name}</span>
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-200 text-slate-700 rounded-full">
                            {member.relationship}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {member.email} • Last active: {member.lastActive}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        disabled={!isClient}
                        value={member.accessLevel}
                        onChange={(e) => {
                          updatePortalFamilyAccess(
                            member.id,
                            e.target.value as PortalFamilyMemberAccess["accessLevel"]
                          );
                          toast.success(`Updated access for ${member.name}`);
                        }}
                        className="min-h-[44px] px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 disabled:opacity-60 cursor-pointer"
                      >
                        <option value="Full Access">Full Access</option>
                        <option value="Read Only">Read Only</option>
                        <option value="Billing Only">Billing Only</option>
                      </select>

                      {isClient && (
                        <button
                          type="button"
                          onClick={() => {
                            removePortalFamilyMember(member.id);
                            toast.info(`Removed access for ${member.name}`);
                          }}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                          title="Revoke Access"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: NOTIFICATIONS */}
          {activeTab === "notifications" && (
            <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5">
              <div className="pb-4 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">
                  Notification &amp; Alert Preferences
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Changes apply immediately to your portal alerts and SMS/email preferences.
                </p>
              </div>

              <div className="space-y-3">
                {(
                  [
                    {
                      key: "pushVisitReminders" as const,
                      title: "Caregiver Visit Reminders",
                      desc: "Alert 30 minutes before a caregiver arrives.",
                    },
                    {
                      key: "pushCarePlan" as const,
                      title: "Care Plan & Daily Visit Notes",
                      desc: "Notify when your RN or caregiver updates care logs.",
                    },
                    {
                      key: "pushSupervisorNotes" as const,
                      title: "Clinical Supervisor Alerts",
                      desc: "Priority notifications for vitals or medication updates.",
                    },
                    {
                      key: "smsShiftAlerts" as const,
                      title: "SMS Shift Confirmations & Reassignments",
                      desc: "Automated text alerts if a caregiver time or assignment changes.",
                    },
                    {
                      key: "smsEmergency" as const,
                      title: "Emergency & On-Call Nurse SMS",
                      desc: "Urgent text notifications regarding immediate care adjustments.",
                    },
                    {
                      key: "emailStatements" as const,
                      title: "Monthly Invoices & Receipts (Email)",
                      desc: "Receive PDF billing statements via email.",
                    },
                    {
                      key: "emailCareSummary" as const,
                      title: "Weekly Care Summary Digest",
                      desc: "Weekly summary of completed visits and tasks.",
                    },
                  ]
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs cursor-pointer"
                  >
                    <div>
                      <span className="font-bold text-slate-900 block">{item.title}</span>
                      <span className="text-slate-500 text-[11px]">{item.desc}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs[item.key]}
                      onChange={(e) => {
                        updatePortalPreferences({ [item.key]: e.target.checked });
                        flashSaved();
                      }}
                      className="w-5 h-5 accent-brand-teal rounded cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: SECURITY, HIPAA & COPPA */}
          {activeTab === "security" && (
            <div className="space-y-5">
              <form
                onSubmit={handlePasswordSubmit}
                className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Change Password</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Minimum 8 characters with numbers and symbols.
                    </p>
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Key className="w-4 h-4" /> Update Password
                  </button>
                </div>

                <div className="space-y-3 max-w-md text-xs">
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">
                      Current Password
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">New Password</label>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1.5 font-medium cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    {showPassword ? "Hide Passwords" : "Show Passwords"}
                  </button>
                </div>
              </form>

              {/* 2FA & Active Sessions */}
              <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5">
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-xs text-emerald-950 block">
                        Two-Factor Authentication (2FA) via SMS is{" "}
                        {mfaEnabled ? "Active" : "Paused"}
                      </span>
                      <span className="text-[11px] text-emerald-800">
                        Verification codes sent to your verified phone on new device logins.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !mfaEnabled;
                      setMfaEnabled(next);
                      toast.success(
                        next ? "Two-Factor Authentication enabled." : "2FA paused."
                      );
                    }}
                    className="min-h-[44px] px-3.5 py-1.5 bg-white border border-emerald-300 text-emerald-900 text-xs font-bold rounded-xl hover:bg-emerald-100/60 cursor-pointer"
                  >
                    {mfaEnabled ? "Disable 2FA" : "Enable 2FA"}
                  </button>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Active Device Sessions ({sessions.length})
                  </h4>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {sessions.map((s) => (
                      <div
                        key={s.id}
                        className="p-3.5 bg-white flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-3">
                          {s.device.includes("App") ? (
                            <Smartphone className="w-4 h-4 text-brand-teal shrink-0" />
                          ) : (
                            <Laptop className="w-4 h-4 text-blue-600 shrink-0" />
                          )}
                          <div>
                            <span className="font-bold text-slate-900 block">{s.device}</span>
                            <span className="text-[11px] text-slate-500">
                              {s.location} • {s.lastActive}
                            </span>
                          </div>
                        </div>
                        {s.isCurrent ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-brand-teal/10 text-brand-teal">
                            Current Device
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSessions((prev) => prev.filter((item) => item.id !== s.id));
                              toast.success("Remote session revoked.");
                            }}
                            className="text-xs text-rose-600 font-bold hover:underline cursor-pointer"
                          >
                            Revoke Session
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* HIPAA & COPPA Privacy Rights */}
              <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-4">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      HIPAA &amp; COPPA Data Privacy Rights
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Inspect and export your health record archive, or submit a guardian COPPA / HIPAA expungement review request.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeClient) return;
                      submitCoppaPrivacyRequest({
                        clientId: activeClient.id,
                        requestType: "export",
                      });
                      toast.success("Encrypted record export request logged for Compliance.");
                    }}
                    className="min-h-[44px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Request Full Health Data Export
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Request Record Amendment or Pediatric COPPA Expungement
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={expungementReason}
                      onChange={(e) => setExpungementReason(e.target.value)}
                      placeholder="Optional details for QA/Compliance Officer..."
                      className="flex-1 min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!activeClient) return;
                        submitCoppaPrivacyRequest({
                          clientId: activeClient.id,
                          requestType: "expungement",
                          reason: expungementReason,
                        });
                        setExpungementReason("");
                        toast.success("Privacy/Expungement request queued for Compliance Officer.");
                      }}
                      className="min-h-[44px] px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Submit Privacy Deletion Request
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ACCESSIBILITY & DISPLAY */}
          {activeTab === "preferences" && (
            <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5">
              <div className="pb-4 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">
                  Accessibility &amp; Display Preferences
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Text scaling and high-contrast mode update your Patient Portal immediately.
                </p>
              </div>

              <div className="space-y-4 max-w-lg text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Preferred Language</label>
                  <select
                    value={prefs.language}
                    onChange={(e) => {
                      updatePortalPreferences({ language: e.target.value });
                      flashSaved();
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium cursor-pointer"
                  >
                    <option value="English (US)">English (United States)</option>
                    <option value="Spanish (ES)">Español (Spanish)</option>
                    <option value="French (FR)">Français (French)</option>
                    <option value="Tagalog">Tagalog (Filipino)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Display Time Zone</label>
                  <select
                    value={prefs.timezone}
                    onChange={(e) => {
                      updatePortalPreferences({ timezone: e.target.value });
                      flashSaved();
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium cursor-pointer"
                  >
                    <option value="Central Time (CT)">Central Time (CT)</option>
                    <option value="Eastern Time (ET)">Eastern Time (ET)</option>
                    <option value="Pacific Time (PT)">Pacific Time (PT)</option>
                    <option value="Mountain Time (MT)">Mountain Time (MT)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Interface Font Scaling</label>
                  <select
                    value={prefs.fontSize}
                    onChange={(e) => {
                      updatePortalPreferences({
                        fontSize: e.target.value as PortalUserPreferences["fontSize"],
                      });
                      flashSaved();
                      toast.success(`Text size set to ${e.target.value}`);
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium cursor-pointer"
                  >
                    <option value="Medium (Standard)">Medium (Standard)</option>
                    <option value="Large (High Readability)">Large (High Readability)</option>
                    <option value="Extra Large">Extra Large (Maximum Readability)</option>
                  </select>
                </div>

                <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
                  <div>
                    <span className="font-bold text-slate-900 block">High Contrast Mode</span>
                    <span className="text-slate-500 text-[11px]">
                      Increase visual contrast across cards and text.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.highContrast}
                    onChange={(e) => {
                      updatePortalPreferences({ highContrast: e.target.checked });
                      flashSaved();
                    }}
                    className="w-5 h-5 accent-brand-teal rounded cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Invite Family Modal */}
      {showInviteModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          onClick={() => setShowInviteModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-brand-teal" /> Invite Family Member
              </h4>
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                aria-label="Close invite modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-800">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Linda Alvarez"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-800">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="linda@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-800">Relationship</label>
                <select
                  value={inviteRelationship}
                  onChange={(e) => setInviteRelationship(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium"
                >
                  <option value="Daughter">Daughter</option>
                  <option value="Son">Son</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Sibling">Sibling</option>
                  <option value="Legal Guardian">Legal Guardian</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-800">Portal Access Level</label>
                <select
                  value={inviteAccess}
                  onChange={(e) =>
                    setInviteAccess(
                      e.target.value as PortalFamilyMemberAccess["accessLevel"]
                    )
                  }
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-medium"
                >
                  <option value="Full Access">Full Access (Schedules, Notes &amp; Billing)</option>
                  <option value="Read Only">Read Only (View Care Notes &amp; Schedule)</option>
                  <option value="Billing Only">Billing Only (View &amp; Pay Invoices)</option>
                </select>
              </div>
              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="min-h-[44px] px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-brand-teal hover:bg-teal-600 rounded-xl cursor-pointer"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
