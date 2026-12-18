'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Play,
  Send,
  HelpCircle,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { AttendanceRecord, Employee, Language, Task } from '@/types/task360';
import { isTaskOverdue, sortTasksByPriorityAndDeadline } from '@/lib/domain/task-rules';
import { t } from '@/lib/i18n/translations';

interface EmployeeDashboardProps {
  user: Employee;
  tasks: Task[];
  attendance: AttendanceRecord[];
  lang: Language;
  activeTab: 'home' | 'tasks' | 'calendar' | 'profile';
  onStartTask: (task: Task) => Promise<void>;
  onSubmitTask: (task: Task) => Promise<void>;
  onRequestExtension: (task: Task, reason: string) => Promise<void>;
  calendarNode: React.ReactNode;
}

export function EmployeeDashboard({
  user,
  tasks,
  attendance,
  lang,
  activeTab,
  onStartTask,
  onSubmitTask,
  onRequestExtension,
  calendarNode,
}: EmployeeDashboardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [helpTask, setHelpTask] = useState<Task | null>(null);
  const [helpReason, setHelpReason] = useState('');

  const sorted = sortTasksByPriorityAndDeadline(tasks);
  const completedCount = tasks.filter((x) => x.status === 'Completed').length;
  const remainingCount = tasks.filter(
    (x) => x.status !== 'Completed' && x.status !== 'Cancelled'
  ).length;
  const progressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const handleAction = async (taskId: string, fn: () => Promise<void>) => {
    setBusyId(taskId);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  if (activeTab === 'calendar') {
    return <div className="space-y-4">{calendarNode}</div>;
  }

  if (activeTab === 'profile') {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-600 text-2xl font-bold text-white">
            {user.name.charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
            <p className="text-sm font-medium text-teal-700">{user.departmentName}</p>
            <p className="text-xs text-slate-500">{user.email} • {user.phone}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm">
          <div>
            <span className="text-slate-500">Role</span>
            <p className="font-semibold text-slate-900">{user.role}</p>
          </div>
          <div>
            <span className="text-slate-500">Account Status</span>
            <p className="font-semibold text-emerald-700">Active</p>
          </div>
        </div>
      </div>
    );
  }

  const displayedTasks =
    activeTab === 'home'
      ? sorted.filter((x) => x.status !== 'Completed' && x.status !== 'Cancelled')
      : sorted;

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-teal-900 p-6 text-white shadow-md">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-teal-200">
              {t(lang, 'welcome')}, {user.name}
            </p>
            <h1 className="text-2xl font-bold">{user.departmentName}</h1>
          </div>
          <div className="flex gap-3">
            <div className="rounded-xl bg-white/10 px-4 py-2 text-center">
              <p className="text-xs text-teal-100">{t(lang, 'todayTasks')}</p>
              <p className="text-2xl font-bold">{tasks.length}</p>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-2 text-center">
              <p className="text-xs text-teal-100">{t(lang, 'completed')}</p>
              <p className="text-2xl font-bold text-emerald-300">{completedCount}</p>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-2 text-center">
              <p className="text-xs text-teal-100">{t(lang, 'remaining')}</p>
              <p className="text-2xl font-bold text-amber-300">{remainingCount}</p>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="mb-1.5 flex justify-between text-xs font-medium text-teal-100">
            <span>{t(lang, 'progress')}</span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-teal-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Task Cards */}
      <div className="space-y-4">
        {displayedTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-teal-600" />
            <p className="text-base font-medium">{t(lang, 'noTasks')}</p>
          </div>
        ) : (
          displayedTasks.map((task) => {
            const overdue = isTaskOverdue(task, attendance);
            const isCritical = task.priority === 'Critical' || task.priority === 'High';
            return (
              <div
                key={task.taskId}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                  overdue
                    ? 'border-red-300 ring-1 ring-red-200'
                    : isCritical
                    ? 'border-amber-300'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${
                        task.priority === 'Critical'
                          ? 'bg-red-100 text-red-800'
                          : task.priority === 'High'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-teal-50 text-teal-800'
                      }`}
                    >
                      {task.priority}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {task.status}
                    </span>
                    {overdue && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {t(lang, 'overdue')}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
                    <CalendarIcon className="h-4 w-4 text-teal-600" />
                    <span>
                      {new Date(task.deadline).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 text-lg font-bold text-slate-900">{task.taskTitle}</h3>
                {task.taskDescription && (
                  <p className="mt-1 text-base text-slate-600">{task.taskDescription}</p>
                )}

                {/* Large >=44px Touch Targets */}
                <div className="mt-5 flex flex-wrap gap-3">
                  {task.status === 'Assigned' && (
                    <button
                      type="button"
                      disabled={busyId === task.taskId}
                      onClick={() => handleAction(task.taskId, () => onStartTask(task))}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50 sm:flex-none"
                    >
                      <Play className="h-5 w-5" />
                      {t(lang, 'startTask')}
                    </button>
                  )}

                  {(task.status === 'In Progress' || task.status === 'Reopened') && (
                    <button
                      type="button"
                      disabled={busyId === task.taskId}
                      onClick={() => handleAction(task.taskId, () => onSubmitTask(task))}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50 sm:flex-none"
                    >
                      <Send className="h-5 w-5" />
                      {t(lang, 'submitWork')}
                    </button>
                  )}

                  {task.status !== 'Completed' && task.status !== 'Cancelled' && (
                    <button
                      type="button"
                      onClick={() => setHelpTask(task)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <HelpCircle className="h-4 w-4 text-teal-600" />
                      {t(lang, 'requestExtension')}
                    </button>
                  )}

                  {task.status === 'Manager Review' && (
                    <span className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800">
                      <Clock className="h-4 w-4" />
                      {t(lang, 'awaitingApproval')}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Help / Extension Modal */}
      {helpTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">{t(lang, 'requestExtension')}</h3>
            <p className="mt-1 text-sm text-slate-600">{helpTask.taskTitle}</p>
            <textarea
              rows={3}
              value={helpReason}
              onChange={(e) => setHelpReason(e.target.value)}
              placeholder="Explain why you need help or extra time..."
              className="mt-4 w-full rounded-xl border border-slate-300 p-3 text-base focus:border-teal-600 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setHelpTask(null);
                  setHelpReason('');
                }}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!helpReason.trim()) return;
                  await onRequestExtension(helpTask, helpReason.trim());
                  setHelpTask(null);
                  setHelpReason('');
                }}
                className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
