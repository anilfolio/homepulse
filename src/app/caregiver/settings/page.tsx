"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Globe,
  Key,
  Laptop,
  Lock,
  MapPin,
  Save,
  ShieldCheck,
  Sliders,
  Smartphone,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { CaregiverLayout } from "@/components/caregiver/CaregiverLayout";
import { INITIAL_CAREGIVER_PROFILE } from "@/lib/caregiver/caregiverPortalData";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/hooks/useAuth";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { CaregiverPreferences } from "@/types/agency";
import { resolveActiveCaregiver } from "@/lib/caregiver/caregiverScope";

type CaregiverSettingsTab =
  | "profile"
  | "evv"
  | "notifications"
  | "security"
  | "preferences"
  | "payroll";

export default function CaregiverSettingsPage() {
  const { currentUser } = useAuth();
  const router = useRouter();
  const { state, updateCaregiverSettings, logAuditEvent } = useAgencyStore();

  const activeCaregiver = useMemo(
    () => resolveActiveCaregiver(currentUser, state.caregivers),
    [currentUser, state.caregivers]
  );

  const prefs = state.caregiverPreferences;

  const [activeTab, setActiveTab] = useState<CaregiverSettingsTab>("profile");
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Controlled draft overrides (React 19 clean pattern)
  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState<string | null>(null);
  const [draftPhone, setDraftPhone] = useState<string | null>(null);
  const [draftEmail, setDraftEmail] = useState<string | null>(null);
  const [draftAddress, setDraftAddress] = useState<string | null>(null);
  const [draftEmergency, setDraftEmergency] = useState<string | null>(null);
  const [draftRadius, setDraftRadius] = useState<string | null>(null);

  const name = draftName ?? activeCaregiver?.name ?? "Maria Santos, CNA";
  const title = draftTitle ?? activeCaregiver?.roleTitle ?? "Certified Nursing Assistant";
  const phone = draftPhone ?? prefs.phone;
  const email = draftEmail ?? prefs.email;
  const address = draftAddress ?? prefs.address;
  const emergencyContact = draftEmergency ?? prefs.emergencyContact;
  const maxTravelRadius = draftRadius ?? prefs.maxTravelRadius;

  // Security password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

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
      device: "HomePulse Caregiver Mobile App (iPhone 14 Pro)",
      location: "Springfield North",
      lastActive: "2 hours ago",
      isCurrent: false,
    },
  ]);

  const flashSaved = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2800);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateCaregiverSettings({
      caregiverId: activeCaregiver?.id,
      name: name.trim(),
      roleTitle: title.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      emergencyContact: emergencyContact.trim(),
      maxTravelRadius,
    });
    flashSaved();
    toast.success("Caregiver profile synced with Agency Roster!");
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    logAuditEvent({
      action: "UPDATE",
      resourceType: "Session",
      resourceId: activeCaregiver?.id ?? "cg-101",
      summary: "Caregiver updated account password.",
    });
    flashSaved();
    toast.success("Password updated securely.");
  };

  const tabs: {
    id: CaregiverSettingsTab;
    label: string;
    icon: typeof User;
    desc: string;
  }[] = [
    { id: "profile", label: "Personal Profile", icon: User, desc: "Contact info & emergency" },
    { id: "evv", label: "EVV & Geofencing", icon: MapPin, desc: "GPS radius & offline sync" },
    { id: "notifications", label: "Notifications & Alerts", icon: Bell, desc: "SMS, push & email" },
    { id: "security", label: "Security & Password", icon: Lock, desc: "Password, 2FA & sessions" },
    {
      id: "preferences",
      label: "Accessibility & Display",
      icon: Globe,
      desc: "Text size, contrast & language",
    },
    { id: "payroll", label: "Direct Deposit & Tax", icon: CreditCard, desc: "Bank & W-4 status" },
  ];

  return (
    <CaregiverLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white/85 backdrop-blur-xl p-5 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-brand-teal text-xs font-bold uppercase tracking-wider">
              <Sliders className="w-4 h-4" /> Caregiver Portal Settings
            </div>
            <h1 className="text-xl font-bold text-gray-900 mt-0.5">Account &amp; Preferences</h1>
            <p className="text-xs text-gray-500 mt-1">
              All EVV tolerances, profile contact info, and outdoor accessibility display settings sync live.
            </p>
          </div>

          {savedSuccess && (
            <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-4 py-2 rounded-xl text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Settings synced!</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Left Vertical Nav */}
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
                      : "text-gray-700 hover:bg-gray-50 font-medium"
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
                        isActive ? "text-white/80" : "text-gray-400 font-normal"
                      }`}
                    >
                      {t.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-3">
            {/* TAB 1: PROFILE */}
            {activeTab === "profile" && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
                  <div>
                    <h3 className="text-base font-bold text-gray-900">
                      Caregiver Profile Information
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Synced directly with HomePulse HR &amp; Dispatch roster.
                    </p>
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" /> Save Profile
                  </button>
                </div>

                <div className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 border border-slate-200">
                  <Avatar
                    src={INITIAL_CAREGIVER_PROFILE.avatarUrl}
                    name={name}
                    size="xl"
                    className="w-16 h-16 rounded-2xl border-2 border-white shadow-sm"
                  />
                  <div>
                    <h4 className="font-bold text-sm text-gray-900">{name}</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Employee ID: EMP-8842 • {activeCaregiver?.credentials.join(" • ") ?? "CNA"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-800">Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setDraftName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-800">Title / Role</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-800">Mobile Phone</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setDraftPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-800">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setDraftEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="font-bold text-gray-800">Home Base Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setDraftAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-800">Max Travel Radius</label>
                    <select
                      value={maxTravelRadius}
                      onChange={(e) => setDraftRadius(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl font-medium"
                    >
                      <option value="10">10 miles</option>
                      <option value="15">15 miles</option>
                      <option value="20">20 miles (Recommended)</option>
                      <option value="30">30 miles</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-800">Emergency Contact</label>
                    <input
                      type="text"
                      value={emergencyContact}
                      onChange={(e) => setDraftEmergency(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl"
                    />
                  </div>
                </div>
              </form>
            )}

            {/* TAB 2: EVV & GEOFENCING */}
            {activeTab === "evv" && (
              <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5">
                <div className="pb-4 border-b border-gray-100">
                  <h3 className="text-base font-bold text-gray-900">
                    EVV Location &amp; Offline Queue Settings
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Synced immediately with Today Clock-In &amp; Active Visit EVV cards.
                  </p>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="p-4 rounded-xl border border-slate-200 bg-gray-50/70 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-gray-900 block">
                        GPS Location Accuracy Mode
                      </span>
                      <span className="text-[11px] text-gray-500">
                        Uses combined Wi-Fi, Cell Tower &amp; GPS sensors for Cures Act compliance.
                      </span>
                    </div>
                    <select
                      value={prefs.gpsAccuracy}
                      onChange={(e) => {
                        updateCaregiverSettings({
                          gpsAccuracy: e.target.value as CaregiverPreferences["gpsAccuracy"],
                        });
                        flashSaved();
                      }}
                      className="min-h-[44px] px-3 py-1.5 bg-white border border-gray-200 rounded-xl font-bold"
                    >
                      <option value="high">High Precision</option>
                      <option value="standard">Standard Cellular</option>
                    </select>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-gray-50/70 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-gray-900 block">
                        Geofence Proximity Radius Limit
                      </span>
                      <span className="text-[11px] text-gray-500">
                        Maximum distance allowed before flagging an EVV location exception.
                      </span>
                    </div>
                    <select
                      value={prefs.geofenceRadius}
                      onChange={(e) => {
                        updateCaregiverSettings({ geofenceRadius: Number(e.target.value) });
                        flashSaved();
                      }}
                      className="min-h-[44px] px-3 py-1.5 bg-white border border-gray-200 rounded-xl font-bold"
                    >
                      <option value={100}>100 Meters (Strict Urban)</option>
                      <option value={150}>150 Meters (Desktop Wi-Fi Standard)</option>
                      <option value={300}>300 Meters (Rural Zone)</option>
                    </select>
                  </div>

                  <label className="p-4 rounded-xl border border-slate-200 bg-gray-50/70 flex items-center justify-between cursor-pointer">
                    <div>
                      <span className="font-bold text-gray-900 block">
                        Automatic Offline Queue Sync
                      </span>
                      <span className="text-[11px] text-gray-500">
                        Auto-sync HMAC-signed offline punches when network reconnects.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.autoOfflineSync}
                      onChange={(e) => {
                        updateCaregiverSettings({ autoOfflineSync: e.target.checked });
                        flashSaved();
                      }}
                      className="w-5 h-5 accent-brand-teal rounded cursor-pointer"
                    />
                  </label>

                  <div className="p-4 rounded-xl border border-slate-200 bg-gray-50/70 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-gray-900 block">IVR Caregiver PIN</span>
                      <span className="text-[11px] text-gray-500">
                        4-digit PIN displayed in Telephony IVR fallback modal.
                      </span>
                    </div>
                    <input
                      type="password"
                      maxLength={4}
                      value={prefs.quickPin}
                      onChange={(e) => {
                        updateCaregiverSettings({ quickPin: e.target.value });
                        flashSaved();
                      }}
                      className="w-24 text-center px-3 py-2 bg-white border border-gray-200 rounded-xl font-mono font-bold tracking-widest"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: NOTIFICATIONS */}
            {activeTab === "notifications" && (
              <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-4">
                <div className="pb-4 border-b border-gray-100">
                  <h3 className="text-base font-bold text-gray-900">Notification Preferences</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Saved automatically to your Caregiver account.
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  {(
                    [
                      {
                        key: "pushUrgent" as const,
                        title: "Urgent Supervisor Care Plan & Vital Sign Alerts",
                        desc: "Immediate push notifications for clinical escalations.",
                      },
                      {
                        key: "pushNotes" as const,
                        title: "Care Team Secure Chat Messages",
                        desc: "Notify on new HIPAA-encrypted messages.",
                      },
                      {
                        key: "smsShiftReminders" as const,
                        title: "SMS Shift Reminders (1 Hour Prior)",
                        desc: "Automated SMS before scheduled shift start.",
                      },
                      {
                        key: "smsOpenShifts" as const,
                        title: "Open Shift & Backfill Bonus Broadcasts",
                        desc: "Instant alerts when urgent/bonus shifts open.",
                      },
                      {
                        key: "emailPaystubs" as const,
                        title: "Bi-Weekly Pay Stub Summaries",
                        desc: "Email notifications on payroll release dates.",
                      },
                      {
                        key: "emailLmsExpiry" as const,
                        title: "LMS Course & License Expiry Warnings",
                        desc: "30-day advance alerts before CPR/TB expires.",
                      },
                    ]
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between p-3.5 bg-gray-50/70 rounded-xl border border-slate-200 cursor-pointer"
                    >
                      <div>
                        <span className="font-bold text-gray-900 block">{item.title}</span>
                        <span className="text-gray-500 text-[11px]">{item.desc}</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={prefs[item.key]}
                        onChange={(e) => {
                          updateCaregiverSettings({ [item.key]: e.target.checked });
                          flashSaved();
                        }}
                        className="w-5 h-5 accent-brand-teal rounded cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: SECURITY */}
            {activeTab === "security" && (
              <div className="space-y-5">
                <form
                  onSubmit={handlePasswordSubmit}
                  className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
                    <div>
                      <h3 className="text-base font-bold text-gray-900">Change Password</h3>
                      <p className="text-xs text-gray-500 mt-0.5">Minimum 8 characters required.</p>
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
                      <label className="font-bold text-gray-800 block mb-1">
                        Current Password
                      </label>
                      <input
                        type={showPassword ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-gray-800 block mb-1">New Password</label>
                      <input
                        type={showPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-gray-800 block mb-1">
                        Confirm Password
                      </label>
                      <input
                        type={showPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1.5 font-medium cursor-pointer"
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

                <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-4">
                  <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-xs text-emerald-950 block">
                          2-Factor Authentication via SMS is{" "}
                          {prefs.twoFactorEnabled ? "Active" : "Paused"}
                        </span>
                        <span className="text-[11px] text-emerald-800">
                          Verification codes sent to {phone} on new devices.
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !prefs.twoFactorEnabled;
                        updateCaregiverSettings({ twoFactorEnabled: next });
                        toast.success(next ? "2FA enabled." : "2FA paused.");
                      }}
                      className="min-h-[44px] px-3.5 py-1.5 bg-white border border-emerald-300 text-emerald-900 text-xs font-bold rounded-xl cursor-pointer"
                    >
                      {prefs.twoFactorEnabled ? "Disable 2FA" : "Enable 2FA"}
                    </button>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Active Device Sessions ({sessions.length})
                    </h4>
                    <div className="divide-y divide-gray-100 border border-slate-200 rounded-xl overflow-hidden">
                      {sessions.map((s) => (
                        <div
                          key={s.id}
                          className="p-3.5 bg-white flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-3">
                            {s.device.includes("Mobile") ? (
                              <Smartphone className="w-4 h-4 text-brand-teal shrink-0" />
                            ) : (
                              <Laptop className="w-4 h-4 text-blue-600 shrink-0" />
                            )}
                            <div>
                              <span className="font-bold text-gray-900 block">{s.device}</span>
                              <span className="text-[11px] text-gray-500">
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
                                toast.success("Mobile session revoked.");
                              }}
                              className="text-xs text-rose-600 font-bold hover:underline cursor-pointer"
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: ACCESSIBILITY & DISPLAY */}
            {activeTab === "preferences" && (
              <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5">
                <div className="pb-4 border-b border-gray-100">
                  <h3 className="text-base font-bold text-gray-900">
                    Accessibility &amp; Outdoor Display Preferences
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Font scaling and high-contrast sunlight mode apply across the Caregiver Portal immediately.
                  </p>
                </div>

                <div className="space-y-4 max-w-lg text-xs">
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-800">Preferred Language</label>
                    <select
                      value={prefs.language}
                      onChange={(e) => {
                        updateCaregiverSettings({ language: e.target.value });
                        flashSaved();
                      }}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl font-medium"
                    >
                      <option value="English">English (United States)</option>
                      <option value="Spanish">Español (Spanish)</option>
                      <option value="French">Français (French)</option>
                      <option value="Tagalog">Tagalog (Filipino)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-800">Field Font Scaling</label>
                    <select
                      value={prefs.fontSize}
                      onChange={(e) => {
                        updateCaregiverSettings({
                          fontSize: e.target.value as CaregiverPreferences["fontSize"],
                        });
                        flashSaved();
                        toast.success(`Field font scaling set to ${e.target.value}`);
                      }}
                      className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl font-medium"
                    >
                      <option value="Medium (Standard)">Medium (Standard)</option>
                      <option value="Large (High Readability)">
                        Large (Outdoor Sunlight Readability)
                      </option>
                      <option value="Extra Large">Extra Large (Maximum Readability)</option>
                    </select>
                  </div>

                  <label className="flex items-center justify-between p-3.5 bg-gray-50/70 rounded-xl border border-slate-200 cursor-pointer">
                    <div>
                      <span className="font-bold text-gray-900 block">
                        High Contrast Sunlight Mode
                      </span>
                      <span className="text-gray-500 text-[11px]">
                        Enhance contrast for outdoor glare conditions.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.highContrast}
                      onChange={(e) => {
                        updateCaregiverSettings({ highContrast: e.target.checked });
                        flashSaved();
                      }}
                      className="w-5 h-5 accent-brand-teal rounded cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* TAB 6: DIRECT DEPOSIT & TAX */}
            {activeTab === "payroll" && (
              <div className="bg-white p-5 lg:p-6 rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
                  <div>
                    <h3 className="text-base font-bold text-gray-900">
                      Direct Deposit &amp; W-4 Tax Status
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Managed by HomePulse Regional HR &amp; Payroll.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => router.push("/caregiver/profile")}
                    className="min-h-[44px] px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    View Live Earnings &amp; Stubs
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl border border-slate-200 bg-gray-50/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900">Direct Deposit Account</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                        VERIFIED
                      </span>
                    </div>
                    <p>
                      <strong>Bank:</strong> Wells Fargo Bank, N.A.
                    </p>
                    <p>
                      <strong>Account:</strong> ••••••••4819 (Checking)
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-gray-50/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900">W-4 Tax Withholding</span>
                      <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full">
                        W-2 ACTIVE
                      </span>
                    </div>
                    <p>
                      <strong>Status:</strong> Single • 0 Allowances
                    </p>
                    <p>
                      <strong>State Tax:</strong> Illinois (IL-W-4)
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </CaregiverLayout>
  );
}
