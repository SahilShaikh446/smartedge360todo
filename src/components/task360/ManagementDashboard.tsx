'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Users,
  ClipboardList,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldAlert,
  Check,
  X,
  Plus,
} from 'lucide-react';
import { AttendanceRecord, Department, Employee, Language, Task } from '@/types/task360';
import { isTaskOverdue } from '@/lib/domain/task-rules';
import { t } from '@/lib/i18n/translations';

interface ManagementDashboardProps {
  user: Employee;
  tasks: Task[];
  employees: Employee[];
  departments: Department[];
  attendance: AttendanceRecord[];
  lang: Language;
  onOpenCreate: () => void;
  onApproveTask: (task: Task) => Promise<void>;
  onRejectTask: (task: Task, reason: string) => Promise<void>;
}

export function ManagementDashboard({
  user,
  tasks,
  employees,
  departments,
  attendance,
  lang,
  onOpenCreate,
  onApproveTask,
  onRejectTask,
}: ManagementDashboardProps) {
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const staffCount = employees.filter((e) => e.active && e.role === 'Employee').length;
  const completedCount = tasks.filter((x) => x.status === 'Completed').length;
  const overdueTasks = tasks.filter((x) => isTaskOverdue(x, attendance));
  const awaitingApproval = tasks.filter(
    (x) => x.status === 'Manager Review' || x.status === 'Submitted'
  );
  const criticalTasks = tasks.filter(
    (x) => x.priority === 'Critical' && x.status !== 'Completed'
  );
  const onTimeRate =
    tasks.length > 0
      ? Math.round(((tasks.length - overdueTasks.length) / tasks.length) * 100)
      : 100;

  const deptChartData = useMemo(() => {
    return departments.map((d) => {
      const deptTasks = tasks.filter((x) => x.departmentId === d.departmentId);
      const done = deptTasks.filter((x) => x.status === 'Completed').length;
      const pending = deptTasks.length - done;
      return {
        name: d.name.split(' ')[0],
        Completed: done,
        Pending: pending,
      };
    });
  }, [departments, tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((x) => {
      if (deptFilter !== 'ALL' && x.departmentId !== deptFilter) return false;
      if (priorityFilter !== 'ALL' && x.priority !== priorityFilter) return false;
      if (statusFilter !== 'ALL' && x.status !== statusFilter) return false;
      return true;
    });
  }, [tasks, deptFilter, priorityFilter, statusFilter]);

  const getEmpName = (id: string) =>
    employees.find((e) => e.employeeId === id)?.name ?? 'Unassigned';
  const getDeptName = (id: string) =>
    departments.find((d) => d.departmentId === id)?.name ?? id;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user.role === 'Founder' ? 'Hospital Operations Overview' : 'Department Manager Console'}
          </h1>
          <p className="text-sm text-slate-600">
            Real-time accountability across Reception, Telecalling, Social Media & Optical Sales
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreate}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-base font-bold text-white shadow-sm hover:bg-teal-700"
        >
          <Plus className="h-5 w-5" />
          {t(lang, 'createTask')}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <KpiCard icon={<Users className="h-5 w-5 text-teal-600" />} label={t(lang, 'totalEmployees')} value={staffCount} />
        <KpiCard icon={<ClipboardList className="h-5 w-5 text-slate-700" />} label={t(lang, 'totalTasks')} value={tasks.length} />
        <KpiCard icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />} label={t(lang, 'completed')} value={completedCount} />
        <KpiCard icon={<AlertTriangle className="h-5 w-5 text-red-600" />} label={t(lang, 'overdue')} value={overdueTasks.length} highlight={overdueTasks.length > 0} />
        <KpiCard icon={<Clock className="h-5 w-5 text-amber-600" />} label={t(lang, 'awaitingApproval')} value={awaitingApproval.length} />
        <KpiCard icon={<ShieldAlert className="h-5 w-5 text-teal-700" />} label={t(lang, 'onTimeRate')} value={`${onTimeRate}%`} />
      </div>

      {/* Department Performance Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="mb-4 text-base font-bold text-slate-900">Department-wise Completion</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="Completed" fill="#0D9488" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Pending" fill="#94A3B8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Critical & Attention Needed */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-base font-bold text-slate-900">
            {t(lang, 'criticalTasks')} ({criticalTasks.length})
          </h2>
          <div className="space-y-3">
            {criticalTasks.length === 0 ? (
              <p className="text-sm text-slate-500">No open critical tasks.</p>
            ) : (
              criticalTasks.map((ct) => (
                <div key={ct.taskId} className="rounded-xl border border-red-100 bg-red-50/60 p-3">
                  <p className="text-sm font-bold text-slate-900">{ct.taskTitle}</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {getEmpName(ct.assignedEmployeeId)} • {ct.status}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Familiar Spreadsheet-Style Task List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">All Hospital Tasks</h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.departmentId} value={d.departmentId}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="ALL">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="ALL">All Statuses</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Manager Review">Manager Review</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
                <th className="p-3">Task</th>
                <th className="p-3">Employee</th>
                <th className="p-3">Department</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Deadline</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.map((task) => {
                const overdue = isTaskOverdue(task, attendance);
                return (
                  <tr key={task.taskId} className="hover:bg-slate-50/70">
                    <td className="p-3 font-semibold text-slate-900">
                      {task.taskTitle}
                      {overdue && (
                        <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-700">
                          OVERDUE
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-700">{getEmpName(task.assignedEmployeeId)}</td>
                    <td className="p-3 text-slate-600">{getDeptName(task.departmentId)}</td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          task.priority === 'Critical'
                            ? 'bg-red-100 text-red-800'
                            : task.priority === 'High'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-teal-50 text-teal-800'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600">
                      {new Date(task.deadline).toLocaleString('en-IN', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="p-3 font-medium text-slate-800">{task.status}</td>
                    <td className="p-3">
                      {(task.status === 'Manager Review' || task.status === 'Submitted') && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => onApproveTask(task)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {t(lang, 'approve')}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectTask(task, 'Please review and resubmit')}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-700"
                          >
                            <X className="h-3.5 w-3.5" />
                            {t(lang, 'reject')}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm ${
        highlight ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        {icon}
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
