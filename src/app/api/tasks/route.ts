import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { taskRepository } from '@/lib/sheets/repository';
import { ORG_ID } from '@/lib/data/demo-data';
import { findUserById, listUsers } from '@/lib/auth/user-store';
import { canViewTask } from '@/lib/domain/task-rules';
import { sendTaskAssignedEmail } from '@/lib/mail/zoho-mailer';

const createTaskSchema = z.object({
  taskTitle: z.string().min(2).max(200),
  taskDescription: z.string().max(2000).optional().default(''),
  departmentId: z.string().min(1),
  assignedEmployeeIds: z.array(z.string().min(1)).min(1),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
  deadline: z.string().min(1),
  startDateTime: z.string().optional(),
  plannedEndDate: z.string().optional(),
  approvalRequired: z.boolean().optional().default(true),
  actorId: z.string().optional().default('emp-founder-dr-mehta'),
});

export async function GET(req: NextRequest) {
  try {
    const actorId = req.nextUrl.searchParams.get('actorId') || 'emp-founder-sahil';
    const allUsers = listUsers();
    const actor = findUserById(actorId) ?? allUsers[0];

    const result = await taskRepository.listTasks(1, 200);
    const scoped = result.items.filter((task) => canViewTask(actor, task));

    return NextResponse.json({
      tasks: scoped,
      total: scoped.length,
      storageMode: taskRepository.isLiveGoogleSheets() ? 'google-sheets' : 'demo-memory',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load tasks' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid task input', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const actor = findUserById(data.actorId);
    if (!actor || !actor.active) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    // Employees can create & self-assign their own tasks, but cannot assign to others
    const isSelfAssignOnly =
      data.assignedEmployeeIds.length === 1 && data.assignedEmployeeIds[0] === actor.employeeId;
    if (actor.role === 'Employee' && !isSelfAssignOnly) {
      return NextResponse.json(
        { error: 'Forbidden: Employees can only create and self-assign their own tasks' },
        { status: 403 }
      );
    }

    const now = new Date().toISOString();
    const inputs = data.assignedEmployeeIds.map((empId) => {
      const assignee = findUserById(empId);
      return {
        organizationId: ORG_ID,
        taskTitle: data.taskTitle,
        taskDescription: data.taskDescription,
        departmentId: data.departmentId || assignee?.departmentId || 'dept-reception',
        assignedEmployeeId: empId,
        assignedBy: actor.employeeId,
        reportingManager: assignee?.managerId || actor.employeeId,
        priority: data.priority,
        startDateTime: data.startDateTime || now,
        plannedEndDate: data.plannedEndDate || data.deadline,
        deadline: data.deadline,
        status: 'Assigned' as const,
        progress: 0,
        extensionStatus: 'None' as const,
        archivedStatus: false,
        approvalRequired: data.approvalRequired,
      };
    });

    const created = await taskRepository.batchCreateTasks(inputs);

    // Send Zoho SMTP email notification to each assigned employee
    const emailResults = await Promise.allSettled(
      created.map((task) => {
        const assignee = findUserById(task.assignedEmployeeId);
        if (!assignee) return Promise.resolve({ sent: false });
        return sendTaskAssignedEmail({
          toEmail: assignee.email,
          toName: assignee.name,
          taskTitle: task.taskTitle,
          priority: task.priority,
          deadline: task.deadline,
          assignedByName: actor.name,
        });
      })
    );

    return NextResponse.json({ created, count: created.length, emailResults }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create task' },
      { status: 500 }
    );
  }
}
