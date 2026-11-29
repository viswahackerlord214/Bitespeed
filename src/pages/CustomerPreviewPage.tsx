import React, { useMemo, useState } from 'react';
import { useData } from '@/context/DataContext';
import { Badge, getStatusVariant } from '@/components/ui/Badge';
import { getCustomerProgress } from '@/lib/riskEngine';
import { Eye, CheckCircle2, Clock, MessageSquare } from 'lucide-react';

export const CustomerPreviewPage: React.FC = () => {
  const { db } = useData();
  const activeCustomers = useMemo(
    () => db.customers.filter((c) => !c.archived),
    [db.customers]
  );

  const [selectedId, setSelectedId] = useState<string>(activeCustomers[0]?.id || '');

  const customer = useMemo(
    () => activeCustomers.find((c) => c.id === selectedId) || activeCustomers[0] || null,
    [activeCustomers, selectedId]
  );

  if (!customer) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-400">
        No customers available to preview. Add or import a customer first.
      </div>
    );
  }

  const milestones = db.milestones.filter((m) => m.customer_id === customer.id);
  const progress = getCustomerProgress(milestones);
  const communications = db.communications.filter((c) => c.customer_id === customer.id);

  return (
    <div className="space-y-4">
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-amber-700" />
          <span>
            <strong>Customer View Preview:</strong> This is a read-only preview of what{' '}
            <strong>{customer.name}</strong> would see. Internal notes, escalations, and other
            customers are hidden.
          </span>
        </div>
        <select
          value={customer.id}
          onChange={(e) => setSelectedId(e.target.value)}
          className="text-xs border border-amber-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
        >
          {activeCustomers.map((c) => (
            <option key={c.id} value={c.id}>
              Preview as: {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Customer-Facing Portal Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-4xl mx-auto space-y-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="text-xs font-medium text-indigo-600">BiteSpeed Onboarding Portal</div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">Welcome, {customer.name}</h2>
            <p className="text-xs text-slate-500 mt-1">
              Current Stage: <strong>{customer.onboarding_stage}</strong> • Dedicated Lead:{' '}
              <strong>{customer.assigned_owner || 'Assigned Soon'}</strong>
            </p>
          </div>
          <Badge variant={getStatusVariant(customer.onboarding_status)}>
            {customer.onboarding_status}
          </Badge>
        </div>

        {/* Progress */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-700">Your Onboarding Progress</span>
            <span className="text-slate-500">
              {progress.percentage !== null
                ? `${progress.completed} of ${progress.total} milestones completed (${progress.percentage}%)`
                : 'Milestones being finalized'}
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all"
              style={{ width: `${progress.percentage ?? 0}%` }}
            />
          </div>
        </div>

        {/* Next Step */}
        {customer.next_action && (
          <div className="p-3.5 rounded-lg bg-indigo-50 border border-indigo-100 text-xs">
            <div className="font-semibold text-indigo-900">Next Recommended Step</div>
            <div className="text-indigo-800 mt-0.5">{customer.next_action}</div>
          </div>
        )}

        {/* Milestones */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Onboarding Milestones
          </h3>
          {milestones.length === 0 ? (
            <p className="text-xs text-slate-400">No milestones scheduled yet.</p>
          ) : (
            <div className="space-y-2">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-slate-200 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    {m.status === 'Completed' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Clock className="w-4 h-4 text-slate-400" />
                    )}
                    <div>
                      <div className="font-medium text-slate-800">{m.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Target Date: {m.due_date || 'TBD'}
                      </div>
                    </div>
                  </div>
                  <Badge variant={getStatusVariant(m.status)}>{m.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Updates */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5" />
            Recent Updates
          </h3>
          {communications.length === 0 ? (
            <p className="text-xs text-slate-400">No updates posted yet.</p>
          ) : (
            <div className="space-y-2">
              {communications.map((c) => (
                <div key={c.id} className="p-3 rounded-lg bg-slate-50 text-xs">
                  <div className="text-[11px] text-slate-400">
                    {c.channel} • {c.communication_date.slice(0, 10)}
                  </div>
                  <div className="text-slate-700 mt-0.5">{c.summary}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
