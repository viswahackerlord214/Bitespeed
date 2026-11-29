import React, { useMemo, useState } from 'react';
import Papa from 'papaparse';
import { useData } from '@/context/DataContext';
import { Customer, OnboardingStatus } from '@/types/database';
import { Badge, getStatusVariant } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { CustomerDetailModal } from '@/components/CustomerDetailModal';
import { calculateDaysDelayed } from '@/lib/riskEngine';
import { Plus, Search, Download, Archive, Edit2 } from 'lucide-react';

export const CustomersPage: React.FC = () => {
  const { db, addCustomer, updateCustomer, archiveCustomer } = useData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    segment: '',
    industry: '',
    location: '',
    onboarding_stage: 'Kickoff',
    onboarding_status: 'Not Started' as OnboardingStatus,
    assigned_owner: '',
    start_date: '',
    expected_completion_date: '',
    next_action: '',
  });

  const activeCustomers = useMemo(
    () => db.customers.filter((c) => !c.archived),
    [db.customers]
  );

  const filtered = useMemo(() => {
    return activeCustomers.filter((c) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.industry || '').toLowerCase().includes(q) ||
        (c.assigned_owner || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || c.onboarding_status === statusFilter;
      const matchesRisk = riskFilter === 'All' || c.risk_status === riskFilter;
      return matchesSearch && matchesStatus && matchesRisk;
    });
  }, [activeCustomers, search, statusFilter, riskFilter]);

  const openAddModal = () => {
    setEditingCustomer(null);
    setFormData({
      name: '',
      segment: '',
      industry: '',
      location: '',
      onboarding_stage: 'Kickoff',
      onboarding_status: 'Not Started',
      assigned_owner: '',
      start_date: new Date().toISOString().slice(0, 10),
      expected_completion_date: '',
      next_action: '',
    });
    setFormOpen(true);
  };

  const openEditModal = (c: Customer, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCustomer(c);
    setFormData({
      name: c.name,
      segment: c.segment || '',
      industry: c.industry || '',
      location: c.location || '',
      onboarding_stage: c.onboarding_stage,
      onboarding_status: c.onboarding_status,
      assigned_owner: c.assigned_owner || '',
      start_date: c.start_date || '',
      expected_completion_date: c.expected_completion_date || '',
      next_action: c.next_action || '',
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    if (editingCustomer) {
      updateCustomer(editingCustomer.id, formData);
    } else {
      addCustomer(formData);
    }
    setFormOpen(false);
  };

  const handleExportCsv = () => {
    const csv = Papa.unparse(
      filtered.map((c) => ({
        name: c.name,
        segment: c.segment || '',
        industry: c.industry || '',
        location: c.location || '',
        onboarding_stage: c.onboarding_stage,
        onboarding_status: c.onboarding_status,
        risk_status: c.risk_status,
        assigned_owner: c.assigned_owner || '',
        start_date: c.start_date || '',
        expected_completion_date: c.expected_completion_date || '',
        next_action: c.next_action || '',
      }))
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bitespeed_customers_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers, owners, industry..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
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
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
          >
            <option value="All">All Risk Levels</option>
            {['On Track', 'At Risk', 'Critical'].map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Customer
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-3">Stage / Plan</th>
                <th className="py-3 px-3">Owner / Next Owner</th>
                <th className="py-3 px-3">SLA & Risk</th>
                <th className="py-3 px-3">Blocker & Escalations</th>
                <th className="py-3 px-3">Customer Updates</th>
                <th className="py-3 px-3">Readiness / Conversion</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    No customers match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const delayed = calculateDaysDelayed(c);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCustomer(c)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-medium text-slate-900">
                        <div>{c.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {c.segment || '—'} • {c.industry || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        <div>{c.onboarding_stage}</div>
                        <div className="text-[11px] text-slate-400">{c.plan_stack || '—'}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        <div>{c.assigned_owner || 'Unassigned'}</div>
                        <div className="text-[11px] text-slate-400">
                          Next: {c.next_step_owner || '—'} ({c.next_step_due_date || 'No due'})
                        </div>
                      </td>
                      <td className="py-3 px-3 space-y-1">
                        <div>
                          <Badge variant={getStatusVariant(c.risk_status)}>{c.risk_status}</Badge>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          SLA: {c.sla_status || (delayed && delayed > 0 ? `${delayed}d late` : '—')}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 max-w-[180px]">
                        <div className="truncate" title={c.current_blocker || 'None'}>
                          {c.current_blocker && c.current_blocker !== 'None' ? c.current_blocker : 'None'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Escalations: {c.escalation_count ?? 0}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                        <div>Last: {c.last_customer_update || '—'}</div>
                        <div className={c.next_customer_update ? 'text-slate-500' : 'text-rose-600'}>
                          Next: {c.next_customer_update || 'Missing'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        <div>{c.readiness_status || '—'}</div>
                        <div className="text-[11px] text-slate-400">
                          {c.conversion_status || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={c.onboarding_status}
                          onChange={(e) =>
                            updateCustomer(c.id, {
                              onboarding_status: e.target.value as OnboardingStatus,
                            })
                          }
                          className="text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                        >
                          {['Not Started', 'In Progress', 'Blocked', 'Delayed', 'Completed'].map(
                            (s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                      <td className="py-3 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={(e) => openEditModal(c, e)}
                            className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => archiveCustomer(c.id)}
                            className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                            title="Archive"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCustomer ? 'Edit Customer' : 'Add Customer'}
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Customer Name *</label>
            <input
              required
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Segment</label>
              <input
                type="text"
                value={formData.segment}
                onChange={(e) => setFormData({ ...formData, segment: e.target.value })}
                placeholder="e.g. SMB, Mid-Market"
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Industry</label>
              <input
                type="text"
                value={formData.industry}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Location</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Assigned Owner</label>
              <input
                type="text"
                value={formData.assigned_owner}
                onChange={(e) => setFormData({ ...formData, assigned_owner: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Onboarding Stage</label>
              <select
                value={formData.onboarding_stage}
                onChange={(e) => setFormData({ ...formData, onboarding_stage: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
              >
                <option>Kickoff</option>
                <option>Technical Setup</option>
                <option>Integration</option>
                <option>Training</option>
                <option>Go-Live</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Status</label>
              <select
                value={formData.onboarding_status}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    onboarding_status: e.target.value as OnboardingStatus,
                  })
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
              >
                {['Not Started', 'In Progress', 'Blocked', 'Delayed', 'Completed'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Expected Completion</label>
              <input
                type="date"
                value={formData.expected_completion_date}
                onChange={(e) =>
                  setFormData({ ...formData, expected_completion_date: e.target.value })
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Next Action</label>
            <input
              type="text"
              value={formData.next_action}
              onChange={(e) => setFormData({ ...formData, next_action: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700"
            >
              {editingCustomer ? 'Save Changes' : 'Create Customer'}
            </button>
          </div>
        </form>
      </Modal>

      <CustomerDetailModal
        customer={selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
      />
    </div>
  );
};
