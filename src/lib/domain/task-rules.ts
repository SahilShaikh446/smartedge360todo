import {
  AttendanceRecord,
  Employee,
  Task,
  TaskPriority,
  TaskStatus,
} from '@/types/task360';

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

/**
 * Prevents Google Sheets formula injection by prefixing dangerous leading characters.
 */
export function sanitizeSheetCell(value: string): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

/**
 * Computes overdue status independently from task workflow status.
 * Excludes completed/cancelled tasks, approved extensions, and approved leave dates.
 */
export function isTaskOverdue(
  task: Task,
  attendance: AttendanceRecord[] = [],
  now: Date = new Date()
): boolean {
  if (
    task.status === 'Completed' ||
    task.status === 'Cancelled' ||
    task.archivedStatus
  ) {
    return false;
  }

  if (task.extensionStatus === 'Approved') {
    return false;
  }

  const deadline = new Date(task.deadline);
  if (Number.isNaN(deadline.getTime())) return false;
  if (now <= deadline) return false;

  const deadlineDate = deadline.toISOString().slice(0, 10);
  const onApprovedLeave = attendance.some(
    (a) =>
      a.employeeId === task.assignedEmployeeId &&
      a.date === deadlineDate &&
      a.status === 'Approved Leave'
  );

  return !onApprovedLeave;
}

/**
 * Sorts tasks with Critical & High priority at the top, then by nearest deadline.
 */
export function sortTasksByPriorityAndDeadline(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const pDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    if (pDiff !== 0) return pDiff;
    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  });
}

/**
 * Enforces role & department permissions for viewing a task.
 */
export function canViewTask(user: Employee, task: Task): boolean {
  if (!user.active) return false;
  if (user.role === 'Founder') return true;
  if (user.role === 'Manager') {
    return (
      task.reportingManager === user.employeeId ||
      task.departmentId === user.departmentId ||
      task.assignedEmployeeId === user.employeeId
    );
  }
  return task.assignedEmployeeId === user.employeeId;
}

/**
 * Validates allowed workflow transitions.
 */
export function canTransitionTask(
  current: TaskStatus,
  next: TaskStatus,
  role: Employee['role']
): boolean {
  if (role === 'Employee') {
    if (current === 'Assigned' && next === 'In Progress') return true;
    if (
      (current === 'In Progress' || current === 'Reopened') &&
      (next === 'Submitted' ||
        next === 'Manager Review' ||
        next === 'Completed' ||
        next === 'Blocked')
    ) {
      return true;
    }
    if (current === 'Blocked' && next === 'In Progress') return true;
    return false;
  }
  // Founder & Manager can approve, reject (return to In Progress), cancel, or reopen
  return true;
}
