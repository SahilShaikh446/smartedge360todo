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
  LogOut,
  UserPlus,
  Plus,
  Users,
} from 'lucide-react';
import {
  DEMO_ATTENDANCE,
  DEMO_DEPARTMENTS,
} from '@/lib/data/demo-data';
import { Employee, Language, Task, TaskPriority } from '@/types/task360';
import { t } from '@/lib/i18n/translations';
import { LoginView } from '@/components/task360/LoginView';
import { EmployeeDashboard } from '@/components/task360/EmployeeDashboard';
import { ManagementDashboard } from '@/components/task360/ManagementDashboard';
import { TaskCalendarView } from '@/components/task360/TaskCalendarView';
import { CreateTaskModal } from '@/components/task360/CreateTaskModal';
import { CreateUserModal } from '@/components/task360/CreateUserModal';
import { UserManagementView } from '@/components/task360/UserManagementView';
import { SheetMigrationView } from '@/components/task360/SheetMigrationView';

export default function SmartEdgeTask360Page() {
  const [currentUser, setCurrentUser] = useState<Employee | null>(null);
  const [users, setUsers] = useState<Employee[]>([]);
  const [lang, setLang] = useState<Language>('en');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [empTab, setEmpTab] = useState<'home' | 'tasks' | 'calendar' | 'profile'>('home');
  const [mgmtTab, setMgmtTab] = useState<'dashboard' | 'calendar' | 'users' | 'migration'>('dashboard');
  const [createOpen, setCreateOpen] = useState(false);
  const [createUserOpen, setCreateUserOpen] = useState(false);

  const loadUsers = useCallback(async () => {
    const res = await fetch('/api/users?includeInactive=true');
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users ?? []);
    }
  }, []);

  const loadTasks = useCallback(async () => {
    if (!currentUser) return;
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
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      loadUsers();
      loadTasks();
    }
  }, [currentUser, loadUsers, loadTasks]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  if (!currentUser) {
    return <LoginView onLogin={(u) => setCurrentUser(u)} />;
  }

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
    const finalAssignees =
      currentUser.role === 'Employee' ? [currentUser.employeeId] : payload.assignedEmployeeIds;

    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        assignedEmployeeIds: finalAssignees,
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
              <p className="text-[11px] font-medium text-teal-700">
                {currentUser.role}: {currentUser.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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

            {currentUser.role !== 'Employee' ? (
              <button
                type="button"
                onClick={() => setCreateUserOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 text-xs font-bold text-teal-900 hover:bg-teal-100"
              >
                <UserPlus className="h-4 w-4" />
                Create User
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-bold text-white hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" />
                Create My Task
              </button>
            )}

            <button
              type="button"
              onClick={() => setCurrentUser(null)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" />
              {t(lang, 'signOut')}
            </button>
          </div>
        </div>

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
              <>
                <button
                  type="button"
                  onClick={() => setMgmtTab('users')}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-sm font-semibold ${
                    mgmtTab === 'users'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  Users
                </button>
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
              </>
            )}
          </div>
        )}
      </header>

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
                task.approvalRequired
                  ? 'Submitted! Manager & Master Admin notified by email.'
                  : 'Task Completed! Master Admin notified by email.'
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
            employees={users}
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
        ) : mgmtTab === 'users' ? (
          <UserManagementView
            users={users}
            actorId={currentUser.employeeId}
            onUpdated={async (msg) => {
              await loadUsers();
              showToast('success', msg);
            }}
          />
        ) : (
          <SheetMigrationView employees={users} onImportTasks={handleImportTasks} />
        )}
      </main>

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
        employees={currentUser.role === 'Employee' ? [currentUser] : users}
        departments={DEMO_DEPARTMENTS}
        onCreate={handleCreateTask}
      />

      <CreateUserModal
        open={createUserOpen}
        onClose={() => setCreateUserOpen(false)}
        departments={DEMO_DEPARTMENTS}
        actorId={currentUser.employeeId}
        onCreated={async () => {
          await loadUsers();
          showToast('success', 'New user created! They can now log in.');
        }}
      />
    </div>
  );
}
