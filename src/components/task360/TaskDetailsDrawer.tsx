'use client';

import React, { useState } from 'react';
import { X, Plus, CheckSquare, Square, MessageSquare, Paperclip } from 'lucide-react';
import { Employee, Subtask, Task, TaskComment } from '@/types/task360';

interface TaskDetailsDrawerProps {
  task: Task | null;
  employees: Employee[];
  currentUser: Employee;
  onClose: () => void;
  onUpdateTask: (task: Task, patch: Record<string, unknown>, msg: string) => Promise<void>;
}

export function TaskDetailsDrawer({
  task,
  employees,
  currentUser,
  onClose,
  onUpdateTask,
}: TaskDetailsDrawerProps) {
  const [subtaskText, setSubtaskText] = useState('');
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<TaskComment[]>([]);

  if (!task) return null;

  const assignee = employees.find((e) => e.employeeId === task.assignedEmployeeId);
  const subtasks: Subtask[] = task.subtasks ?? [];

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subtaskText.trim()) return;
    const next: Subtask[] = [
      ...subtasks,
      { id: `sub-${Date.now()}`, title: subtaskText.trim(), completed: false },
    ];
    setSubtaskText('');
    await onUpdateTask(task, { subtasks: next }, 'Subtask added');
  };

  const toggleSubtask = async (id: string) => {
    const next = subtasks.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s));
    await onUpdateTask(task, { subtasks: next }, 'Subtask updated');
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setComments((prev) => [
      ...prev,
      {
        commentId: `c-${Date.now()}`,
        taskId: task.taskId,
        authorId: currentUser.employeeId,
        authorName: currentUser.name,
        message: commentText.trim(),
        timestamp: new Date().toISOString(),
      },
    ]);
    setCommentText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
            {task.status} • {task.priority}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{task.taskTitle}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {task.taskDescription || 'No description provided.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
            <div>
              <span className="text-slate-500">Assigned To</span>
              <p className="mt-0.5 font-semibold text-slate-900">{assignee?.name ?? 'Unassigned'}</p>
            </div>
            <div>
              <span className="text-slate-500">Deadline</span>
              <p className="mt-0.5 font-semibold text-slate-900">
                {new Date(task.deadline).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Subtasks */}
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate-900">Subtasks</h3>
            <div className="space-y-2">
              {subtasks.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSubtask(s.id)}
                  className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:bg-slate-50"
                >
                  {s.completed ? (
                    <CheckSquare className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Square className="h-4 w-4 text-slate-400" />
                  )}
                  <span className={s.completed ? 'text-slate-400 line-through' : 'text-slate-800'}>
                    {s.title}
                  </span>
                </button>
              ))}
            </div>
            <form onSubmit={handleAddSubtask} className="mt-2 flex gap-2">
              <input
                type="text"
                value={subtaskText}
                onChange={(e) => setSubtaskText(e.target.value)}
                placeholder="Add a subtask..."
                className="min-h-[38px] flex-1 rounded-lg border border-slate-300 px-3 text-sm"
              />
              <button
                type="submit"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </form>
          </div>

          {/* Evidence / Attachment */}
          <div>
            <h3 className="mb-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Paperclip className="h-4 w-4 text-teal-600" /> Completion Proof / Drive Link
            </h3>
            <p className="text-xs text-slate-600">
              {task.evidenceReference || 'No attachment linked yet.'}
            </p>
          </div>

          {/* Comments */}
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <MessageSquare className="h-4 w-4 text-teal-600" /> Comments
            </h3>
            <div className="space-y-2">
              {comments.map((c) => (
                <div key={c.commentId} className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="text-xs font-bold text-slate-800">{c.authorName}</p>
                  <p className="mt-0.5 text-slate-700">{c.message}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddComment} className="mt-2 flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="min-h-[38px] flex-1 rounded-lg border border-slate-300 px-3 text-sm"
              />
              <button
                type="submit"
                className="min-h-[38px] rounded-lg bg-teal-600 px-3 text-xs font-bold text-white"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
