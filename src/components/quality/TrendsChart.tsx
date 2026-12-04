"use client";

import React from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const data = [
  { name: 'Jan', score: 85 },
  { name: 'Feb', score: 86 },
  { name: 'Mar', score: 84 },
  { name: 'Apr', score: 88 },
  { name: 'May', score: 89 },
  { name: 'Jun', score: 92.1 },
];

export function TrendsChart() {
  return (
    <div className="bg-white/95 backdrop-blur-xl rounded-2xl p-4 border border-slate-200 shadow-[0_6px_32px_rgba(20,29,60,0.06)] hover:-translate-y-1 hover:shadow-[0_14px_34px_-6px_rgba(108,136,255,0.2)] hover:border-[#6C88FF]/55 transition-all duration-300 relative overflow-hidden h-full flex flex-col">
      <h3 className="text-base font-medium text-text-primary mb-4">QA Score Trend</h3>
      <div className="flex-1 w-full min-h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6C88FF" stopOpacity={0.36} />
                <stop offset="55%" stopColor="#57EAB6" stopOpacity={0.14} />
                <stop offset="95%" stopColor="#57EAB6" stopOpacity={0} />
              </linearGradient>
              <filter id="hpQaScoreGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#6C88FF" floodOpacity="0.32" />
              </filter>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} dy={10} />
            <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} domain={['dataMin - 5', 100]} dx={-10} />
            <Tooltip
              contentStyle={{ backgroundColor: 'rgba(20, 29, 60, 0.96)', border: '1px solid rgba(108,136,255,0.25)', borderRadius: '12px', boxShadow: '0 12px 32px rgba(20,29,60,0.24)', color: '#fff' }}
              labelStyle={{ color: '#57EAB6', fontWeight: 700 }}
              itemStyle={{ color: '#fff', fontWeight: 600 }}
              cursor={{ stroke: '#6C88FF', strokeWidth: 1, strokeDasharray: '4 4' }}
            />
            <Area
              type="monotone"
              dataKey="score"
              stroke="#6C88FF"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorScore)"
              filter="url(#hpQaScoreGlow)"
              dot={{ fill: '#ffffff', stroke: '#6C88FF', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, fill: '#57EAB6', stroke: '#141D3C', strokeWidth: 2 }}
              animationDuration={1100}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
