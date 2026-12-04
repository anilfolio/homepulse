"use client";

import React from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";
import { AnimatedMetricText } from "@/components/ui/AnimatedCounter";

interface ChartRendererProps {
  type: "bar" | "line" | "donut" | "table" | "kpi";
  data: Record<string, unknown>[];
  xAxisKey?: string;
  dataKeys?: { key: string; color: string; name?: string }[];
  height?: number | string;
  onChartClick?: (data: unknown) => void;
}

interface ChartTooltipEntry {
  color?: string;
  name?: string;
  value?: string | number;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipEntry[];
  label?: string;
}

function ChartCustomTooltip({ active, payload, label }: ChartTooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#141D3C]/95 backdrop-blur-md border border-[#6C88FF]/30 p-3 rounded-xl shadow-[0_12px_32px_rgba(20,29,60,0.28)]">
        <p className="text-[#57EAB6] font-bold text-xs mb-2">{label}</p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-slate-300">{entry.name}:</span>
            <span className="text-white font-semibold">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

const COLORS = ["#0ea5e9", "#10b981", "#8b5cf6", "#f59e0b", "#ef4444", "#64748b"];

export function ChartRenderer({ type, data, xAxisKey = "name", dataKeys = [], height = 300, onChartClick }: ChartRendererProps) {
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4 md:p-8" style={{ minHeight: height }}>
        <div className="text-sm">No data available for this period</div>
      </div>
    );
  }

  if (type === "bar") {
    return (
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey={xAxisKey} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "rgba(108,136,255,0.08)", radius: 6 }} content={<ChartCustomTooltip />} />
            {dataKeys.length > 1 && <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />}
            {dataKeys.map((dk) => (
              <Bar key={dk.key} dataKey={dk.key} name={dk.name || dk.key} fill={dk.color} radius={[6, 6, 0, 0]} animationDuration={850} onClick={(entry) => onChartClick && onChartClick(entry)} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (type === "line") {
    return (
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <filter id="hpReportLineGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#6C88FF" floodOpacity="0.28" />
              </filter>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey={xAxisKey} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip content={<ChartCustomTooltip />} />
            {dataKeys.length > 1 && <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />}
            {dataKeys.map((dk) => (
              <Line
                key={dk.key}
                type="monotone"
                dataKey={dk.key}
                name={dk.name || dk.key}
                stroke={dk.color}
                strokeWidth={3}
                dot={{ r: 4, strokeWidth: 2 }}
                activeDot={{ r: 6, strokeWidth: 0 }}
                filter="url(#hpReportLineGlow)"
                animationDuration={950}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (type === "donut") {
    const dataKeyName = dataKeys[0]?.key || "value";
    return (
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius="60%"
              outerRadius="80%"
              paddingAngle={2}
              dataKey={dataKeyName}
              nameKey="name"
              stroke="none"
              onClick={(data) => onChartClick && onChartClick(data)}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ backgroundColor: '#fff', borderColor: '#e2e8f0', borderRadius: '0.5rem', color: '#0f172a' }}
              itemStyle={{ color: '#0f172a' }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (type === "kpi") {
    // For KPI, we just show the first item's primary value
    const firstItem = data[0];
    const key = dataKeys[0]?.key || "value";
    const color = dataKeys[0]?.color || "#10b981";
    const value = firstItem ? firstItem[key as string] : "--";
    return (
      <div className="w-full h-full flex flex-col items-center justify-center relative pt-8" style={{ minHeight: height }}>
        <div className="flex flex-col items-center justify-center z-10 flex-1">
          <div className="text-6xl font-bold text-slate-900 tabular-nums">
            <AnimatedMetricText value={String(value)} />
          </div>
          {dataKeys[0]?.name && <div className="text-sm font-medium text-slate-500 mt-2">{dataKeys[0].name}</div>}
        </div>
        {data.length > 1 && (
          <div className="w-full h-32 mt-4 opacity-80 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <Line 
                  type="monotone" 
                  dataKey={key} 
                  stroke={color} 
                  strokeWidth={4}
                  dot={false}
                  activeDot={{ r: 6, strokeWidth: 0, fill: color }}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderColor: '#e2e8f0', borderRadius: '0.5rem', color: '#0f172a', fontSize: '12px', padding: '6px 12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                  itemStyle={{ color: '#0f172a', fontWeight: '600' }}
                  labelStyle={{ display: 'none' }}
                  cursor={{ stroke: '#e2e8f0', strokeWidth: 2, strokeDasharray: '4 4' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    );
  }

  if (type === "table") {
    // A simple table renderer
    const headers = Object.keys(data[0] || {}).filter(k => k !== "id");

    return (
      <div className="w-full overflow-auto" style={{ maxHeight: height }}>
        <table className="w-full text-left text-xs text-slate-700">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
            <tr>
              {headers.map(h => (
                <th key={h} className="px-3 py-2 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={i} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors last:border-0">
                {headers.map(h => (
                  <td key={h} className="px-3 py-2">{String(row[h] ?? "")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return null;
}
