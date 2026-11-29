import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { AlertTriangle, Users, Gauge } from 'lucide-react';

export const CapacityPage: React.FC = () => {
  const [startsPerMonth, setStartsPerMonth] = useState(30);
  const [avgWeeks, setAvgWeeks] = useState(2);
  const [omHoursPerTrial, setOmHoursPerTrial] = useState(2.5);
  const [omUsableHoursPerFte, setOmUsableHoursPerFte] = useState(24);
  const [staffedOmFte, setStaffedOmFte] = useState(1);
  const [specialistShare, setSpecialistShare] = useState(0.5);
  const [specialistHoursPerTrial, setSpecialistHoursPerTrial] = useState(2);
  const [specialistPoolHours, setSpecialistPoolHours] = useState(12);

  const model = useMemo(() => {
    const calc = (monthlyStarts: number) => {
      const startsPerWeek = monthlyStarts / 4.33;
      const wip = startsPerWeek * avgWeeks;
      const omHoursNeeded = startsPerWeek * omHoursPerTrial;
      const omCapacityAvailable = staffedOmFte * omUsableHoursPerFte;
      const omUtilPct = omCapacityAvailable > 0 ? (omHoursNeeded / omCapacityAvailable) * 100 : 0;

      const specHoursNeeded = startsPerWeek * specialistShare * specialistHoursPerTrial;
      const specUtilPct = specialistPoolHours > 0 ? (specHoursNeeded / specialistPoolHours) * 100 : 0;

      return {
        startsPerWeek: Number(startsPerWeek.toFixed(1)),
        wip: Number(wip.toFixed(1)),
        omHoursNeeded: Number(omHoursNeeded.toFixed(1)),
        omCapacityAvailable,
        omUtilPct: Math.round(omUtilPct),
        specHoursNeeded: Number(specHoursNeeded.toFixed(1)),
        specUtilPct: Math.round(specUtilPct),
      };
    };

    const current = calc(startsPerMonth);
    const doubled = calc(startsPerMonth * 2);

    return {
      current,
      doubled,
      chartData: [
        {
          name: 'OM Capacity (%)',
          Current: current.omUtilPct,
          Doubled: doubled.omUtilPct,
        },
        {
          name: 'Specialist Pool (%)',
          Current: current.specUtilPct,
          Doubled: doubled.specUtilPct,
        },
      ],
    };
  }, [
    startsPerMonth,
    avgWeeks,
    omHoursPerTrial,
    omUsableHoursPerFte,
    staffedOmFte,
    specialistShare,
    specialistHoursPerTrial,
    specialistPoolHours,
  ]);

  return (
    <div className="space-y-6">
      <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 text-xs text-indigo-900">
        <strong>Capacity & Scalability Model (Part 3):</strong> Models current trial volume (
        {startsPerMonth} starts/month) versus 2x volume ({startsPerMonth * 2} starts/month) to
        identify OM and Implementation/Specialist bottlenecks before they cause SLA breaches.
      </div>

      {/* Assumptions */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Gauge className="w-4 h-4 text-indigo-600" />
          Editable Capacity Assumptions
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <label className="space-y-1">
            <span className="text-slate-500 block">Trial Starts / Month</span>
            <input
              type="number"
              value={startsPerMonth}
              onChange={(e) => setStartsPerMonth(Number(e.target.value) || 0)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 block">Avg Weeks in Onboarding</span>
            <input
              type="number"
              step="0.5"
              value={avgWeeks}
              onChange={(e) => setAvgWeeks(Number(e.target.value) || 0)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 block">OM Hours / Trial</span>
            <input
              type="number"
              step="0.5"
              value={omHoursPerTrial}
              onChange={(e) => setOmHoursPerTrial(Number(e.target.value) || 0)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 block">Staffed OM FTEs</span>
            <input
              type="number"
              step="0.5"
              value={staffedOmFte}
              onChange={(e) => setStaffedOmFte(Number(e.target.value) || 0)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 block">Usable OM Hrs / FTE / Wk</span>
            <input
              type="number"
              value={omUsableHoursPerFte}
              onChange={(e) => setOmUsableHoursPerFte(Number(e.target.value) || 0)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 block">Specialist-Heavy Share (0-1)</span>
            <input
              type="number"
              step="0.1"
              min="0"
              max="1"
              value={specialistShare}
              onChange={(e) => setSpecialistShare(Number(e.target.value) || 0)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 block">Specialist Hrs / Heavy Trial</span>
            <input
              type="number"
              step="0.5"
              value={specialistHoursPerTrial}
              onChange={(e) => setSpecialistHoursPerTrial(Number(e.target.value) || 0)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 block">Specialist Pool Hrs / Wk</span>
            <input
              type="number"
              value={specialistPoolHours}
              onChange={(e) => setSpecialistPoolHours(Number(e.target.value) || 0)}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </label>
        </div>
      </div>

      {/* Comparison Cards + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="text-xs font-semibold text-slate-500 uppercase">
            Current Volume ({startsPerMonth}/mo)
          </div>
          <div className="text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-600">Active WIP (before extensions):</span>
              <strong>{model.current.wip} accounts</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">OM Hours / Week:</span>
              <strong>
                {model.current.omHoursNeeded} / {model.current.omCapacityAvailable}h (
                {model.current.omUtilPct}%)
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Specialist Hours / Week:</span>
              <strong>
                {model.current.specHoursNeeded} / {specialistPoolHours}h (
                {model.current.specUtilPct}%)
              </strong>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-rose-200 p-4 space-y-3">
          <div className="text-xs font-semibold text-rose-600 uppercase flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            2x Volume ({startsPerMonth * 2}/mo)
          </div>
          <div className="text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-600">Active WIP (before extensions):</span>
              <strong>{model.doubled.wip} accounts</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">OM Hours / Week:</span>
              <strong className={model.doubled.omUtilPct > 100 ? 'text-rose-600' : ''}>
                {model.doubled.omHoursNeeded} / {model.doubled.omCapacityAvailable}h (
                {model.doubled.omUtilPct}%)
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Specialist Hours / Week:</span>
              <strong className={model.doubled.specUtilPct > 100 ? 'text-rose-600' : ''}>
                {model.doubled.specHoursNeeded} / {specialistPoolHours}h (
                {model.doubled.specUtilPct}%)
              </strong>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-xs font-semibold text-slate-700 mb-2">
            Capacity Utilization (100% = Max)
          </h3>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={model.chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <ReferenceLine y={100} stroke="#ef4444" strokeDasharray="3 3" />
                <Bar dataKey="Current" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Doubled" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 text-xs text-slate-600 space-y-2">
        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-indigo-600" />
          Operational Trigger & Response
        </div>
        <p>
          If either team is forecast above <strong>80% capacity</strong> for two consecutive weeks,
          or a critical request waits over two working days, the CS Lead should reserve specialist
          time for first-value cutovers, move routine training to group sessions, and stagger
          complex AI/migration starts.
        </p>
      </div>
    </div>
  );
};
