import React, { useState } from 'react';
import Papa from 'papaparse';
import { useData } from '@/context/DataContext';
import { OnboardingStatus } from '@/types/database';
import { Upload, FlaskConical, Trash2, CheckCircle2, FileSpreadsheet } from 'lucide-react';

const TARGET_FIELDS = [
  { key: 'name', label: 'Customer Name *' },
  { key: 'segment', label: 'Segment' },
  { key: 'industry', label: 'Industry' },
  { key: 'location', label: 'Location' },
  { key: 'onboarding_stage', label: 'Onboarding Stage' },
  { key: 'onboarding_status', label: 'Status' },
  { key: 'assigned_owner', label: 'Assigned Owner' },
  { key: 'start_date', label: 'Start Date' },
  { key: 'expected_completion_date', label: 'Expected Completion Date' },
  { key: 'next_action', label: 'Next Action' },
];

export const SettingsPage: React.FC = () => {
  const { db, importCustomers, loadDemoData, clearAllData, persistenceMode } = useData();
  const [fileName, setFileName] = useState<string>('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [importResult, setImportResult] = useState<{
    imported: number;
    skippedDuplicates: number;
  } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setImportResult(null);

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const cols = results.meta.fields || [];
        setHeaders(cols);
        setRows(results.data);

        // Auto-map matching column names
        const autoMap: Record<string, string> = {};
        TARGET_FIELDS.forEach((tf) => {
          const match = cols.find(
            (c) =>
              c.toLowerCase().replace(/[^a-z0-9]/g, '') ===
              tf.key.toLowerCase().replace(/[^a-z0-9]/g, '')
          );
          if (match) autoMap[tf.key] = match;
        });
        setMapping(autoMap);
      },
    });
  };

  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(String(reader.result));
        const rowsSource = Array.isArray(json.source_trials)
          ? json.source_trials
          : Array.isArray(json.open_accounts)
          ? json.open_accounts
          : [];
        if (rowsSource.length === 0) return;

        const records = rowsSource.map((r: Record<string, unknown>) => ({
          name: String(r.brand_name || r.brand || r.account_id || 'Unknown'),
          segment: r.segment ? String(r.segment) : undefined,
          industry: r.brand_category ? String(r.brand_category) : undefined,
          onboarding_stage: String(r.current_stage || r.trial_status || 'In Trial'),
          onboarding_status: (r.trial_status === 'Converted'
            ? 'Completed'
            : r.trial_status === 'Stalled'
            ? 'Blocked'
            : r.risk_category === 'Red' || r.risk === 'Red'
            ? 'Delayed'
            : 'In Progress') as OnboardingStatus,
          assigned_owner: r.onboarding_manager ? String(r.onboarding_manager) : undefined,
          start_date: r.trial_start_date ? String(r.trial_start_date) : r.kickoff ? String(r.kickoff) : undefined,
          expected_completion_date: r.initial_trial_end_date
            ? String(r.initial_trial_end_date)
            : r.original_trial_end
            ? String(r.original_trial_end)
            : undefined,
          actual_completion_date: r.actual_trial_end_date ? String(r.actual_trial_end_date) : undefined,
          next_action: r.next_milestone_description ? String(r.next_milestone_description) : undefined,
          trial_converted:
            r.conversion_status === 'Converted'
              ? true
              : r.conversion_status === 'Not Converted'
              ? false
              : null,
        }));

        const res = importCustomers(records, {
          fileName: file.name,
          sourceType: 'Assignment JSON',
          description: json.metadata?.title || 'BiteSpeed Assignment Dataset',
        });
        setImportResult(res);
      } catch (err) {
        console.error('Failed to parse assignment JSON:', err);
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (!mapping.name || rows.length === 0) return;
    const records = rows
      .filter((r) => r[mapping.name]?.trim())
      .map((r) => ({
        name: r[mapping.name].trim(),
        segment: mapping.segment ? r[mapping.segment]?.trim() : undefined,
        industry: mapping.industry ? r[mapping.industry]?.trim() : undefined,
        location: mapping.location ? r[mapping.location]?.trim() : undefined,
        onboarding_stage:
          (mapping.onboarding_stage && r[mapping.onboarding_stage]?.trim()) || 'Kickoff',
        onboarding_status: ((mapping.onboarding_status && r[mapping.onboarding_status]?.trim()) ||
          'Not Started') as OnboardingStatus,
        assigned_owner: mapping.assigned_owner ? r[mapping.assigned_owner]?.trim() : undefined,
        start_date: mapping.start_date ? r[mapping.start_date]?.trim() : undefined,
        expected_completion_date: mapping.expected_completion_date
          ? r[mapping.expected_completion_date]?.trim()
          : undefined,
        next_action: mapping.next_action ? r[mapping.next_action]?.trim() : undefined,
      }));

    const res = importCustomers(records, {
      fileName,
      sourceType: 'CSV Import',
      description: `Imported via Control Tower CSV Importer`,
    });
    setImportResult(res);
    setRows([]);
    setHeaders([]);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* CSV Import */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Import Customers via CSV</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload a CSV file, map columns to Control Tower fields, and detect duplicates
              automatically.
            </p>
          </div>
          <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-xl p-6 cursor-pointer hover:bg-slate-50 transition-colors">
            <Upload className="w-6 h-6 text-slate-400 mb-2" />
            <span className="text-xs font-medium text-slate-700">
              {fileName ? `Selected: ${fileName}` : 'Upload Customer CSV'}
            </span>
            <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
          </label>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-indigo-200 bg-indigo-50/30 rounded-xl p-6 cursor-pointer hover:bg-indigo-50/60 transition-colors">
            <Upload className="w-6 h-6 text-indigo-500 mb-2" />
            <span className="text-xs font-medium text-indigo-900">
              Upload Assignment JSON
            </span>
            <span className="text-[11px] text-indigo-600 mt-0.5">
              Imports source_trials / open_accounts
            </span>
            <input type="file" accept=".json" onChange={handleJsonUpload} className="hidden" />
          </label>
        </div>

        {importResult && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>
              Imported <strong>{importResult.imported}</strong> customer(s). Skipped{' '}
              <strong>{importResult.skippedDuplicates}</strong> duplicate/empty row(s).
            </span>
          </div>
        )}

        {headers.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="text-xs font-semibold text-slate-700">
              Map CSV Columns ({rows.length} rows detected)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {TARGET_FIELDS.map((tf) => (
                <div key={tf.key} className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">{tf.label}</span>
                  <select
                    value={mapping[tf.key] || ''}
                    onChange={(e) => setMapping({ ...mapping, [tf.key]: e.target.value })}
                    className="border border-slate-200 rounded-lg px-2 py-1 bg-white w-44"
                  >
                    <option value="">-- Ignore --</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleConfirmImport}
                disabled={!mapping.name}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                Confirm Import ({rows.length} rows)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Source References */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Data Provenance & Sources</h3>
        {db.source_references.length === 0 ? (
          <p className="text-xs text-slate-400">No external datasets imported yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {db.source_references.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200"
              >
                <div>
                  <div className="font-medium text-slate-800">{s.file_name}</div>
                  <div className="text-[11px] text-slate-500">
                    {s.source_type} • {s.record_count} record(s)
                  </div>
                </div>
                <span className="text-[11px] text-slate-400">{s.imported_at.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Demo Data & Reset */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          Environment & Isolated Demo Dataset
        </h3>
        <p className="text-xs text-slate-500">
          Current Persistence Mode: <strong>{persistenceMode.toUpperCase()}</strong>. You can load
          an isolated demo dataset to test the Control Tower, or clear all records.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            onClick={loadDemoData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-medium hover:bg-amber-100"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Load Isolated Demo Data
          </button>
          <button
            onClick={clearAllData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-medium hover:bg-rose-100"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All Data
          </button>
        </div>
      </div>
    </div>
  );
};
