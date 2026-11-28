"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  FileText,
  CreditCard,
  MapPin,
  Users,
  User,
  Bell,
  ShieldCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { SecuritySettings } from "@/components/settings/SecuritySettings";
import { NotificationPreferences } from "@/components/settings/NotificationPreferences";
import { UserProfile } from "@/components/settings/UserProfile";
import { AgencyProfile } from "@/components/settings/AgencyProfile";
import { ServiceLines } from "@/components/settings/ServiceLines";
import { PayerSetup } from "@/components/settings/PayerSetup";
import { EVVConfig } from "@/components/settings/EVVConfig";
import { UserManagement } from "@/components/settings/UserManagement";

export default function SettingsPage() {
  const { currentUser } = useAuth();
  const isAdmin = currentUser?.role === "ADMIN";
  const [selectedTab, setSelectedTab] = useState<string | null>(null);

  const tabs = useMemo(() => {
    const personalTabs = [
      {
        id: "user-profile",
        label: "Personal Profile",
        icon: User,
        desc: "Your account details",
      },
      {
        id: "notifications",
        label: "Notifications & Alerts",
        icon: Bell,
        desc: "System alerts & routing",
      },
      {
        id: "security",
        label: "Security & Compliance",
        icon: ShieldCheck,
        desc: "MFA, passwords & HIPAA",
      },
    ];

    if (!isAdmin) return personalTabs;

    return [
      {
        id: "agency-profile",
        label: "Agency Profile",
        icon: Building2,
        desc: "NPI, Tax ID & HQ address",
      },
      {
        id: "service-lines",
        label: "Service Lines & Rates",
        icon: FileText,
        desc: "HCPCS codes, bill & pay rates",
      },
      {
        id: "payer-setup",
        label: "Payers & MCOs",
        icon: CreditCard,
        desc: "Clearinghouses & EDI status",
      },
      {
        id: "evv-config",
        label: "State & EVV Config",
        icon: MapPin,
        desc: "Aggregators & geofence alerts",
      },
      {
        id: "user-management",
        label: "Users & Roles (RBAC)",
        icon: Users,
        desc: "Staff accounts & 15-role RBAC",
      },
      ...personalTabs,
    ];
  }, [isAdmin]);

  const activeTab =
    selectedTab && tabs.some((t) => t.id === selectedTab)
      ? selectedTab
      : isAdmin
      ? "agency-profile"
      : "user-profile";

  return (
    <div className="w-full max-w-7xl mx-auto space-y-5 animate-in fade-in duration-500">
      <PageHeroHeader
        eyebrow={isAdmin ? "Agency Master Governance" : "Account Preferences"}
        title={isAdmin ? "Agency Settings & Master Configuration" : "Personal Settings"}
        subtitle={
          isAdmin
            ? "Unified agency headquarters configuration: Entity NPI, billing rate tables, clearinghouses, EVV state switches, and RBAC security."
            : "Manage your personal profile, notification routing, and MFA account security."
        }
        stats={
          isAdmin
            ? [
                { label: "Config Scope", value: "Agency HQ", accent: "blue" },
                { label: "Settings Tabs", value: tabs.length, accent: "mint" },
                { label: "Persistence", value: "Live Sync", accent: "mint" },
              ]
            : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs space-y-1 self-start">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTab(t.id)}
                className={`w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 cursor-pointer ${
                  isActive
                    ? "bg-[#141D3C] text-white shadow-xs font-bold"
                    : "text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-medium"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isActive ? "text-[#57EAB6]" : "text-[#3F5BD9]"
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-tight truncate">{t.label}</div>
                  <div
                    className={`text-[11px] mt-0.5 truncate ${
                      isActive ? "text-slate-300 font-normal" : "text-slate-400 font-normal"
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
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="w-full"
            >
              {activeTab === "agency-profile" && <AgencyProfile />}
              {activeTab === "service-lines" && <ServiceLines />}
              {activeTab === "payer-setup" && <PayerSetup />}
              {activeTab === "evv-config" && <EVVConfig />}
              {activeTab === "user-management" && <UserManagement />}
              {activeTab === "user-profile" && <UserProfile />}
              {activeTab === "notifications" && <NotificationPreferences />}
              {activeTab === "security" && <SecuritySettings />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
