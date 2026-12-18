import { Department, Employee, TaskPriority } from '@/types/task360';

export interface ParsedNaturalTask {
  taskTitle: string;
  priority: TaskPriority;
  assignedEmployeeIds: string[];
  departmentId?: string;
  deadline: string;
  frequency?: 'Daily' | 'Weekly' | 'Monthly';
}

/**
 * Deterministic Natural Language Task Parser (no paid AI required).
 * Example: "Assign daily enquiry report to reception every weekday at 6 PM, high priority"
 */
export function parseNaturalLanguageTask(
  input: string,
  employees: Employee[],
  departments: Department[]
): ParsedNaturalTask {
  const lower = input.toLowerCase();

  let priority: TaskPriority = 'Medium';
  if (/\b(urgent|critical|p1|asap)\b/.test(lower)) priority = 'Critical';
  else if (/\b(high|p2|important)\b/.test(lower)) priority = 'High';
  else if (/\b(low|p4)\b/.test(lower)) priority = 'Low';

  let frequency: ParsedNaturalTask['frequency'];
  if (/\b(daily|every day|every weekday)\b/.test(lower)) frequency = 'Daily';
  else if (/\b(weekly|every week)\b/.test(lower)) frequency = 'Weekly';
  else if (/\b(monthly|every month)\b/.test(lower)) frequency = 'Monthly';

  // Match employee by first name or full name
  const matchedEmp = employees.find(
    (e) =>
      e.active &&
      (lower.includes(e.name.toLowerCase()) ||
        lower.includes(e.name.split(' ')[0].toLowerCase()))
  );

  // Match department
  const matchedDept = departments.find((d) =>
    lower.includes(d.name.split(' ')[0].toLowerCase())
  );

  // Parse time like "6 pm" or "10:30 am"
  const deadlineDate = new Date();
  if (/\btomorrow\b/.test(lower)) {
    deadlineDate.setDate(deadlineDate.getDate() + 1);
  }
  const timeMatch = lower.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/);
  if (timeMatch) {
    let hour = Number(timeMatch[1]);
    const min = Number(timeMatch[2] ?? 0);
    if (timeMatch[3] === 'pm' && hour < 12) hour += 12;
    if (timeMatch[3] === 'am' && hour === 12) hour = 0;
    deadlineDate.setHours(hour, min, 0, 0);
  } else {
    deadlineDate.setHours(18, 0, 0, 0);
  }

  const cleanTitle = input
    .replace(/\b(assign|urgent|critical|high priority|medium priority|low priority|every weekday|daily|weekly|monthly|tomorrow)\b/gi, '')
    .replace(/at \d{1,2}(?::\d{2})?\s*(am|pm)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    taskTitle: cleanTitle || input.trim(),
    priority,
    assignedEmployeeIds: matchedEmp ? [matchedEmp.employeeId] : [],
    departmentId: matchedDept?.departmentId ?? matchedEmp?.departmentId,
    deadline: deadlineDate.toISOString(),
    frequency,
  };
}
