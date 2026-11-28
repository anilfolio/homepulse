"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight,
  Database,
  LayoutTemplate,
  Filter,
  BarChart2,
  CheckCircle2,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { ChartRenderer } from "./ChartRenderer";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

const CHART_TYPES = ["table", "bar", "line", "donut", "kpi"] as const;
type ChartType = (typeof CHART_TYPES)[number];

export function CustomReportBuilder() {
  const { state, logAuditEvent } = useAgencyStore();
  const [currentStep, setCurrentStep] = useState(1);
  const [sources, setSources] = useState<string[]>(["visits", "claims"]);
  const [fields, setFields] = useState<string[]>(["status", "cost"]);
  const [chartType, setChartType] = useState<ChartType>("bar");

  const availableSources = [
    { id: "clients", name: "Clients", desc: "Demographics, auth units, payer mix" },
    { id: "caregivers", name: "Caregivers", desc: "Hours scheduled, compliance, ratings" },
    { id: "visits", name: "Visits", desc: "Schedules, EVV verification, duration" },
    { id: "claims", name: "Claims", desc: "Billed amounts, scrub gate, denials" },
    { id: "incidents", name: "Incidents", desc: "Safety reports, severity, resolution" },
  ];

  const availableFields = [
    { id: "status", name: "Status & Count" },
    { id: "duration", name: "Scheduled Hours" },
    { id: "date", name: "Compliance Rate" },
    { id: "cost", name: "Financial Impact ($)" },
  ];

  const toggleSource = (id: string) => {
    setSources((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((s) => s !== id) : prev) : [...prev, id]
    );
  };

  const toggleField = (id: string) => {
    setFields((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  };

  const livePreviewData = useMemo(() => {
    const active = sources.length > 0 ? sources : ["visits", "claims"];
    const totalClaimAmt = Math.round(state.claims.reduce((s, c) => s + c.amount, 0));
    const totalPayroll = Math.round(
      state.caregivers.reduce((s, c) => s + c.weeklyHoursScheduled * c.hourlyRate, 0)
    );
    const totalVisitBill = Math.round(
      state.visits.reduce((s, v) => s + v.scheduledHours * 34, 0)
    );
    const totalAuthValue = Math.round(
      state.clients.reduce((s, c) => s + c.authorizedUnitsRemaining * c.hourlyBillRate, 0)
    );

    const map: Record<string, { name: string; value: number; cost: number }> = {
      clients: { name: "Clients", value: state.clients.length, cost: totalAuthValue },
      caregivers: { name: "Caregivers", value: state.caregivers.length, cost: totalPayroll },
      visits: { name: "Visits", value: state.visits.length, cost: totalVisitBill },
      claims: { name: "Claims", value: state.claims.length, cost: totalClaimAmt },
      incidents: {
        name: "Incidents",
        value: state.incidents.length,
        cost: state.incidents.filter((i) => i.status !== "Closed").length * 500,
      },
    };
    return active.map((id) => map[id] ?? { name: id, value: 0, cost: 0 });
  }, [sources, state]);

  const handleDownloadCsv = () => {
    const csvRows = [
      ["Domain", "Record Count", "Estimated Value USD"],
      ...livePreviewData.map((r) => [r.name, String(r.value), String(r.cost)]),
    ];
    const csv = csvRows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `custom-agency-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    logAuditEvent({
      action: "EXPORT",
      resourceType: "Compliance",
      resourceId: "CUSTOM-REPORT-CSV",
      summary: `Exported custom report CSV covering ${sources.join(", ")}.`,
    });
    toast.success("Custom report CSV exported.");
  };

  const steps = [
    { num: 1, title: "Data Source", icon: Database },
    { num: 2, title: "Fields & Metrics", icon: LayoutTemplate },
    { num: 3, title: "Filters", icon: Filter },
    { num: 4, title: "Visualization", icon: BarChart2 },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden mb-4 flex flex-col md:flex-row min-h-[540px]">
      <div className="w-full md:w-1/3 lg:w-1/4 border-b md:border-b-0 md:border-r border-slate-100 bg-slate-50/70 flex flex-col">
        <div className="px-4 py-3.5 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Live Report Builder</h2>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {steps.map((step) => {
              const Icon = step.icon;
              const isActive = currentStep === step.num;
              const isPast = currentStep > step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setCurrentStep(step.num)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors text-left cursor-pointer ${
                    isActive
                      ? "bg-[#141D3C] text-white"
                      : isPast
                      ? "text-slate-700 hover:bg-slate-100"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isActive
                        ? "bg-[#57EAB6] text-[#141D3C]"
                        : isPast
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-white border border-slate-200 text-slate-400"
                    }`}
                  >
                    {isPast ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-3.5 h-3.5" />}
                  </div>
                  <span className="font-semibold text-xs">{step.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-white">
        <div className="p-5 flex-1 overflow-y-auto border-b border-slate-100">
          <AnimatePresence mode="wait">
            {currentStep === 1 && (
              <motion.div key="step1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h3 className="text-base font-bold text-slate-900 mb-1">Choose Live Data Sources</h3>
                <p className="text-slate-500 mb-4 text-xs">
                  Pulled in real time from AgencyStoreContext across all 13 workflows.
                </p>
                <div className="space-y-2.5">
                  {availableSources.map((source) => (
                    <label
                      key={source.id}
                      className={`flex items-start gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-colors ${
                        sources.includes(source.id)
                          ? "border-[#6C88FF] bg-[#EEF2FF]/60"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 accent-[#3F5BD9] w-4 h-4"
                        checked={sources.includes(source.id)}
                        onChange={() => toggleSource(source.id)}
                      />
                      <div>
                        <div className="text-sm text-slate-900 font-semibold">{source.name}</div>
                        <div className="text-xs text-slate-500">{source.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div key="step2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h3 className="text-base font-bold text-slate-900 mb-4">Select Fields &amp; Metrics</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {availableFields.map((field) => (
                    <label
                      key={field.id}
                      className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-white cursor-pointer hover:border-[#6C88FF]"
                    >
                      <input
                        type="checkbox"
                        className="accent-[#3F5BD9] w-4 h-4"
                        checked={fields.includes(field.id)}
                        onChange={() => toggleField(field.id)}
                      />
                      <span className="text-slate-800 text-sm font-semibold">{field.name}</span>
                    </label>
                  ))}
                </div>
              </motion.div>
            )}

            {currentStep === 3 && (
              <motion.div key="step3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h3 className="text-base font-bold text-slate-900 mb-3">Active Agency Scope</h3>
                <div className="p-6 border border-slate-200 bg-slate-50 rounded-2xl text-xs text-slate-600 space-y-2">
                  <div className="font-semibold text-slate-900">Selected Domains: {sources.join(", ")}</div>
                  <div>Active Fields: {fields.join(", ")}</div>
                  <div>Zero PHI Identifiers included in aggregate CSV export.</div>
                </div>
              </motion.div>
            )}

            {currentStep === 4 && (
              <motion.div key="step4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h3 className="text-base font-bold text-slate-900 mb-3">Live Store Visualization</h3>
                <div className="flex flex-wrap gap-2 mb-4">
                  {CHART_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setChartType(type)}
                      className={`px-3 py-1.5 rounded-lg border font-semibold text-xs capitalize transition-all cursor-pointer ${
                        chartType === type
                          ? "border-[#141D3C] bg-[#141D3C] text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                <div className="px-4 py-4 bg-slate-50/60 border border-slate-200 rounded-xl relative">
                  <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider mb-2">
                    Live Store Preview ({sources.length} domain(s))
                  </div>
                  <ChartRenderer
                    type={chartType}
                    data={livePreviewData}
                    dataKeys={[
                      { key: "value", color: "#6C88FF" },
                      { key: "cost", color: "#10B981" },
                    ]}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="p-4 flex justify-between items-center bg-slate-50/60">
          <button
            type="button"
            className="px-4 py-2 text-slate-600 hover:text-slate-900 font-semibold text-xs disabled:opacity-50 cursor-pointer"
            onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
            disabled={currentStep === 1}
          >
            Back
          </button>

          {currentStep < 4 ? (
            <button
              type="button"
              className="hp-primary-btn px-5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              onClick={() => setCurrentStep((prev) => Math.min(4, prev + 1))}
            >
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="hp-primary-btn px-5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Live CSV
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
