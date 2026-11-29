import React, { useMemo, useState } from 'react';
import { useData } from '@/context/DataContext';
import { MilestoneStatus, Priority, RoadmapPhase } from '@/types/database';
import { Badge, getStatusVariant } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { GanttChartSquare, List, Plus } from 'lucide-react';

const PHASES: RoadmapPhase[] = [
  'Phase 1: Days 1–7',
  'Phase 2: Days 8–14',
  'Phase 3: Days 15–21',
  'Phase 4: Days 22–30',
];

export const RoadmapPage: React.FC = () => {
  const { db, addRoadmapTask, updateRoadmapTask } = useData();
  const [view, setView] = useState<'gantt' | 'list'>('gantt');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    phase: PHASES[0],
    start_day: 1,
    end_day: 5,
    owner: 'Onboarding Lead',
    status: 'Not Started' as MilestoneStatus,
    priority: 'Medium' as Priority,
    expected_outcome: '',
  });

  const phaseProgress = useMemo(() => {
    return PHASES.map((phase) => {
      const tasks = db.roadmap_tasks.filter((t) => t.phase === phase);
      const completed = tasks.filter((t) => t.status === 'Completed').length;
      const pct = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;
      return { phase, total: tasks.length, completed, pct };
    });
  }, [db.roadmap_tasks]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    addRoadmapTask({ ...form, is_proposed: true });
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 text-xs text-indigo-900 flex items-center justify-between">
        <div>
          <strong>Proposed 30-Day Operating Plan:</strong> These activities represent the proposed
          implementation roadmap from Part 3, not already-completed BiteSpeed operations.
        </div>
      </div>

      {/* Phase Progress Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {phaseProgress.map((p) => (
          <div key={p.phase} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-800">{p.phase}</div>
            <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
              <span>
                {p.completed}/{p.total} tasks
              </span>
              <span className="font-semibold text-indigo-600">{p.pct}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-indigo-600 transition-all" style={{ width: `${p.pct}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between">
        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
          <button
            onClick={() => setView('gantt')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${
              view === 'gantt' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <GanttChartSquare className="w-3.5 h-3.5" />
            30-Day Gantt
          </button>
          <button
            onClick={() => setView('list')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${
              view === 'list' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            List View
          </button>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Roadmap Task
        </button>
      </div>

      {view === 'gantt' ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="flex border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
              <div className="w-72 shrink-0 px-4 py-2.5 border-r border-slate-200">
                Activity (Proposed)
              </div>
              <div className="flex-1 grid grid-cols-30">
                {Array.from({ length: 30 }).map((_, i) => (
                  <div
                    key={i}
                    className="border-r border-slate-100 py-2.5 text-center text-[10px]"
                  >
                    {i + 1}
                  </div>
                ))}
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {db.roadmap_tasks.map((t) => {
                const startCol = Math.max(1, Math.min(30, t.start_day));
                const span = Math.max(1, Math.min(31 - startCol, t.end_day - t.start_day + 1));
                const leftPct = ((startCol - 1) / 30) * 100;
                const widthPct = (span / 30) * 100;

                return (
                  <div key={t.id} className="flex items-center text-xs hover:bg-slate-50/70">
                    <div className="w-72 shrink-0 px-4 py-2.5 border-r border-slate-200">
                      <div className="font-medium text-slate-800 truncate">{t.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {t.phase} • {t.owner}
                      </div>
                    </div>
                    <div className="flex-1 relative h-9 flex items-center">
                      <div
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={`absolute h-5 rounded ${
                          t.status === 'Completed'
                            ? 'bg-emerald-500'
                            : t.status === 'In Progress'
                            ? 'bg-indigo-500'
                            : 'bg-slate-400'
                        } text-white text-[10px] px-2 flex items-center truncate cursor-pointer`}
                        onClick={() =>
                          updateRoadmapTask(t.id, {
                            status:
                              t.status === 'Not Started'
                                ? 'In Progress'
                                : t.status === 'In Progress'
                                ? 'Completed'
                                : 'Not Started',
                          })
                        }
                        title="Click to cycle status"
                      >
                        D{t.start_day}–D{t.end_day}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Task</th>
                <th className="py-3 px-3">Phase</th>
                <th className="py-3 px-3">Days</th>
                <th className="py-3 px-3">Owner</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.roadmap_tasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{t.title}</div>
                    <div className="text-[11px] text-slate-400">{t.expected_outcome}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{t.phase}</td>
                  <td className="py-3 px-3 font-mono text-slate-500">
                    Day {t.start_day}–{t.end_day}
                  </td>
                  <td className="py-3 px-3 text-slate-600">{t.owner}</td>
                  <td className="py-3 px-3">
                    <Badge variant={getStatusVariant(t.priority)}>{t.priority}</Badge>
                  </td>
                  <td className="py-3 px-3">
                    <select
                      value={t.status}
                      onChange={(e) =>
                        updateRoadmapTask(t.id, { status: e.target.value as MilestoneStatus })
                      }
                      className="text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                    >
                      {['Not Started', 'In Progress', 'Completed'].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Proposed Roadmap Task">
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Task Title *</label>
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Phase</label>
            <select
              value={form.phase}
              onChange={(e) => setForm({ ...form, phase: e.target.value as RoadmapPhase })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
            >
              {PHASES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Start Day (1-30)</label>
              <input
                type="number"
                min={1}
                max={30}
                value={form.start_day}
                onChange={(e) => setForm({ ...form, start_day: Number(e.target.value) })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">End Day (1-30)</label>
              <input
                type="number"
                min={1}
                max={30}
                value={form.end_day}
                onChange={(e) => setForm({ ...form, end_day: Number(e.target.value) })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>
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
            <label className="block font-medium text-slate-700 mb-1">Expected Outcome</label>
            <input
              type="text"
              value={form.expected_outcome}
              onChange={(e) => setForm({ ...form, expected_outcome: e.target.value })}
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
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700"
            >
              Add Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
