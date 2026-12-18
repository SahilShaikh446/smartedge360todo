'use client';

import React, { useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { Employee, TaskPriority } from '@/types/task360';

interface SheetMigrationViewProps {
  employees: Employee[];
  onImportTasks: (
    rows: Array<{
      taskTitle: string;
      assignedEmployeeId: string;
      priority: TaskPriority;
      deadline: string;
      departmentId: string;
    }>
  ) => Promise<void>;
}

const SAMPLE_CSV = `Task Name,Staff Name,Priority,Due Date
Verify morning OPD tokens,Priya Sharma,High,2026-12-18 10:00
Call 15 post-op patients,Rahul Patil,Critical,2026-12-18 14:00
Post eye camp banner,Sneha Joshi,Medium,2026-12-19 17:00
Verify morning OPD tokens,Priya Sharma,High,2026-12-18 10:00`;

export function SheetMigrationView({ employees, onImportTasks }: SheetMigrationViewProps) {
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  const lines = csvText
    .trim()
    .split('\n')
    .map((l) => l.split(',').map((c) => c.trim()));
  const headers = lines[0] ?? [];
  const dataRows = lines.slice(1);

  const seen = new Set<string>();
  const parsed = dataRows.map((cols, idx) => {
    const title = cols[0] ?? '';
    const staffName = cols[1] ?? '';
    const priority = (cols[2] as TaskPriority) || 'Medium';
    const due = cols[3] ?? '';
    const emp = employees.find(
      (e) => e.name.toLowerCase() === staffName.toLowerCase()
    );
    const dedupKey = `${title.toLowerCase()}|${staffName.toLowerCase()}|${due}`;
    const isDuplicate = seen.has(dedupKey);
    seen.add(dedupKey);

    const errors: string[] = [];
    if (!title) errors.push('Missing task name');
    if (!emp) errors.push(`Employee "${staffName}" not found`);
    if (isDuplicate) errors.push('Duplicate row detected');

    return {
      rowNum: idx + 2,
      title,
      staffName,
      emp,
      priority: ['Critical', 'High', 'Medium', 'Low'].includes(priority)
        ? priority
        : ('Medium' as TaskPriority),
      due,
      errors,
    };
  });

  const validRows = parsed.filter((r) => r.errors.length === 0 && r.emp);

  const handleImport = async () => {
    if (validRows.length === 0) return;
    await onImportTasks(
      validRows.map((r) => ({
        taskTitle: r.title,
        assignedEmployeeId: r.emp!.employeeId,
        priority: r.priority,
        deadline: new Date(r.due || Date.now() + 86400000).toISOString(),
        departmentId: r.emp!.departmentId,
      }))
    );
    setImportedCount(validRows.length);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <FileSpreadsheet className="h-6 w-6 text-teal-600" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Google Sheets Migration (Read-Only Import)
            </h2>
            <p className="text-sm text-slate-600">
              Paste or upload existing hospital task sheet rows. Original spreadsheets are never modified or deleted.
            </p>
          </div>
        </div>

        <textarea
          rows={5}
          value={csvText}
          onChange={(e) => {
            setCsvText(e.target.value);
            setImportedCount(null);
          }}
          className="mt-4 w-full rounded-xl border border-slate-300 p-3 font-mono text-xs focus:border-teal-600 focus:outline-none"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-600">
            Detected columns: <span className="font-semibold">{headers.join(' | ')}</span>
          </div>
          <button
            type="button"
            disabled={validRows.length === 0}
            onClick={handleImport}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            Import {validRows.length} Valid Tasks
          </button>
        </div>

        {importedCount !== null && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="h-5 w-5" />
            Successfully imported {importedCount} tasks into SmartEdge Task360!
          </div>
        )}
      </div>

      {/* Preview & Error Report */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-base font-bold text-slate-900">
          Import Preview & Validation Report
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-xs font-bold uppercase text-slate-600">
                <th className="p-2.5">Row</th>
                <th className="p-2.5">Task Name</th>
                <th className="p-2.5">Matched Employee</th>
                <th className="p-2.5">Priority</th>
                <th className="p-2.5">Validation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {parsed.map((r) => (
                <tr key={r.rowNum}>
                  <td className="p-2.5 text-slate-500">#{r.rowNum}</td>
                  <td className="p-2.5 font-medium text-slate-900">{r.title}</td>
                  <td className="p-2.5 text-slate-700">{r.emp?.name ?? r.staffName}</td>
                  <td className="p-2.5">{r.priority}</td>
                  <td className="p-2.5">
                    {r.errors.length === 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" /> Ready
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                        <AlertCircle className="h-4 w-4" /> {r.errors.join(', ')}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
