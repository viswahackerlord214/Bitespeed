import React, { useState } from 'react';
import { Customer } from '@/types/database';
import { useData } from '@/context/DataContext';
import { Modal } from '@/components/ui/Modal';
import { Badge, getStatusVariant } from '@/components/ui/Badge';
import { evaluateCustomerRisk, getCustomerProgress } from '@/lib/riskEngine';
import { CheckCircle2, Clock, AlertTriangle, MessageSquare, FileText } from 'lucide-react';

export const CustomerDetailModal: React.FC<{
  customer: Customer | null;
  onClose: () => void;
}> = ({ customer, onClose }) => {
  const { db, updateMilestone, addCommunication } = useData();
  const [commChannel, setCommChannel] = useState('WhatsApp');
  const [commSummary, setCommSummary] = useState('');

  if (!customer) return null;

  const milestones = db.milestones.filter((m) => m.customer_id === customer.id);
  const blockers = db.blockers.filter((b) => b.customer_id === customer.id);
  const communications = db.communications.filter((c) => c.customer_id === customer.id);
  const sourceRef = db.source_references.find((s) => s.id === customer.source_reference_id);
  const risk = evaluateCustomerRisk(customer, milestones, blockers);
  const progress = getCustomerProgress(milestones);

  const handleAddComm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commSummary.trim()) return;
    addCommunication({
      customer_id: customer.id,
      channel: commChannel,
      summary: commSummary.trim(),
      communication_date: new Date().toISOString(),
    });
    setCommSummary('');
  };

  return (
    <Modal
      open={Boolean(customer)}
      onClose={onClose}
      title={customer.name}
      subtitle={`${customer.segment || 'No segment'} • ${customer.industry || 'No industry'} • ${customer.location || 'No location'}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-6">
        {/* Top Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500">Stage</div>
            <div className="text-sm font-semibold text-slate-900 mt-0.5">
              {customer.onboarding_stage}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500">Status</div>
            <div className="mt-1">
              <Badge variant={getStatusVariant(customer.onboarding_status)}>
                {customer.onboarding_status}
              </Badge>
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500">Risk Classification</div>
            <div className="mt-1">
              <Badge variant={getStatusVariant(risk.riskStatus)}>{risk.riskStatus}</Badge>
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500">Owner</div>
            <div className="text-sm font-semibold text-slate-900 mt-0.5">
              {customer.assigned_owner || 'Unassigned'}
            </div>
          </div>
        </div>

        {/* Risk Reasons */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
          <div className="text-xs font-semibold text-slate-700 mb-1.5">
            Transparent Risk Evaluation
          </div>
          <ul className="list-disc list-inside text-xs text-slate-600 space-y-0.5">
            {risk.reasons.map((r, idx) => (
              <li key={idx}>{r}</li>
            ))}
          </ul>
          {customer.next_action && (
            <div className="mt-2 pt-2 border-t border-slate-200 text-xs">
              <span className="font-semibold text-slate-700">Next Action: </span>
              <span className="text-slate-600">{customer.next_action}</span>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-700">Milestone Progress</span>
            <span className="text-slate-500">
              {progress.percentage !== null
                ? `${progress.completed}/${progress.total} (${progress.percentage}%)`
                : 'No milestones'}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progress.percentage ?? 0}%` }}
            />
          </div>
        </div>

        {/* Milestones */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Milestones ({milestones.length})
          </h4>
          {milestones.length === 0 ? (
            <p className="text-xs text-slate-400">No milestones created for this customer.</p>
          ) : (
            <div className="space-y-2">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    {m.status === 'Completed' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div>
                      <div className="font-medium text-slate-800">{m.name}</div>
                      <div className="text-[11px] text-slate-500">
                        Owner: {m.owner || 'Unassigned'} • Due: {m.due_date || 'N/A'}
                      </div>
                    </div>
                  </div>
                  <select
                    value={m.status}
                    onChange={(e) =>
                      updateMilestone(m.id, { status: e.target.value as typeof m.status })
                    }
                    className="text-xs border border-slate-200 rounded px-2 py-1 bg-slate-50"
                  >
                    {['Not Started', 'In Progress', 'Blocked', 'Overdue', 'Completed'].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Blockers */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            Blockers ({blockers.length})
          </h4>
          {blockers.length === 0 ? (
            <p className="text-xs text-slate-400">No blockers logged.</p>
          ) : (
            <div className="space-y-2">
              {blockers.map((b) => (
                <div
                  key={b.id}
                  className="p-2.5 rounded-lg border border-slate-200 bg-white text-xs flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-medium text-slate-800">{b.description}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {b.category} • {b.dependency_type} • Owner: {b.owner || 'Unassigned'}
                    </div>
                  </div>
                  <Badge variant={getStatusVariant(b.status)}>{b.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Communication History */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-indigo-500" />
            Communication History ({communications.length})
          </h4>
          <form onSubmit={handleAddComm} className="flex gap-2 mb-3">
            <select
              value={commChannel}
              onChange={(e) => setCommChannel(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
            >
              <option>WhatsApp</option>
              <option>Email</option>
              <option>Call</option>
              <option>Slack</option>
            </select>
            <input
              type="text"
              value={commSummary}
              onChange={(e) => setCommSummary(e.target.value)}
              placeholder="Log a communication update..."
              className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-1.5"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
            >
              Log
            </button>
          </form>
          <div className="space-y-2 max-h-36 overflow-y-auto">
            {communications.map((c) => (
              <div key={c.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700">{c.channel}</span>
                  <span>{c.communication_date.slice(0, 10)}</span>
                </div>
                <div className="text-slate-700 mt-0.5">{c.summary}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Source Provenance */}
        {sourceRef && (
          <div className="pt-3 border-t border-slate-200 flex items-center gap-2 text-[11px] text-slate-500">
            <FileText className="w-3.5 h-3.5" />
            <span>
              Source: <strong>{sourceRef.file_name}</strong> ({sourceRef.source_type})
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
};
