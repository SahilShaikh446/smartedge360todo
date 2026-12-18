'use client';

import React, { useState } from 'react';
import { Employee, Task, TaskStatus } from '@/types/task360';

interface KanbanBoardViewProps {
  tasks: Task[];
  employees: Employee[];
  onMoveTask: (task: Task, nextStatus: TaskStatus) => Promise<void>;
  onSelectTask: (task: Task) => void;
}

const COLUMNS: Array<{ status: TaskStatus; label: string }> = [
  { status: 'Assigned', label: 'Not Started' },
  { status: 'In Progress', label: 'In Progress' },
  { status: 'Blocked', label: 'On Hold' },
  { status: 'Manager Review', label: 'Under Review' },
  { status: 'Completed', label: 'Completed' },
];

export function KanbanBoardView({
  tasks,
  employees,
  onMoveTask,
  onSelectTask,
}: KanbanBoardViewProps) {
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5">
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.status);
        return (
          <div
            key={col.status}
            onDragOver={(e) => e.preventDefault()}
            onDrop={async () => {
              if (draggedTask && draggedTask.status !== col.status) {
                await onMoveTask(draggedTask, col.status);
                setDraggedTask(null);
              }
            }}
            className="min-h-[320px] rounded-xl border border-slate-200 bg-slate-100/70 p-3"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                {col.label}
              </h3>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-600">
                {colTasks.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {colTasks.map((task) => {
                const emp = employees.find((e) => e.employeeId === task.assignedEmployeeId);
                return (
                  <div
                    key={task.taskId}
                    draggable
                    onDragStart={() => setDraggedTask(task)}
                    onClick={() => onSelectTask(task)}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-teal-400"
                  >
                    <p className="text-sm font-semibold text-slate-900">{task.taskTitle}</p>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                      <span>{task.priority}</span>
                      <span>{emp?.name.split(' ')[0]}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
