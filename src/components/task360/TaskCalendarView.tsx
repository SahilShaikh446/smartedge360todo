'use client';

import React from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Task } from '@/types/task360';

export function TaskCalendarView({ tasks }: { tasks: Task[] }) {
  const events = tasks.map((t) => {
    const isDone = t.status === 'Completed';
    const bg = isDone
      ? '#DCFCE7'
      : t.priority === 'Critical'
      ? '#FEE2E2'
      : t.priority === 'High'
      ? '#FFEDD5'
      : '#DBEAFE';
    const text = isDone
      ? '#166534'
      : t.priority === 'Critical'
      ? '#991B1B'
      : t.priority === 'High'
      ? '#9A3412'
      : '#1E40AF';
    const border = isDone
      ? '#86EFAC'
      : t.priority === 'Critical'
      ? '#EF4444'
      : t.priority === 'High'
      ? '#F97316'
      : '#3B82F6';

    return {
      id: t.taskId,
      title: t.taskTitle,
      start: t.startDateTime,
      end: t.deadline,
      backgroundColor: bg,
      textColor: text,
      borderColor: border,
    };
  });

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-[#1E293B]">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Schedule & Deadlines
        </h2>
        <div className="flex items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-300">
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-red-500" /> P1 Critical</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> P2 High</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> P3/P4</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Completed</span>
        </div>
      </div>
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        nowIndicator={true}
        slotMinTime="07:00:00"
        slotMaxTime="21:00:00"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'timeGridDay,timeGridWeek,dayGridMonth',
        }}
        events={events}
        height="auto"
      />
    </div>
  );
}
