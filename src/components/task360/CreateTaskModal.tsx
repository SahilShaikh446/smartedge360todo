'use client';

import React, { useState } from 'react';
import { X, Plus, Sparkles } from 'lucide-react';
import { Department, Employee, TaskPriority } from '@/types/task360';
import { DEMO_TEMPLATES } from '@/lib/data/demo-data';

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  employees: Employee[];
  departments: Department[];
  onCreate: (payload: {
    taskTitle: string;
    taskDescription: string;
    departmentId: string;
    assignedEmployeeIds: string[];
    priority: TaskPriority;
    deadline: string;
    approvalRequired: boolean;
  }) => Promise<void>;
}

export function CreateTaskModal({
  open,
  onClose,
  employees,
  departments,
  onCreate,
}: CreateTaskModalProps) {
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [departmentId, setDepartmentId] = useState(departments[0]?.departmentId ?? '');
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [deadline, setDeadline] = useState('2026-12-18T18:00');
  React.useEffect(() => {
    setDeadline(new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString().slice(0, 16));
  }, []);
  const [approvalRequired, setApprovalRequired] = useState(true);
  const [showOptional, setShowOptional] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const staff = employees.filter((e) => e.role === 'Employee' && e.active);

  const toggleEmployee = (id: string) => {
    setSelectedEmployees((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const applyTemplate = (tplId: string) => {
    const tpl = DEMO_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setTaskTitle(tpl.name);
    setTaskDescription(tpl.description);
    setDepartmentId(tpl.departmentId);
    setPriority(tpl.priority);
    setApprovalRequired(tpl.approvalRequired);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || selectedEmployees.length === 0) return;
    setSubmitting(true);
    try {
      await onCreate({
        taskTitle: taskTitle.trim(),
        taskDescription: taskDescription.trim(),
        departmentId,
        assignedEmployeeIds: selectedEmployees,
        priority,
        deadline: new Date(deadline).toISOString(),
        approvalRequired,
      });
      setTaskTitle('');
      setTaskDescription('');
      setSelectedEmployees([]);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Create New Task</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Saved Daily Templates */}
        <div className="mt-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-teal-700">
            <Sparkles className="h-3.5 w-3.5" />
            Quick Daily Templates
          </p>
          <div className="flex flex-wrap gap-2">
            {DEMO_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.id)}
                className="min-h-[36px] rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                {tpl.name}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Task Name <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g., Confirm tomorrow's cataract OPD patients"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">
              Assign To (Select 1 or more for Bulk Assign) <span className="text-red-500">*</span>
            </label>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {staff.map((emp) => {
                const checked = selectedEmployees.includes(emp.employeeId);
                return (
                  <button
                    key={emp.employeeId}
                    type="button"
                    onClick={() => toggleEmployee(emp.employeeId)}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3 py-2 text-left text-sm font-medium transition ${
                      checked
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{emp.name}</span>
                    <span className="text-xs text-slate-500">{emp.departmentName?.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Deadline <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Priority <span className="text-red-500">*</span>
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base focus:border-teal-600 focus:outline-none"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowOptional(!showOptional)}
            className="text-sm font-semibold text-teal-700 hover:underline"
          >
            {showOptional ? 'Hide optional fields' : '+ Show optional fields (Description, Department, Approval)'}
          </button>

          {showOptional && (
            <div className="space-y-4 rounded-xl bg-slate-50 p-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700">Department</label>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  {departments.map((d) => (
                    <option key={d.departmentId} value={d.departmentId}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">Instructions</label>
                <textarea
                  rows={2}
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={approvalRequired}
                  onChange={(e) => setApprovalRequired(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600"
                />
                Require Manager Approval before completion
              </label>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || selectedEmployees.length === 0}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-base font-bold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              <Plus className="h-5 w-5" />
              {submitting ? 'Assigning...' : 'Assign Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
