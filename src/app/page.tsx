'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  Kanban,
  ListTodo,
  Zap,
  BarChart3,
  Search,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { DEMO_ATTENDANCE, DEMO_DEPARTMENTS } from '@/lib/data/demo-data';
import { Employee, Language, Task, TaskPriority } from '@/types/task360';
import { t } from '@/lib/i18n/translations';
import { LoginView } from '@/components/task360/LoginView';
import { EmployeeDashboard } from '@/components/task360/EmployeeDashboard';
import { ManagementDashboard } from '@/components/task360/ManagementDashboard';
import { TodoistTaskList } from '@/components/task360/TodoistTaskList';
import { KanbanBoardView } from '@/components/task360/KanbanBoardView';
import { TaskDetailsDrawer } from '@/components/task360/TaskDetailsDrawer';
import { AutomationView } from '@/components/task360/AutomationView';
import { ReportsAndPerformanceView } from '@/components/task360/ReportsAndPerformanceView';
import { TaskCalendarView } from '@/components/task360/TaskCalendarView';
import { CreateTaskModal } from '@/components/task360/CreateTaskModal';
import { CreateUserModal } from '@/components/task360/CreateUserModal';
import { UserManagementView } from '@/components/task360/UserManagementView';
import { SheetMigrationView } from '@/components/task360/SheetMigrationView';

type MgmtTab =
  | 'dashboard'
  | 'list'
  | 'kanban'
  | 'calendar'
  | 'reports'
  | 'automation'
  | 'users'
  | 'migration';

