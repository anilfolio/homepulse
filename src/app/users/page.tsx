"use client";

import React, { useState } from "react";
import { RBACProvider, useRBAC } from "@/lib/rbac/rbacStore";
import { UsersTab } from "@/components/rbac/UsersTab";
import { RolesPermissionsTab } from "@/components/rbac/RolesPermissionsTab";
import { UserAuditModal } from "@/components/rbac/UserAuditModal";
import { Card } from "@/components/ui/Card";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import {
  Users as UsersIcon,
  ShieldCheck,
  Lock,
  Key,
  Clock,
  Layers,
  RotateCcw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function UserManagementContent() {
  const [activeTab, setActiveTab] = useState<"users" | "roles">("users");
  const [isSystemAuditOpen, setIsSystemAuditOpen] = useState(false);
  const { users, roles, resetAllToDefaults } = useRBAC();

  const activeUsersCount = users.filter((u) => u.status === "active").length;
  const adminUsersCount = users.filter((u) => u.role_id === "super_admin" && u.status === "active").length;
  const pendingInvitesCount = users.filter((u) => u.status === "invited").length;

  const tabs = [
    { id: "users", label: "Users", icon: UsersIcon, count: users.length },
    { id: "roles", label: "Roles & Permissions", icon: Lock, count: roles.length },
  ];

  return (
    <div className="w-full max-w-full mx-auto space-y-5 animate-in fade-in duration-500">
      <PageHeroHeader
        eyebrow="HIPAA Access Governance & Least Privilege"
        title="User Management & Roles (RBAC)"
        subtitle="Manage agency-wide staff accounts, multi-branch scope assignments, and 15-role permission matrices."
        stats={[
          { label: "Active Users", value: activeUsersCount, accent: "mint" },
          { label: "Super Admins", value: adminUsersCount, accent: "blue" },
          { label: "Security Roles", value: roles.length, accent: "mint" },
          { label: "Pending Invites", value: pendingInvitesCount, accent: pendingInvitesCount > 0 ? "amber" : "mint" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSystemAuditOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-full text-xs font-semibold transition-colors cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-[#57EAB6]" />
              System Audit Log
            </button>
            <button
              type="button"
              onClick={resetAllToDefaults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 rounded-full text-xs font-medium transition-colors cursor-pointer"
              title="Reset all RBAC user and role state back to initial seed defaults"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Defaults
            </button>
          </div>
        }
      />

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="px-4 py-3 flex items-center gap-3">
          <div className="w-11 h-11 bg-teal-100 rounded-xl flex items-center justify-center text-brand-teal shrink-0">
            <UsersIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{activeUsersCount}</div>
            <div className="text-xs text-slate-500 font-medium">Active Platform Users</div>
          </div>
        </Card>

        <Card className="px-4 py-3 flex items-center gap-3">
          <div className="w-11 h-11 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{adminUsersCount}</div>
            <div className="text-xs text-slate-500 font-medium">Super Admin Owners</div>
          </div>
        </Card>

        <Card className="px-4 py-3 flex items-center gap-3">
          <div className="w-11 h-11 bg-purple-100 rounded-xl flex items-center justify-center text-purple-600 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{roles.length}</div>
            <div className="text-xs text-slate-500 font-medium">Defined Roles (12 Int / 3 Ext)</div>
          </div>
        </Card>

        <Card className="px-4 py-3 flex items-center gap-3">
          <div className="w-11 h-11 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600 shrink-0">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{pendingInvitesCount}</div>
            <div className="text-xs text-slate-500 font-medium">Pending Account Invites</div>
          </div>
        </Card>
      </div>

      {/* Tab Navigation Container (Matches SettingsPage styling) */}
      <div className="flex items-center p-1.5 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.06)] rounded-2xl overflow-x-auto border border-slate-200 w-full sm:w-max max-w-full">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as "users" | "roles")}
              className={`relative px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap rounded-xl flex items-center gap-2.5 ${isActive
                ? "text-brand-teal"
                : "text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
                }`}
            >
              <Icon className="w-4 h-4 relative z-10" />
              <span className="relative z-10">{tab.label}</span>
              <span
                className={`relative z-10 text-xs px-2 py-0.5 rounded-full font-bold ${isActive
                  ? "bg-brand-teal/15 text-brand-teal"
                  : "bg-slate-100 text-slate-600"
                  }`}
              >
                {tab.count}
              </span>
              {isActive && (
                <motion.div
                  layoutId="users-tab-indicator"
                  className="absolute inset-0 bg-brand-teal/10 rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.06)] border border-brand-teal/20"
                  initial={false}
                  transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      <div className="relative w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="w-full"
          >
            {activeTab === "users" ? <UsersTab /> : <RolesPermissionsTab />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* System Audit Modal */}
      <UserAuditModal
        isOpen={isSystemAuditOpen}
        onClose={() => setIsSystemAuditOpen(false)}
        targetUser={null}
      />
    </div>
  );
}

export default function UserManagementPage() {
  return (
    <RBACProvider>
      <UserManagementContent />
    </RBACProvider>
  );
}
