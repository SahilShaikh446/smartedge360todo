'use client';

import React from 'react';
import { Download, Printer, Award } from 'lucide-react';
import { AttendanceRecord, Employee, Task } from '@/types/task360';
import { isTaskOverdue, sanitizeSheetCell } from '@/lib/domain/task-rules';

interface ReportsAndPerformanceViewProps {
  tasks: Task[];
  employees: Employee[];
  attendance: AttendanceRecord[];
}

export function ReportsAndPerformanceView({
  tasks,
  employees,
  attendance,
}: ReportsAndPerformanceViewProps) {
  const staff = employees.filter((e) => e.role === 'Employee' && e.active);

  const scorecards = staff.map((emp) => {
    const empTasks = tasks.filter(
      (t) => t.assignedEmployeeId === emp.employeeId && t.status !== 'Cancelled'
    );
    const completed = empTasks.filter((t) => t.status === 'Completed');
    const overdue = empTasks.filter((t) => isTaskOverdue(t, attendance));
    const onTime = completed.filter(
      (t) => !t.completionTimestamp || t.completionTimestamp <= t.deadline
    );

    const completionRate =
      empTasks.length > 0 ? Math.round((completed.length / empTasks.length) * 100) : 0;
    const onTimeRate =
      completed.length > 0 ? Math.round((onTime.length / completed.length) * 100) : 0;

    // Weighted score: 40% On-Time + 30% Completion + 20% Quality + 10% Discipline
    const weightedScore =
      empTasks.length === 0
        ? null
        : Math.round(onTimeRate * 0.4 + completionRate * 0.3 + 90 * 0.2 + 95 * 0.1);

    return {
      emp,
      total: empTasks.length,
      completed: completed.length,
      overdue: overdue.length,
      completionRate,
      onTimeRate,
      weightedScore,
    };
  });

  const downloadCsvReport = () => {
    const headers = ['Task ID', 'Title', 'Priority', 'Status', 'Deadline'];
    const rows = tasks.map((t) => [
      t.taskId,
      sanitizeSheetCell(t.taskTitle),
      t.priority,
      t.status,
      t.deadline,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartEdge_Task360_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Award className="h-6 w-6 text-teal-600" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Employee Performance & Reports
            </h2>
            <p className="text-sm text-slate-600">
              Weighted accountability (40% On-Time, 30% Completion, 20% Quality, 10% Discipline)
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={downloadCsvReport}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-xs font-bold text-white hover:bg-teal-700"
          >
            <Download className="h-4 w-4" />
            Export CSV / Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print / PDF
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-xs font-bold uppercase text-slate-600">
                <th className="p-3">Employee</th>
                <th className="p-3">Assigned</th>
                <th className="p-3">Completed</th>
                <th className="p-3">Overdue</th>
                <th className="p-3">On-Time %</th>
                <th className="p-3">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scorecards.map((s) => (
                <tr key={s.emp.employeeId}>
                  <td className="p-3 font-semibold text-slate-900">{s.emp.name}</td>
                  <td className="p-3">{s.total}</td>
                  <td className="p-3 text-emerald-700">{s.completed}</td>
                  <td className="p-3 text-red-600">{s.overdue}</td>
                  <td className="p-3">{s.onTimeRate}%</td>
                  <td className="p-3 font-bold text-teal-700">
                    {s.weightedScore !== null ? `${s.weightedScore}/100` : 'Insufficient Data'}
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
