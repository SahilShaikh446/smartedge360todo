'use client';

import React, { useState } from 'react';
import { Zap, Clock, CheckCircle2 } from 'lucide-react';
import { AutomationRule } from '@/types/task360';

const INITIAL_RULES: AutomationRule[] = [
  {
    id: 'rule-1',
    name: 'New Task Assigned',
    trigger: 'On task creation / assignment',
    recipient: 'Assigned Employee',
    channel: 'Email & In-App',
    enabled: true,
    lastExecutedAt: 'Active (Zoho SMTP)',
  },
  {
    id: 'rule-2',
    name: 'Daily Morning Summary (8:00 AM IST)',
    trigger: 'Start of working day (Asia/Kolkata)',
    recipient: 'All Active Employees',
    channel: 'Email',
    enabled: true,
    lastExecutedAt: 'Scheduled via Apps Script',
  },
  {
    id: 'rule-3',
    name: 'Task Submitted / Approval Needed',
    trigger: 'On employee submission',
    recipient: 'Manager & Master Admin',
    channel: 'Email & In-App',
    enabled: true,
    lastExecutedAt: 'Active (Zoho SMTP)',
  },
  {
    id: 'rule-4',
    name: 'Overdue Escalation (2 Working Hours)',
    trigger: 'Deadline missed by 2h',
    recipient: 'Reporting Manager',
    channel: 'Email & In-App',
    enabled: true,
  },
  {
    id: 'rule-5',
    name: 'Nightly Google Drive Backup (11:30 PM IST)',
    trigger: 'Daily schedule (Asia/Kolkata)',
    recipient: 'Backup Drive Folder',
    channel: 'In-App',
    enabled: true,
    lastExecutedAt: 'Scheduled via Apps Script',
  },
];

export function AutomationView() {
  const [rules, setRules] = useState<AutomationRule[]>(INITIAL_RULES);

  const toggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Zap className="h-6 w-6 text-teal-600" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Automation Engine (Asia/Kolkata)
            </h2>
            <p className="text-sm text-slate-600">
              Manage email reminders, escalations, and nightly Google Drive backups.
            </p>
          </div>
        </div>

        <div className="mt-5 divide-y divide-slate-100">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4"
            >
              <div>
                <p className="font-semibold text-slate-900">{rule.name}</p>
                <p className="text-xs text-slate-500">
                  Trigger: {rule.trigger} • Recipient: {rule.recipient} • Channel: {rule.channel}
                </p>
                {rule.lastExecutedAt && (
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-teal-700">
                    <Clock className="h-3 w-3" /> {rule.lastExecutedAt}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => toggleRule(rule.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-xs font-bold transition ${
                  rule.enabled
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {rule.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
