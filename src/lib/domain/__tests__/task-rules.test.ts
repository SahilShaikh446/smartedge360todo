import { describe, it, expect } from 'vitest';
import {
  canTransitionTask,
  canViewTask,
  isTaskOverdue,
  sanitizeSheetCell,
  sortTasksByPriorityAndDeadline,
} from '../task-rules';
import { DEMO_EMPLOYEES, DEMO_TASKS } from '@/lib/data/demo-data';

describe('SmartEdge Task360 Domain Rules', () => {
  it('sanitizes potential Google Sheets formula injection', () => {
    expect(sanitizeSheetCell('=SUM(A1:A10)')).toBe("'=SUM(A1:A10)");
    expect(sanitizeSheetCell('+cmd|calc')).toBe("'+cmd|calc");
    expect(sanitizeSheetCell('Normal Task Title')).toBe('Normal Task Title');
  });

  it('calculates overdue status independently and excludes approved leave', () => {
    const overdueTask = DEMO_TASKS.find((t) => t.taskId === 'task-103')!;
    expect(isTaskOverdue(overdueTask, [])).toBe(true);

    const deadlineDate = new Date(overdueTask.deadline).toISOString().slice(0, 10);
    expect(
      isTaskOverdue(overdueTask, [
        {
          recordId: 'att-leave',
          employeeId: overdueTask.assignedEmployeeId,
          date: deadlineDate,
          status: 'Approved Leave',
        },
      ])
    ).toBe(false);
  });

  it('sorts Critical and High priority tasks to the top', () => {
    const sorted = sortTasksByPriorityAndDeadline(DEMO_TASKS);
    expect(sorted[0].priority).toBe('Critical');
  });

  it('enforces RBAC: employees can only view their own tasks', () => {
    const priya = DEMO_EMPLOYEES.find((e) => e.employeeId === 'emp-priya')!;
    const rahulTask = DEMO_TASKS.find((t) => t.assignedEmployeeId === 'emp-rahul')!;
    const priyaTask = DEMO_TASKS.find((t) => t.assignedEmployeeId === 'emp-priya')!;

    expect(canViewTask(priya, priyaTask)).toBe(true);
    expect(canViewTask(priya, rahulTask)).toBe(false);
  });

  it('enforces workflow transitions by role', () => {
    expect(canTransitionTask('Assigned', 'In Progress', 'Employee')).toBe(true);
    expect(canTransitionTask('Assigned', 'Completed', 'Employee')).toBe(false);
    expect(canTransitionTask('Manager Review', 'Completed', 'Manager')).toBe(true);
  });
});
