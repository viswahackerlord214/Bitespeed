import React, { useMemo, useState } from 'react';
import { useData } from '@/context/DataContext';
import { Blocker, BlockerStatus, DependencyType, Priority } from '@/types/database';
import { Badge, getStatusVariant } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { safeParseDate } from '@/lib/riskEngine';
import { differenceInDays, startOfDay } from 'date-fns';
import { Plus, AlertTriangle, CheckCircle2, ArrowUpRight } from 'lucide-react';

export const BlockersPage: React.FC = () => {
  const { db, addBlocker, updateBlocker } = useData();
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    customer_id: '',
    description: '',
    category: 'Technical',
    dependency_type: 'Internal dependency' as DependencyType,
    owner: '',
    team: 'Implementation',
    priority: 'Medium' as Priority,
    due_date: '',
    status: 'Open' as BlockerStatus,
  });

  const activeCustomers = useMemo(
    () => db.customers.filter((c) => !c.archived),
    [db.customers]
  );

  const customerMap = useMemo(() => {
    const m: Record<string, string> = {};
    activeCustomers.forEach((c) => (m[c.id] = c.name));
    return m;
  }, [activeCustomers]);

  const today = startOfDay(new Date());

  const isOverdue = (b: Blocker) => {
    if (b.status === 'Resolved') return false;
    const d = safeParseDate(b.due_date);
    return d ? differenceInDays(today, startOfDay(d)) > 0 : false;
  };

  const stats = useMemo(() => {
    const open = db.blockers.filter((b) => b.status !== 'Resolved').length;
    const critical = db.blockers.filter(
      (b) => b.status !== 'Resolved' && (b.priority === 'Critical' || b.status === 'Escalated')
    ).length;
    const overdue = db.blockers.filter(isOverdue).length;
    const resolved = db.blockers.filter((b) => b.status === 'Resolved').length;
    return { open, critical, overdue, resolved };
  }, [db.blockers]);

  const filtered = useMemo(() => {
    return db.blockers.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      return true;
    });
  }, [db.blockers, statusFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.description.trim() || !form.customer_id) return;
    addBlocker(form);
    setModalOpen(false);
    setForm({
      customer_id: activeCustomers[0]?.id || '',
      description: '',
      category: 'Technical',
      dependency_type: 'Internal dependency',
      owner: '',
      team: 'Implementation',
      priority: 'Medium',
      due_date: '',
      status: 'Open',
    });
  };

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Open Blockers</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.open}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Critical / Escalated</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{stats.critical}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Overdue Blockers</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{stats.overdue}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Resolved</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.resolved}</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
          >
            <option value="All">All Statuses</option>
            {['Open', 'In Progress', 'Escalated', 'Resolved'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => {
            setForm((f) => ({ ...f, customer_id: activeCustomers[0]?.id || '' }));
            setModalOpen(true);
          }}
          disabled={activeCustomers.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Blocker
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Blocker</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Dependency</th>
                <th className="py-3 px-3">Owner / Team</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Due Date</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No blockers recorded.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const overdue = isOverdue(b);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-slate-900">{b.description}</div>
                        <div className="text-[11px] text-slate-400">{b.category}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        {customerMap[b.customer_id] || 'Unknown'}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{b.dependency_type}</td>
                      <td className="py-3 px-3 text-slate-600">
                        <div>{b.owner || 'Unassigned'}</div>
                        <div className="text-[11px] text-slate-400">{b.team || '—'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant={getStatusVariant(b.priority)}>{b.priority}</Badge>
                      </td>
                      <td className="py-3 px-3 font-mono">
                        <span className={overdue ? 'text-rose-600 font-semibold' : 'text-slate-500'}>
                          {b.due_date || '—'}
                          {overdue && ' (Overdue)'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant={getStatusVariant(b.status)}>{b.status}</Badge>
                      </td>
                      <td className="py-3 px-3 text-right space-x-2">
                        {b.status !== 'Escalated' && b.status !== 'Resolved' && (
                          <button
                            onClick={() => updateBlocker(b.id, { status: 'Escalated' })}
                            className="inline-flex items-center gap-0.5 text-rose-600 hover:underline"
                          >
                            <ArrowUpRight className="w-3 h-3" />
                            Escalate
                          </button>
                        )}
                        {b.status !== 'Resolved' && (
                          <button
                            onClick={() => updateBlocker(b.id, { status: 'Resolved' })}
                            className="inline-flex items-center gap-0.5 text-emerald-600 hover:underline"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Resolve
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Blocker Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log New Blocker">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Customer *</label>
            <select
              required
              value={form.customer_id}
              onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
            >
              {activeCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Description *</label>
            <textarea
              required
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Dependency Type</label>
              <select
                value={form.dependency_type}
                onChange={(e) =>
                  setForm({ ...form, dependency_type: e.target.value as DependencyType })
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
              >
                <option>Internal dependency</option>
                <option>Customer dependency</option>
                <option>External dependency</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Owner</label>
              <input
                type="text"
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
              >
                {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Expected Resolution Date
            </label>
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 flex items-center gap-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Log Blocker
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
