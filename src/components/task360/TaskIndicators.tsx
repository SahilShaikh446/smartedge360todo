'use client';

import React from 'react';
import { AlertTriangle, Flag, Clock, CheckCircle2 } from 'lucide-react';
import { TaskPriority, TaskStatus } from '@/types/task360';

export function PriorityIndicator({ priority }: { priority: TaskPriority }) {
  const map: Record<TaskPriority, { label: string; cls: string; icon: React.ReactNode }> = {
    Critical: {
      label: 'P1 Critical',
      cls: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5] dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
    },
    High: {
      label: 'P2 High',
      cls: 'bg-[#FFF7ED] text-[#C2410C] border-[#FDBA74] dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
      icon: <Flag className="h-3.5 w-3.5" />,
    },
    Medium: {
      label: 'P3 Medium',
      cls: 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
      icon: <Flag className="h-3.5 w-3.5" />,
    },
    Low: {
      label: 'P4 Low',
      cls: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
      icon: <Flag className="h-3.5 w-3.5" />,
    },
  };

  const item = map[priority];
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${item.cls}`}>
      {item.icon}
      {item.label}
    </span>
  );
}

export function StatusIndicator({ status }: { status: TaskStatus }) {
  const map: Record<TaskStatus, string> = {
    Assigned: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    'In Progress': 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
    Blocked: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
    Submitted: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
    'Manager Review': 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
    Reopened: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    Completed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    Cancelled: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  };

  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${map[status]}`}>
      {status === 'Completed' && <CheckCircle2 className="h-3.5 w-3.5" />}
      {status === 'Assigned' ? 'Not Started' : status}
    </span>
  );
}

export function DeadlineIndicator({
  deadline,
  overdue,
}: {
  deadline: string;
  overdue: boolean;
}) {
  const d = new Date(deadline);
  const formatted = d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

  if (overdue) {
    const diffHrs = Math.max(1, Math.round((Date.now() - d.getTime()) / 3_600_000));
    const duration = diffHrs >= 24 ? `${Math.floor(diffHrs / 24)}d overdue` : `${diffHrs}h overdue`;
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC2626] dark:text-[#F87171]">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>Overdue ({duration}) • {formatted}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
      <Clock className="h-3.5 w-3.5 text-slate-400" />
      <span>{formatted}</span>
    </span>
  );
}
