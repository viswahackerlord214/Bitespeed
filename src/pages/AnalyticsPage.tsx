import React, { useMemo, useState } from 'react';
import { useData } from '@/context/DataContext';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

export const AnalyticsPage: React.FC = () => {
  const { db } = useData();
  const [segmentFilter, setSegmentFilter] = useState('All');

  const activeCustomers = useMemo(
    () => db.customers.filter((c) => !c.archived),
    [db.customers]
  );

  const segments = useMemo(
    () => Array.from(new Set(activeCustomers.map((c) => c.segment).filter(Boolean))) as string[],
    [activeCustomers]
  );

  const filteredCustomers = useMemo(() => {
    if (segmentFilter === 'All') return activeCustomers;
    return activeCustomers.filter((c) => c.segment === segmentFilter);
  }, [activeCustomers, segmentFilter]);

  const blockersByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    db.blockers.forEach((b) => {
      counts[b.category] = (counts[b.category] || 0) + 1;
    });
    return Object.entries(counts).map(([category, count]) => ({ category, count }));
  }, [db.blockers]);

  const blockersByTeam = useMemo(() => {
    const counts: Record<string, number> = {};
    db.blockers.forEach((b) => {
      const t = b.team || 'Unassigned';
      counts[t] = (counts[t] || 0) + 1;
    });
    return Object.entries(counts).map(([team, count]) => ({ team, count }));
  }, [db.blockers]);

  const stageProgression = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredCustomers.forEach((c) => {
      counts[c.onboarding_stage] = (counts[c.onboarding_stage] || 0) + 1;
    });
    return Object.entries(counts).map(([stage, count]) => ({ stage, count }));
  }, [filteredCustomers]);

  const delayedCount = filteredCustomers.filter(
    (c) => c.onboarding_status === 'Delayed' || c.risk_status === 'Critical'
  ).length;
  const openBlockers = db.blockers.filter((b) => b.status !== 'Resolved').length;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">Operational & Business Analytics</span>
        <select
          value={segmentFilter}
          onChange={(e) => setSegmentFilter(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
        >
          <option value="All">All Segments</option>
          {segments.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">
            Customer Progression by Stage
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageProgression}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">Blockers by Category</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={blockersByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">Blockers by Team</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={blockersByTeam}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="team" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Management Insights */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Management Insights</h3>
          <span className="text-[11px] text-slate-400">
            Distinguishes verified facts from proposed recommendations
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="font-semibold text-slate-800 mb-1">
              WHAT IS HAPPENING? (Verified Facts)
            </div>
            <p className="text-slate-600 leading-relaxed">
              {filteredCustomers.length} active customer(s) are tracked in the database.{' '}
              {delayedCount} customer(s) are currently delayed or critical, and {openBlockers}{' '}
              blocker(s) remain unresolved.
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="font-semibold text-slate-800 mb-1">
              WHY DOES IT MATTER? (Operational Impact)
            </div>
            <p className="text-slate-600 leading-relaxed">
              Unresolved blockers and missed milestone deadlines directly extend time-to-value and
              increase the risk of trial drop-off before go-live.
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-indigo-50/60 border border-indigo-200">
            <div className="font-semibold text-indigo-900 mb-1">
              WHAT SHOULD BE DONE? (Proposed Recommendations)
            </div>
            <p className="text-indigo-800 leading-relaxed">
              Enforce milestone-level ownership, separate customer dependencies from internal tasks,
              and run daily blocker standups as outlined in the 30-Day Roadmap.
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-emerald-50/60 border border-emerald-200">
            <div className="font-semibold text-emerald-900 mb-1">
              HOW WILL SUCCESS BE MEASURED? (Target KPIs)
            </div>
            <p className="text-emerald-800 leading-relaxed">
              Track Milestone Completion Rate, Average Onboarding Duration, Blocker Resolution Time,
              and Trial-to-Paid Conversion Rate.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
