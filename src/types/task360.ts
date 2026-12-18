export type UserRole = 'Founder' | 'Manager' | 'Employee';

export type TaskPriority = 'Critical' | 'High' | 'Medium' | 'Low';

export type TaskStatus =
  | 'Assigned'
  | 'In Progress'
  | 'Submitted'
  | 'Manager Review'
  | 'Completed'
  | 'Blocked'
  | 'Cancelled'
  | 'Reopened';

export type ExtensionStatus = 'None' | 'Requested' | 'Approved' | 'Rejected';

export type Language = 'en' | 'hi' | 'mr';

export interface Employee {
  employeeId: string;
  organizationId: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  departmentId: string;
  departmentName?: string;
  managerId?: string;
  active: boolean;
  joinedAt: string;
}

export interface Department {
  departmentId: string;
  organizationId: string;
  name: string;
  managerId: string;
  description: string;
}

export interface Task {
  taskId: string;
  organizationId: string;
  taskTitle: string;
  taskDescription: string;
  departmentId: string;
  assignedEmployeeId: string;
  assignedBy: string;
  reportingManager: string;
  priority: TaskPriority;
  startDateTime: string;
  plannedEndDate: string;
  deadline: string;
  actualStartTimestamp?: string;
  submissionTimestamp?: string;
  approvalTimestamp?: string;
  completionTimestamp?: string;
  status: TaskStatus;
  progress: number; // 0 - 100
  recurrenceId?: string;
  evidenceReference?: string; // Google Drive file ID or URL
  delayReason?: string;
  extensionStatus: ExtensionStatus;
  createdTimestamp: string;
  updatedTimestamp: string;
  recordVersion: number;
  archivedStatus: boolean;
  approvalRequired?: boolean;
  labels?: string[];
  projectId?: string;
  reminderAt?: string;
  subtasks?: Subtask[];
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskComment {
  commentId: string;
  taskId: string;
  authorId: string;
  authorName: string;
  message: string;
  timestamp: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  recipient: string;
  channel: 'Email & In-App' | 'Email' | 'In-App';
  enabled: boolean;
  lastExecutedAt?: string;
}

export interface InAppNotification {
  id: string;
  employeeId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  taskId?: string;
}

export interface RecurringTaskTemplate {
  recurrenceId: string;
  organizationId: string;
  taskTitle: string;
  taskDescription: string;
  departmentId: string;
  assignedEmployeeId: string;
  priority: TaskPriority;
  frequency: 'Daily' | 'Weekly' | 'Monthly';
  active: boolean;
  lastGeneratedAt?: string;
}

export interface AttendanceRecord {
  recordId: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  status: 'Present' | 'Approved Leave' | 'Half Day';
}

export interface ActivityLog {
  activityId: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: 'Task' | 'Employee' | 'Department' | 'Settings' | 'Migration';
  targetId: string;
  details: string;
  timestamp: string;
}

export interface TaskTemplate {
  id: string;
  name: string;
  departmentId: string;
  priority: TaskPriority;
  description: string;
  approvalRequired: boolean;
}
