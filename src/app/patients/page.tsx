"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  LayoutGrid,
  List,
  X,
  HeartPulse,
  AlertTriangle,
  UserPlus,
  Edit2,
  Trash2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { NewPatientModal } from "@/components/patients/NewPatientModal";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { AgencyClient } from "@/types/agency";

type FilterStatus = "ALL" | "Active" | "High Risk" | "Low Units";

export default function PatientsPage() {
  const { state, updateClient, deleteClient } = useAgencyStore();
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterStatus>("ALL");
  const [isNewPatientModalOpen, setIsNewPatientModalOpen] = useState(false);

  const [editingClient, setEditingClient] = useState<AgencyClient | null>(null);
  const [editBillRate, setEditBillRate] = useState("34");
  const [editUnits, setEditUnits] = useState("100");
  const [editRisk, setEditRisk] = useState<AgencyClient["fallRiskLevel"]>("Low");
  const [editPayer, setEditPayer] = useState<AgencyClient["payer"]>("Medicare");

  const filteredPatients = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return state.clients.filter((client) => {
      const matchesSearch =
        !query ||
        client.name.toLowerCase().includes(query) ||
        client.serviceName.toLowerCase().includes(query) ||
        client.payer.toLowerCase().includes(query) ||
        client.mrn.toLowerCase().includes(query);

      if (!matchesSearch) return false;
      if (activeFilter === "High Risk") return client.fallRiskLevel === "High";
      if (activeFilter === "Low Units") return client.authorizedUnitsRemaining <= 20;
      return true;
    });
  }, [activeFilter, searchQuery, state.clients]);

  const highRiskCount = state.clients.filter((c) => c.fallRiskLevel === "High").length;
  const lowUnitsCount = state.clients.filter((c) => c.authorizedUnitsRemaining <= 20).length;

  const openEditModal = (c: AgencyClient) => {
    setEditingClient(c);
    setEditBillRate(String(c.hourlyBillRate));
    setEditUnits(String(c.authorizedUnitsRemaining));
    setEditRisk(c.fallRiskLevel);
    setEditPayer(c.payer);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;
    updateClient(editingClient.id, {
      hourlyBillRate: Number(editBillRate) || editingClient.hourlyBillRate,
      authorizedUnitsRemaining: Number(editUnits) || 0,
      fallRiskLevel: editRisk,
      payer: editPayer,
    });
    toast.success(`Updated ${editingClient.name} — synced across Scheduling, Billing & Auth Alerts.`);
    setEditingClient(null);
  };

  const handleDischarge = (c: AgencyClient) => {
    deleteClient(c.id);
    toast.warning(`Discharged ${c.name}; pending unstarted visits cleared.`);
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            Patients Directory (Live Agency Store)
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#3F5BD9] border border-[#C7D2FE] tabular-nums">
              {filteredPatients.length} clients
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Admit, update payer/billing rates, adjust authorized units, or discharge — synced live to Scheduling &amp; Billing.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsNewPatientModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 bg-brand-teal hover:bg-teal-700 text-white text-sm font-semibold px-4 py-2 rounded-full shadow-sm transition-all cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>New Patient</span>
        </button>
      </div>

      {/* KPI Quick Filters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        {[
          { id: "ALL" as const, title: "Total Active Census", count: state.clients.length, icon: Users },
          { id: "Active" as const, title: "Active Visits Linked", count: state.visits.length, icon: HeartPulse },
          { id: "High Risk" as const, title: "High Fall Risk", count: highRiskCount, icon: AlertTriangle },
          { id: "Low Units" as const, title: "Low Auth Units (≤20)", count: lowUnitsCount, icon: ShieldCheck },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeFilter === item.id;
          return (
            <div
              key={item.id}
              onClick={() => setActiveFilter(item.id)}
              className={`cursor-pointer bg-white rounded-2xl p-4 border transition-all ${
                isActive ? "border-[#6C88FF] ring-2 ring-[#6C88FF]/20" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-500">{item.title}</span>
                <Icon className="w-4 h-4 text-[#3F5BD9]" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{item.count}</div>
            </div>
          );
        })}
      </div>

      {/* Search & View Toolbar */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by client name, payer, service, or MRN..."
            className="w-full pl-9 pr-9 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6C88FF]/25"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              viewMode === "list" ? "bg-white text-[#3F5BD9] shadow-xs" : "text-slate-500"
            }`}
          >
            <List className="w-4 h-4" /> List
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              viewMode === "grid" ? "bg-white text-[#3F5BD9] shadow-xs" : "text-slate-500"
            }`}
          >
            <LayoutGrid className="w-4 h-4" /> Grid
          </button>
        </div>
      </div>

      {viewMode === "list" ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs tabular-nums">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Client / MRN</th>
                  <th className="px-5 py-3.5">Payer &amp; Code</th>
                  <th className="px-5 py-3.5">Bill Rate</th>
                  <th className="px-5 py-3.5">Auth Remaining</th>
                  <th className="px-5 py-3.5">Fall Risk</th>
                  <th className="px-5 py-3.5 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredPatients.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar src="" alt={client.name} fallback={client.name.substring(0, 2)} size="md" />
                        <div>
                          <div className="font-semibold text-slate-900">{client.name}</div>
                          <div className="text-xs text-slate-500">
                            {client.mrn} · {client.cityStateZip}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{client.payer}</div>
                      <div className="text-xs text-slate-500">
                        {client.serviceName} ({client.serviceCode})
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      ${client.hourlyBillRate}/hr
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`font-bold ${
                          client.authorizedUnitsRemaining <= 20 ? "text-rose-600" : "text-slate-900"
                        }`}
                      >
                        {client.authorizedUnitsRemaining} / {client.authorizedUnitsTotal}u
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          client.fallRiskLevel === "High"
                            ? "error"
                            : client.fallRiskLevel === "Medium"
                            ? "warning"
                            : "success"
                        }
                      >
                        {client.fallRiskLevel} Risk
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(client)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EEF2FF] text-[#3F5BD9] text-xs font-semibold hover:bg-[#E0E7FF] cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDischarge(client)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Discharge
                        </button>
                        <Link
                          href="/scheduler/requirements"
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-2"
                        >
                          Schedule →
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 tabular-nums">
          {filteredPatients.map((client) => (
            <Card key={client.id} className="p-5 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src="" alt={client.name} fallback={client.name.substring(0, 2)} size="md" />
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 truncate">{client.name}</h3>
                      <p className="text-xs text-slate-500">{client.mrn}</p>
                    </div>
                  </div>
                  <Badge variant={client.fallRiskLevel === "High" ? "error" : "success"}>
                    {client.fallRiskLevel}
                  </Badge>
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>
                    <strong>{client.payer}</strong> · ${client.hourlyBillRate}/hr
                  </div>
                  <div>
                    Auth: <strong>{client.authorizedUnitsRemaining}</strong>/{client.authorizedUnitsTotal}u
                  </div>
                </div>
              </div>
              <div className="pt-3 mt-3 border-t border-slate-100 flex justify-between text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => openEditModal(client)}
                  className="text-[#3F5BD9] hover:underline cursor-pointer"
                >
                  Edit Client
                </button>
                <button
                  type="button"
                  onClick={() => handleDischarge(client)}
                  className="text-rose-600 hover:underline cursor-pointer"
                >
                  Discharge
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <NewPatientModal
        isOpen={isNewPatientModalOpen}
        onClose={() => setIsNewPatientModalOpen(false)}
      />

      {editingClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit {editingClient.name}</h3>
                <p className="text-xs text-slate-500">
                  Updates sync immediately to Authorizations, Billing &amp; Scheduling.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingClient(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Bill Rate ($/hr)
                </label>
                <input
                  type="number"
                  min={15}
                  value={editBillRate}
                  onChange={(e) => setEditBillRate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Units Remaining
                </label>
                <input
                  type="number"
                  min={0}
                  value={editUnits}
                  onChange={(e) => setEditUnits(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Payer</label>
                <select
                  value={editPayer}
                  onChange={(e) => setEditPayer(e.target.value as AgencyClient["payer"])}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                >
                  <option value="Medicare">Medicare</option>
                  <option value="Medicaid">Medicaid</option>
                  <option value="Private Pay">Private Pay</option>
                  <option value="Commercial">Commercial</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Fall Risk</label>
                <select
                  value={editRisk}
                  onChange={(e) => setEditRisk(e.target.value as AgencyClient["fallRiskLevel"])}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingClient(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="hp-primary-btn px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Save Client Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