export default function SmartEdgeTask360Page() {
  const [currentUser, setCurrentUser] = useState<Employee | null>(null);
  const [users, setUsers] = useState<Employee[]>([]);
  const [lang, setLang] = useState<Language>('en');
  const [dark, setDark] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [empTab, setEmpTab] = useState<'home' | 'tasks' | 'calendar' | 'profile'>('home');
  const [mgmtTab, setMgmtTab] = useState<MgmtTab>('dashboard');
  const [createOpen, setCreateOpen] = useState(false);
  const [createUserOpen, setCreateUserOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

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

  const filteredTasks = useMemo(() => {
    if (!searchQuery.trim()) return tasks;
    const q = searchQuery.toLowerCase();
    return tasks.filter(
      (t) =>
        t.taskTitle.toLowerCase().includes(q) ||
        t.taskDescription.toLowerCase().includes(q) ||
        t.priority.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q)
    );
  }, [tasks, searchQuery]);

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

  const navItems: Array<{ id: MgmtTab; label: string; icon: React.ElementType; founderOnly?: boolean }> = [
    { id: 'dashboard', label: t(lang, 'dashboard'), icon: LayoutDashboard },
    { id: 'list', label: 'Task List', icon: ListTodo },
    { id: 'kanban', label: 'Kanban Board', icon: Kanban },
    { id: 'calendar', label: t(lang, 'calendar'), icon: Calendar },
    { id: 'reports', label: 'Performance & Reports', icon: BarChart3 },
    { id: 'automation', label: 'Automation', icon: Zap, founderOnly: true },
    { id: 'users', label: 'Users', icon: Users, founderOnly: true },
    { id: 'migration', label: t(lang, 'migration'), icon: FileSpreadsheet, founderOnly: true },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090E1A] dark:text-slate-100">
      {/* Desktop Collapsible Left Sidebar (Founder & Manager) */}
      {currentUser.role !== 'Employee' && (
        <aside
          className={`hidden flex-col border-r border-slate-800 bg-[#172554] text-slate-100 transition-all duration-200 dark:bg-[#111827] md:flex ${
            sidebarCollapsed ? 'w-[68px]' : 'w-[252px]'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2 rounded-lg bg-white px-2 py-1">
                <img
                  src="/smartedge-logo.jpg"
                  alt="SmartEdge Business Solutions"
                  className="h-7 w-auto object-contain"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              title="Toggle Sidebar"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>

          <nav className="flex-1 space-y-1 p-2.5">
            {navItems
              .filter((item) => !item.founderOnly || currentUser.role === 'Founder')
              .map((item) => {
                const Icon = item.icon;
                const active = mgmtTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMgmtTab(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition ${
                      active
                        ? 'bg-[#4F46E5] text-white shadow-sm'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
          </nav>
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-8">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-[#0F172A]/95">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {currentUser.role === 'Employee' && (
                <div className="rounded-lg bg-white px-2 py-1">
                  <img
                    src="/smartedge-logo.jpg"
                    alt="SmartEdge Business Solutions"
                    className="h-8 w-auto object-contain"
                  />
                </div>
              )}
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="min-h-[36px] w-48 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 sm:w-64"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDark(!dark)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                title="Toggle Dark/Light Mode"
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
                <Globe className="h-4 w-4 text-teal-600" />
                <select
                  aria-label="Language"
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Language)}
                  className="bg-transparent text-xs font-semibold focus:outline-none"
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
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 text-xs font-bold text-teal-900 hover:bg-teal-100"
                >
                  <UserPlus className="h-4 w-4" />
                  Create User
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-bold text-white hover:bg-teal-700"
                >
                  <Plus className="h-4 w-4" />
                  Create My Task
                </button>
              )}

              <button
                type="button"
                onClick={() => setCurrentUser(null)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700"
              >
                <LogOut className="h-4 w-4" />
                {t(lang, 'signOut')}
              </button>
            </div>
          </div>
        </header>

        {banner && (
          <div className="mx-auto mt-4 w-full max-w-7xl px-4">
            <div
              className={`rounded-xl px-4 py-3 text-sm font-semibold shadow-sm ${
                banner.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
              }`}
            >
              {banner.text}
            </div>
          </div>
        )}

        <main className="mx-auto mt-6 w-full max-w-7xl px-4">
          {loading ? (
            <div className="rounded-2xl bg-white p-12 text-center text-slate-500 shadow-sm dark:bg-[#162033]">
              Loading SmartEdge Task360...
            </div>
          ) : currentUser.role === 'Employee' ? (
            <EmployeeDashboard
              user={currentUser}
              tasks={filteredTasks}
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
              calendarNode={<TaskCalendarView tasks={filteredTasks} />}
            />
          ) : mgmtTab === 'dashboard' ? (
            <ManagementDashboard
              user={currentUser}
              tasks={filteredTasks}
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
          ) : mgmtTab === 'list' ? (
            <TodoistTaskList
              tasks={filteredTasks}
              employees={users}
              departments={DEMO_DEPARTMENTS}
              attendance={DEMO_ATTENDANCE}
              onSelectTask={setSelectedTask}
              onToggleComplete={(task) =>
                patchTask(
                  task,
                  { status: task.status === 'Completed' ? 'In Progress' : 'Completed' },
                  'Task status updated'
                )
              }
            />
          ) : mgmtTab === 'kanban' ? (
            <KanbanBoardView
              tasks={filteredTasks}
              employees={users}
              onSelectTask={setSelectedTask}
              onMoveTask={(task, nextStatus) =>
                patchTask(task, { status: nextStatus }, `Moved to ${nextStatus}`)
              }
            />
          ) : mgmtTab === 'calendar' ? (
            <TaskCalendarView tasks={filteredTasks} />
          ) : mgmtTab === 'reports' ? (
            <ReportsAndPerformanceView
              tasks={filteredTasks}
              employees={users}
              attendance={DEMO_ATTENDANCE}
            />
          ) : mgmtTab === 'automation' ? (
            <AutomationView />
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
      </div>

      {/* Employee Bottom Navigation */}
      {currentUser.role === 'Employee' && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-[#0F172A]">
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
                    active ? 'text-teal-700 dark:text-teal-400' : 'text-slate-500'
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

      <TaskDetailsDrawer
        task={selectedTask}
        employees={users}
        currentUser={currentUser}
        onClose={() => setSelectedTask(null)}
        onUpdateTask={patchTask}
      />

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
