'use client';

import React from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Task } from '@/types/task360';

export function TaskCalendarView({ tasks }: { tasks: Task[] }) {
  const events = tasks.map((t) => ({
    id: t.taskId,
    title: `${t.priority === 'Critical' ? '🔴 ' : ''}${t.taskTitle}`,
    start: t.startDateTime,
    end: t.deadline,
    backgroundColor:
      t.status === 'Completed'
        ? '#10B981'
        : t.priority === 'Critical'
        ? '#DC2626'
        : '#0D9488',
    borderColor: 'transparent',
  }));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek',
        }}
        events={events}
        height="auto"
      />
    </div>
  );
}
