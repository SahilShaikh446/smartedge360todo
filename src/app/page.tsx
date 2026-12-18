'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Home,
  CheckSquare,
  Calendar,
  User,
  LayoutDashboard,
  FileSpreadsheet,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import {
  DEMO_ATTENDANCE,
  DEMO_DEPARTMENTS,
  DEMO_EMPLOYEES,
} from '@/lib/data/demo-data';
import { Employee, Language, Task, TaskPriority } from '@/types/task360';
import { t } from '@/lib/i18n/translations';
import { EmployeeDashboard } from '@/components/task360/EmployeeDashboard';
import { ManagementDashboard } from '@/components/task360/ManagementDashboard';
import { TaskCalendarView } from '@/components/task360/TaskCalendarView';
import { CreateTaskModal } from '@/components/task360/CreateTaskModal';
import { SheetMigrationView } from '@/components/task360/SheetMigrationView';

export default function SmartEdgeTask360Page() {
  const [currentUser, setCurrentUser] = useState<Employee>(DEMO_EMPLOYEES[3]); // Default: Priya (Employee)
  const [lang, setLang] = useState<Language>('en');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Navigation state
  const [empTab, setEmpTab] = useState<'home' | 'tasks' | 'calendar' | 'profile'>('home');
  const [mgmtTab, setMgmtTab] = useState<'dashboard' | 'calendar' | 'migration'>('dashboard');
  const [createOpen, setCreateOpen] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks?actorId=${encodeURIComponent(currentUser.employeeId)}`);
      const data = await res.json();
      if (res.ok) {
        setTasks(data.tasks ?? []);
      } else {
        setBanner({ type: 'error', text: data.error || 'Failed to load tasks' });
      }
    } catch {
      setBanner({ type: 'error', text: 'Network error while loading tasks' });
    } finally {
      setLoading(false);
    }
  }, [currentUser.employeeId]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const patchTask = async (task: Task, patch: Record<string, unknown>, successMsg: string) => {
    const res = await fetch(`/api/tasks/${task.taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actorId: currentUser.employeeId,
        expectedVersion: task.recordVersion,
        ...patch,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast('error', data.error || 'Update failed');
      return;
    }
    showToast('success', successMsg);
    await loadTasks();
  };

  const handleCreateTask = async (payload: {
    taskTitle: string;
    taskDescription: string;
    departmentId: string;
    assignedEmployeeIds: string[];
    priority: TaskPriority;
    deadline: string;
    approvalRequired: boolean;
  }) => {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        actorId: currentUser.employeeId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast('error', data.error || 'Failed to create task');
      return;
    }
    showToast('success', `Assigned ${data.count} task(s) successfully`);
    await loadTasks();
  };

  const handleImportTasks = async (
    rows: Array<{
      taskTitle: string;
      assignedEmployeeId: string;
      priority: TaskPriority;
      deadline: string;
      departmentId: string;
    }>
  ) => {
    for (const row of rows) {
      await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskTitle: row.taskTitle,
          taskDescription: 'Imported from legacy Google Sheet',
          departmentId: row.departmentId,
          assignedEmployeeIds: [row.assignedEmployeeId],
          priority: row.priority,
          deadline: row.deadline,
          actorId: currentUser.employeeId,
        }),
      });
    }
    showToast('success', `Imported ${rows.length} tasks`);
    await loadTasks();
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900 sm:pb-10">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                {t(lang, 'appName')}
              </span>
              <p className="text-[11px] font-medium text-teal-700">{t(lang, 'tagline')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Language Switcher */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <Globe className="h-4 w-4 text-teal-600" />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
                <option value="mr">मराठी</option>
              </select>
            </div>

            {/* Role / Demo User Switcher */}
            <select
              aria-label="Switch Role View"
              value={currentUser.employeeId}
              onChange={(e) => {
                const found = DEMO_EMPLOYEES.find((u) => u.employeeId === e.target.value);
                if (found) setCurrentUser(found);
              }}
              className="min-h-[38px] rounded-xl border border-teal-200 bg-teal-50 px-3 text-xs font-bold text-teal-900 focus:outline-none"
            >
              {DEMO_EMPLOYEES.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.role}: {emp.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Management Navigation (Founder / Manager) */}
        {currentUser.role !== 'Employee' && (
          <div className="mx-auto flex max-w-7xl gap-2 border-t border-slate-100 px-4 py-2">
            <button
              type="button"
              onClick={() => setMgmtTab('dashboard')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-sm font-semibold ${
                mgmtTab === 'dashboard'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              {t(lang, 'dashboard')}
            </button>
            <button
              type="button"
              onClick={() => setMgmtTab('calendar')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-sm font-semibold ${
                mgmtTab === 'calendar'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Calendar className="h-4 w-4" />
              {t(lang, 'calendar')}
            </button>
            {currentUser.role === 'Founder' && (
              <button
                type="button"
                onClick={() => setMgmtTab('migration')}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-sm font-semibold ${
                  mgmtTab === 'migration'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileSpreadsheet className="h-4 w-4" />
                {t(lang, 'migration')}
              </button>
            )}
          </div>
        )}
      </header>

      {/* Status Banner */}
      {banner && (
        <div className="mx-auto mt-4 max-w-7xl px-4">
          <div
            className={`rounded-xl px-4 py-3 text-sm font-semibold shadow-sm ${
              banner.type === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {banner.text}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto mt-6 max-w-7xl px-4">
        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center text-slate-500 shadow-sm">
            Loading SmartEdge Task360...
          </div>
        ) : currentUser.role === 'Employee' ? (
          <EmployeeDashboard
            user={currentUser}
            tasks={tasks}
            attendance={DEMO_ATTENDANCE}
            lang={lang}
            activeTab={empTab}
            onStartTask={(task) =>
              patchTask(task, { status: 'In Progress', progress: 10 }, 'Task started!')
            }
            onSubmitTask={(task) =>
              patchTask(
                task,
                {
                  status: task.approvalRequired ? 'Manager Review' : 'Completed',
                  progress: task.approvalRequired ? 90 : 100,
                },
                task.approvalRequired ? 'Submitted for Manager Review!' : 'Task Completed!'
              )
            }
            onRequestExtension={(task, reason) =>
              patchTask(
                task,
                { extensionStatus: 'Requested', delayReason: reason },
                'Extension / Help request sent to Manager'
              )
            }
            calendarNode={<TaskCalendarView tasks={tasks} />}
          />
        ) : mgmtTab === 'dashboard' ? (
          <ManagementDashboard
            user={currentUser}
            tasks={tasks}
            employees={DEMO_EMPLOYEES}
            departments={DEMO_DEPARTMENTS}
            attendance={DEMO_ATTENDANCE}
            lang={lang}
            onOpenCreate={() => setCreateOpen(true)}
            onApproveTask={(task) =>
              patchTask(task, { status: 'Completed', progress: 100 }, 'Task approved!')
            }
            onRejectTask={(task, reason) =>
              patchTask(
                task,
                { status: 'In Progress', delayReason: reason },
                'Task returned to employee'
              )
            }
          />
        ) : mgmtTab === 'calendar' ? (
          <TaskCalendarView tasks={tasks} />
        ) : (
          <SheetMigrationView employees={DEMO_EMPLOYEES} onImportTasks={handleImportTasks} />
        )}
      </main>

      {/* Employee Bottom Navigation: Home | My Tasks | Calendar | Profile */}
      {currentUser.role === 'Employee' && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white shadow-lg">
          <div className="mx-auto grid max-w-md grid-cols-4">
            {(
              [
                { id: 'home', label: t(lang, 'home'), icon: Home },
                { id: 'tasks', label: t(lang, 'myTasks'), icon: CheckSquare },
                { id: 'calendar', label: t(lang, 'calendar'), icon: Calendar },
                { id: 'profile', label: t(lang, 'profile'), icon: User },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = empTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEmpTab(item.id)}
                  className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-semibold ${
                    active ? 'text-teal-700' : 'text-slate-500'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        employees={DEMO_EMPLOYEES}
        departments={DEMO_DEPARTMENTS}
        onCreate={handleCreateTask}
      />
    </div>
  );
}
