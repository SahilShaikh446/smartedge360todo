'use client';

import React from 'react';
import { CheckCircle2, Circle, AlertTriangle, ListChecks } from 'lucide-react';
import { AttendanceRecord, Department, Employee, Task } from '@/types/task360';
import { isTaskOverdue } from '@/lib/domain/task-rules';
import {
  PriorityIndicator,
  StatusIndicator,
  DeadlineIndicator,
} from '@/components/task360/TaskIndicators';

interface TodoistTaskListProps {
  tasks: Task[];
  employees: Employee[];
  departments: Department[];
  attendance: AttendanceRecord[];
  onSelectTask: (task: Task) => void;
  onToggleComplete: (task: Task) => Promise<void>;
}

const PRIORITY_BADGE: Record<Task['priority'], { label: string; cls: string }> = {
  Critical: { label: 'P1 Urgent', cls: 'bg-red-100 text-red-700 border-red-200' },
  High: { label: 'P2 High', cls: 'bg-orange-100 text-orange-700 border-orange-200' },
  Medium: { label: 'P3 Medium', cls: 'bg-blue-100 text-blue-700 border-blue-200' },
  Low: { label: 'P4 Low', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export function TodoistTaskList({
  tasks,
  employees,
  departments,
  attendance,
  onSelectTask,
  onToggleComplete,
}: TodoistTaskListProps) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const tmr = new Date();
  tmr.setDate(tmr.getDate() + 1);
  const tomorrowStr = tmr.toISOString().slice(0, 10);

  const groups: Array<{ title: string; items: Task[]; accent?: string }> = [
    {
      title: 'Overdue',
      accent: 'text-red-600',
      items: tasks.filter((t) => isTaskOverdue(t, attendance)),
    },
    {
      title: 'Today',
      items: tasks.filter(
        (t) =>
          !isTaskOverdue(t, attendance) &&
          t.status !== 'Completed' &&
          t.deadline.slice(0, 10) === todayStr
      ),
    },
    {
      title: 'Tomorrow',
      items: tasks.filter(
        (t) =>
          !isTaskOverdue(t, attendance) &&
          t.status !== 'Completed' &&
          t.deadline.slice(0, 10) === tomorrowStr
      ),
    },
    {
      title: 'Upcoming',
      items: tasks.filter(
        (t) =>
          !isTaskOverdue(t, attendance) &&
          t.status !== 'Completed' &&
          t.deadline.slice(0, 10) > tomorrowStr
      ),
    },
    {
      title: 'Completed',
      items: tasks.filter((t) => t.status === 'Completed'),
    },
  ];

  const getEmp = (id: string) => employees.find((e) => e.employeeId === id);
  const getDept = (id: string) => departments.find((d) => d.departmentId === id)?.name ?? '';

  return (
    <div className="space-y-6">
      {groups.map(
        (group) =>
          group.items.length > 0 && (
            <div key={group.title} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className={`mb-3 flex items-center gap-2 text-sm font-bold ${group.accent ?? 'text-slate-900'}`}>
                {group.title === 'Overdue' && <AlertTriangle className="h-4 w-4" />}
                <span>{group.title}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                  {group.items.length}
                </span>
              </h3>
              <div className="divide-y divide-slate-100">
                {group.items.map((task) => {
                  const emp = getEmp(task.assignedEmployeeId);
                  const overdue = isTaskOverdue(task, attendance);
                  const done = task.status === 'Completed';
                  const isP1 = !done && task.priority === 'Critical';
                  const subDone = task.subtasks?.filter((s) => s.completed).length ?? 0;
                  const subTotal = task.subtasks?.length ?? 0;

                  return (
                    <div
                      key={task.taskId}
                      className={`flex items-center justify-between gap-3 rounded-lg px-3 py-3 transition ${
                        isP1
                          ? 'border-l-4 border-l-[#B91C1C] bg-[#FEF2F2]/70 dark:bg-red-950/20'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(task)}
                          className="mt-0.5 text-teal-600 hover:text-teal-700"
                          title="Toggle complete"
                        >
                          {done ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectTask(task)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p
                            className={`truncate text-[15px] font-semibold ${
                              done ? 'text-slate-400 line-through' : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {task.taskTitle}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <PriorityIndicator priority={task.priority} />
                            <span>{getDept(task.departmentId)}</span>
                            <DeadlineIndicator deadline={task.deadline} overdue={overdue} />
                            {subTotal > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <ListChecks className="h-3 w-3" />
                                {subDone}/{subTotal}
                              </span>
                            )}
                          </div>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusIndicator status={task.status} />
                        {emp && (
                          <div
                            title={emp.name}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#4F46E5] text-xs font-bold text-white"
                          >
                            {emp.name.charAt(0)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
      )}
    </div>
  );
}
