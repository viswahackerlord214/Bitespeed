import React, { useMemo, useState } from 'react';
import { useData } from '@/context/DataContext';
import { NavRoute } from '@/components/Layout';
import { Badge, getStatusVariant } from '@/components/ui/Badge';
import { calculateDaysDelayed, safeParseDate } from '@/lib/riskEngine';
import { differenceInDays } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import {
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  TrendingUp,
  Upload,
  FlaskConical,
  Activity as ActivityIcon,
} from 'lucide-react';

const RISK_COLORS: Record<string, string> = {
  'On Track': '#10b981',
  'At Risk': '#f59e0b',
  Critical: '#ef4444',
};

const STAGE_COLORS = ['#6366f1', '#3b82f6', '#0ea5e9', '#14b8a6', '#10b981'];

export const OverviewPage: React.FC<{ onNavigate: (r: NavRoute) => void }> = ({ onNavigate }) => {
  const { db, loadDemoData } = useData();
  const [segmentFilter, setSegmentFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');

  const activeCustomers = useMemo(
    () => db.customers.filter((c) => !c.archived),
    [db.customers]
  );

  const segments = useMemo(
    () => Array.from(new Set(activeCustomers.map((c) => c.segment).filter(Boolean))) as string[],
    [activeCustomers]
  );
  const stages = useMemo(
    () => Array.from(new Set(activeCustomers.map((c) => c.onboarding_stage).filter(Boolean))),
    [activeCustomers]
  );

  const filteredCustomers = useMemo(() => {
    return activeCustomers.filter((c) => {
      if (segmentFilter !== 'All' && c.segment !== segmentFilter) return false;
      if (stageFilter !== 'All' && c.onboarding_stage !== stageFilter) return false;
      if (statusFilter !== 'All' && c.onboarding_status !== statusFilter) return false;
      if (riskFilter !== 'All' && c.risk_status !== riskFilter) return false;
      return true;
    });
  }, [activeCustomers, segmentFilter, stageFilter, statusFilter, riskFilter]);

  const filteredIds = useMemo(() => new Set(filteredCustomers.map((c) => c.id)), [filteredCustomers]);
  const filteredMilestones = useMemo(
    () => db.milestones.filter((m) => filteredIds.has(m.customer_id)),
    [db.milestones, filteredIds]
  );

  const kpis = useMemo(() => {
    const total = filteredCustomers.length;
    const onboarding = filteredCustomers.filter(
      (c) => c.onboarding_status === 'In Progress' || c.onboarding_status === 'Not Started'
    ).length;
    const completed = filteredCustomers.filter((c) => c.onboarding_status === 'Completed').length;
    const delayed = filteredCustomers.filter((c) => {
      const d = calculateDaysDelayed(c);
      return c.onboarding_status === 'Delayed' || (d !== null && d > 0);
    }).length;
    const atRisk = filteredCustomers.filter(
      (c) => c.risk_status === 'At Risk' || c.risk_status === 'Critical'
    ).length;

    const durations = filteredCustomers
      .filter((c) => c.onboarding_status === 'Completed' && c.start_date && c.actual_completion_date)
      .map((c) => {
        const s = safeParseDate(c.start_date);
        const e = safeParseDate(c.actual_completion_date);
        return s && e ? differenceInDays(e, s) : null;
      })
      .filter((d): d is number => d !== null && d >= 0);

    const avgDuration =
      durations.length > 0
        ? `${Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)}d`
        : 'N/A';

    const msRate =
      filteredMilestones.length > 0
        ? `${Math.round(
            (filteredMilestones.filter((m) => m.status === 'Completed').length /
              filteredMilestones.length) *
              100
          )}%`
        : 'N/A';

    const trialKnown = filteredCustomers.filter(
      (c) => c.trial_converted !== null && c.trial_converted !== undefined
    );
    const conversionRate =
      trialKnown.length > 0
        ? `${Math.round(
            (trialKnown.filter((c) => c.trial_converted === true).length / trialKnown.length) * 100
          )}%`
        : 'N/A';

    return {
      total,
      onboarding,
      completed,
      delayed,
      atRisk,
      avgDuration,
      avgDurationNote: durations.length > 0 ? `From ${durations.length} completed` : 'No completed dates',
      msRate,
      msNote:
        filteredMilestones.length > 0
          ? `${filteredMilestones.filter((m) => m.status === 'Completed').length}/${filteredMilestones.length} milestones`
          : 'No milestones logged',
      conversionRate,
      conversionNote:
        trialKnown.length > 0 ? `From ${trialKnown.length} trial records` : 'No trial conversion data',
    };
  }, [filteredCustomers, filteredMilestones]);

  const stageChartData = useMemo(() => {
    const counts: Record<string, { stage: string; total: number; delayed: number }> = {};
    filteredCustomers.forEach((c) => {
      const st = c.onboarding_stage || 'Unassigned';
      if (!counts[st]) counts[st] = { stage: st, total: 0, delayed: 0 };
      counts[st].total += 1;
      const d = calculateDaysDelayed(c);
      if (c.onboarding_status === 'Delayed' || (d !== null && d > 0)) {
        counts[st].delayed += 1;
      }
    });
    return Object.values(counts);
  }, [filteredCustomers]);

  const riskChartData = useMemo(() => {
    const counts: Record<string, number> = { 'On Track': 0, 'At Risk': 0, Critical: 0 };
    filteredCustomers.forEach((c) => {
      counts[c.risk_status] = (counts[c.risk_status] || 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }));
  }, [filteredCustomers]);

  const milestoneStatusData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredMilestones.forEach((m) => {
      counts[m.status] = (counts[m.status] || 0) + 1;
    });
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [filteredMilestones]);

  const openBlockers = db.blockers.filter((b) => b.status !== 'Resolved');
  const attentionCustomers = filteredCustomers.filter(
    (c) => c.risk_status === 'Critical' || c.risk_status === 'At Risk'
  );

  if (activeCustomers.length === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center max-w-2xl mx-auto mt-8 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Welcome to BiteSpeed Onboarding Control Tower
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            No customer onboarding records are currently loaded. Import your assignment CSV dataset
            to populate live metrics, or load the isolated demo dataset to explore the interface.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <button
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              <Upload className="w-4 h-4" />
              Import Assignment CSV
            </button>
            <button
              onClick={loadDemoData}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              <FlaskConical className="w-4 h-4 text-amber-600" />
              Load Isolated Demo Data
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-1">
          Filters
        </span>
        <select
          value={segmentFilter}
          onChange={(e) => setSegmentFilter(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-700"
        >
          <option value="All">All Segments</option>
          {segments.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-700"
        >
          <option value="All">All Stages</option>
          {stages.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-700"
        >
          <option value="All">All Statuses</option>
          {['Not Started', 'In Progress', 'Blocked', 'Delayed', 'Completed'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-700"
        >
          <option value="All">All Risk Levels</option>
          {['On Track', 'At Risk', 'Critical'].map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard icon={Users} label="Total Customers" value={kpis.total} sub="Active accounts" />
        <KpiCard
          icon={Clock}
          label="Currently Onboarding"
          value={kpis.onboarding}
          sub="In Progress / Not Started"
        />
        <KpiCard
          icon={CheckCircle2}
          label="Successfully Onboarded"
          value={kpis.completed}
          sub="Completed go-live"
          accent="text-emerald-600"
        />
        <KpiCard
          icon={AlertTriangle}
          label="Delayed Customers"
          value={kpis.delayed}
          sub="Past expected date"
          accent="text-amber-600"
        />
        <KpiCard
          icon={ShieldAlert}
          label="At-Risk / Critical"
          value={kpis.atRisk}
          sub="Rule-based risk"
          accent="text-rose-600"
        />
        <KpiCard
          icon={Clock}
          label="Avg Onboarding Duration"
          value={kpis.avgDuration}
          sub={kpis.avgDurationNote}
        />
        <KpiCard
          icon={CheckCircle2}
          label="Milestone Completion"
          value={kpis.msRate}
          sub={kpis.msNote}
        />
        <KpiCard
          icon={TrendingUp}
          label="Trial-to-Paid Conversion"
          value={kpis.conversionRate}
          sub={kpis.conversionNote}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">
            Customers & Delays by Onboarding Stage
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="total" name="Total Customers" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="delayed" name="Delayed" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">Risk Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {riskChartData.map((entry) => (
                    <Cell key={entry.name} fill={RISK_COLORS[entry.name] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Milestone Distribution + Recent Activity + Management Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">
            Milestone Status Distribution
          </h3>
          {milestoneStatusData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-400">
              No milestones recorded yet.
            </div>
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={milestoneStatusData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="status" width={85} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill={STAGE_COLORS[0]} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
              <ActivityIcon className="w-4 h-4 text-indigo-600" />
              Recent Activity
            </h3>
          </div>
          <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
            {db.activities.length === 0 ? (
              <p className="text-xs text-slate-400">No recent activity logged.</p>
            ) : (
              db.activities.slice(0, 8).map((act) => (
                <div key={act.id} className="text-xs border-l-2 border-indigo-200 pl-2.5 py-0.5">
                  <div className="font-medium text-slate-700">{act.description}</div>
                  <div className="text-[11px] text-slate-400">{act.activity_type}</div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">Management Summary</h3>
          <div className="text-xs text-slate-600 space-y-2">
            <div>
              <span className="font-semibold text-slate-800">Current Situation: </span>
              {kpis.total} active customer(s) tracked; {kpis.completed} completed, {kpis.delayed}{' '}
              delayed.
            </div>
            <div>
              <span className="font-semibold text-slate-800">Major Bottlenecks: </span>
              {openBlockers.length} unresolved blocker(s) currently open across accounts.
            </div>
            <div>
              <span className="font-semibold text-slate-800">Requiring Attention: </span>
              {attentionCustomers.length === 0 ? (
                'None'
              ) : (
                <div className="flex flex-wrap gap-1 mt-1">
                  {attentionCustomers.slice(0, 4).map((c) => (
                    <Badge key={c.id} variant={getStatusVariant(c.risk_status)}>
                      {c.name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const KpiCard: React.FC<{
  icon: React.FC<{ className?: string }>;
  label: string;
  value: string | number;
  sub: string;
  accent?: string;
}> = ({ icon: Icon, label, value, sub, accent = 'text-slate-900' }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-4">
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <Icon className="w-4 h-4 text-slate-400" />
    </div>
    <div className={`text-2xl font-bold mt-1.5 ${accent}`}>{value}</div>
    <div className="text-[11px] text-slate-400 mt-0.5 truncate">{sub}</div>
  </div>
);
