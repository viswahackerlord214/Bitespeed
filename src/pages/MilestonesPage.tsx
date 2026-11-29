import React, { useMemo, useState } from 'react';
import { useData } from '@/context/DataContext';
import { Milestone, MilestoneStatus, Priority } from '@/types/database';
import { Badge, getStatusVariant } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { safeParseDate } from '@/lib/riskEngine';
import { addDays, differenceInDays, format, max, min, startOfDay } from 'date-fns';
import { Plus, GanttChartSquare, Table as TableIcon, Trash2 } from 'lucide-react';

type ViewMode = 'gantt' | 'table';
type ZoomMode = 'daily' | 'weekly' | 'monthly';

const STATUS_BAR_COLOR: Record<MilestoneStatus, string> = {
  'Not Started': 'bg-slate-400',
  'In Progress': 'bg-indigo-500',
  Blocked: 'bg-rose-500',
  Overdue: 'bg-amber-500',
  Completed: 'bg-emerald-500',
};

export const MilestonesPage: React.FC = () => {
  const { db, addMilestone, updateMilestone, deleteMilestone } = useData();
  const [viewMode, setViewMode] = useState<ViewMode>('gantt');
  const [zoom, setZoom] = useState<ZoomMode>('daily');
  const [customerFilter, setCustomerFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Milestone | null>(null);

  const [form, setForm] = useState({
    customer_id: '',
    name: '',
    owner: '',
    responsible_team: 'Customer Success',
    start_date: format(new Date(), 'yyyy-MM-dd'),
    due_date: format(addDays(new Date(), 5), 'yyyy-MM-dd'),
    status: 'Not Started' as MilestoneStatus,
    priority: 'Medium' as Priority,
    notes: '',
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

  const filteredMilestones = useMemo(() => {
    return db.milestones.filter((m) => {
      if (!customerMap[m.customer_id]) return false;
      if (customerFilter !== 'All' && m.customer_id !== customerFilter) return false;
      return true;
    });
  }, [db.milestones, customerFilter, customerMap]);

  const ganttBounds = useMemo(() => {
    const validDates: Date[] = [];
    filteredMilestones.forEach((m) => {
      const s = safeParseDate(m.start_date);
      const e = safeParseDate(m.due_date);
      if (s) validDates.push(s);
      if (e) validDates.push(e);
    });
    const today = startOfDay(new Date());
    if (validDates.length === 0) {
      return { start: addDays(today, -3), end: addDays(today, 21) };
    }
    return {
      start: addDays(min([...validDates, today]), -2),
      end: addDays(max([...validDates, today]), 4),
    };
  }, [filteredMilestones]);

  const totalDays = Math.max(7, differenceInDays(ganttBounds.end, ganttBounds.start) + 1);
  const dayWidth = zoom === 'daily' ? 36 : zoom === 'weekly' ? 18 : 8;

  const openAdd = () => {
    setEditing(null);
    setForm({
      customer_id: activeCustomers[0]?.id || '',
      name: '',
      owner: '',
      responsible_team: 'Customer Success',
      start_date: format(new Date(), 'yyyy-MM-dd'),
      due_date: format(addDays(new Date(), 5), 'yyyy-MM-dd'),
      status: 'Not Started',
      priority: 'Medium',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (m: Milestone) => {
    setEditing(m);
    setForm({
      customer_id: m.customer_id,
      name: m.name,
      owner: m.owner || '',
      responsible_team: m.responsible_team || 'Customer Success',
      start_date: m.start_date || '',
      due_date: m.due_date || '',
      status: m.status,
      priority: m.priority,
      notes: m.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.customer_id) return;
    if (editing) {
      updateMilestone(editing.id, form);
    } else {
      addMilestone({ ...form, is_proposed: true });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            <button
              onClick={() => setViewMode('gantt')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${
                viewMode === 'gantt' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <GanttChartSquare className="w-3.5 h-3.5" />
              Gantt Chart
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              Table
            </button>
          </div>

          <select
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
          >
            <option value="All">All Customers</option>
            {activeCustomers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {viewMode === 'gantt' && (
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
              {(['daily', 'weekly', 'monthly'] as ZoomMode[]).map((z) => (
                <button
                  key={z}
                  onClick={() => setZoom(z)}
                  className={`px-2.5 py-1 rounded-md text-xs capitalize font-medium ${
                    zoom === z ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {z}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={openAdd}
          disabled={activeCustomers.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Milestone
        </button>
      </div>

      {filteredMilestones.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-400">
          No milestones found. Add a customer first, then create milestones to populate the Gantt
          chart.
        </div>
      ) : viewMode === 'gantt' ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <div style={{ minWidth: `${260 + totalDays * dayWidth}px` }}>
              {/* Header */}
              <div className="flex border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500">
                <div className="w-[260px] shrink-0 px-4 py-2.5 border-r border-slate-200 font-semibold text-slate-700">
                  Milestone / Customer
                </div>
                <div className="flex relative">
                  {Array.from({ length: totalDays }).map((_, i) => {
                    const d = addDays(ganttBounds.start, i);
                    const showLabel =
                      zoom === 'daily' ||
                      (zoom === 'weekly' && i % 7 === 0) ||
                      (zoom === 'monthly' && i % 14 === 0);
                    return (
                      <div
                        key={i}
                        style={{ width: `${dayWidth}px` }}
                        className="shrink-0 border-r border-slate-100 py-2.5 text-center truncate"
                      >
                        {showLabel ? format(d, 'MMM d') : ''}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rows */}
              <div className="divide-y divide-slate-100">
                {filteredMilestones.map((m) => {
                  const s = safeParseDate(m.start_date) || safeParseDate(m.due_date);
                  const e = safeParseDate(m.due_date) || s;
                  const offsetDays = s ? Math.max(0, differenceInDays(s, ganttBounds.start)) : 0;
                  const spanDays =
                    s && e ? Math.max(1, differenceInDays(e, s) + 1) : 1;

                  return (
                    <div
                      key={m.id}
                      onClick={() => openEdit(m)}
                      className="flex items-center hover:bg-slate-50/70 cursor-pointer text-xs"
                    >
                      <div className="w-[260px] shrink-0 px-4 py-2.5 border-r border-slate-200">
                        <div className="font-medium text-slate-800 truncate">{m.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {customerMap[m.customer_id]}
                        </div>
                      </div>
                      <div
                        className="relative h-10 flex items-center"
                        style={{ width: `${totalDays * dayWidth}px` }}
                      >
                        {s ? (
                          <div
                            style={{
                              left: `${offsetDays * dayWidth}px`,
                              width: `${Math.max(16, spanDays * dayWidth)}px`,
                            }}
                            className={`absolute h-6 rounded-md ${
                              STATUS_BAR_COLOR[m.status]
                            } text-white text-[10px] font-medium px-2 flex items-center justify-between shadow-sm`}
                            title={`${m.name} (${m.status})`}
                          >
                            <span className="truncate">{m.status}</span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 pl-3">No dates set</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Milestone</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Owner</th>
                <th className="py-3 px-3">Start</th>
                <th className="py-3 px-3">Due</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMilestones.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {m.name}
                    {m.is_proposed && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                        Proposed
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-600">{customerMap[m.customer_id]}</td>
                  <td className="py-3 px-3 text-slate-600">{m.owner || 'Unassigned'}</td>
                  <td className="py-3 px-3 font-mono text-slate-500">{m.start_date || '—'}</td>
                  <td className="py-3 px-3 font-mono text-slate-500">{m.due_date || '—'}</td>
                  <td className="py-3 px-3">
                    <Badge variant={getStatusVariant(m.status)}>{m.status}</Badge>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => openEdit(m)}
                      className="text-indigo-600 hover:underline mr-3"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteMilestone(m.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Milestone Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Milestone' : 'Add Milestone'}
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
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
            <label className="block font-medium text-slate-700 mb-1">Milestone Name *</label>
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2"
            />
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
              <label className="block font-medium text-slate-700 mb-1">Responsible Team</label>
              <input
                type="text"
                value={form.responsible_team}
                onChange={(e) => setForm({ ...form, responsible_team: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as MilestoneStatus })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
              >
                {['Not Started', 'In Progress', 'Blocked', 'Overdue', 'Completed'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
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
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700"
            >
              {editing ? 'Update Milestone' : 'Create Milestone'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
