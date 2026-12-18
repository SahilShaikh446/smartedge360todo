import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { StaleUpdateError, taskRepository } from '@/lib/sheets/repository';
import { findUserById, listUsers } from '@/lib/auth/user-store';
import { canTransitionTask, canViewTask } from '@/lib/domain/task-rules';
import { sendTaskSubmittedEmail } from '@/lib/mail/zoho-mailer';

const updateSchema = z.object({
  actorId: z.string().min(1),
  expectedVersion: z.number().int().positive(),
  status: z
    .enum([
      'Assigned',
      'In Progress',
      'Submitted',
      'Manager Review',
      'Completed',
      'Blocked',
      'Cancelled',
      'Reopened',
    ])
    .optional(),
  progress: z.number().min(0).max(100).optional(),
  delayReason: z.string().max(1000).optional(),
  extensionStatus: z.enum(['None', 'Requested', 'Approved', 'Rejected']).optional(),
  assignedEmployeeId: z.string().optional(),
  deadline: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await context.params;
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid update payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { actorId, expectedVersion, ...patch } = parsed.data;
    const actor = findUserById(actorId);
    if (!actor || !actor.active) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const existing = await taskRepository.getTaskById(taskId);
    if (!existing) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    if (!canViewTask(actor, existing)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (patch.status && !canTransitionTask(existing.status, patch.status, actor.role)) {
      return NextResponse.json(
        { error: `Invalid transition from ${existing.status} to ${patch.status}` },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const enrichedPatch: Record<string, unknown> = { ...patch };
    if (patch.status === 'In Progress' && !existing.actualStartTimestamp) {
      enrichedPatch.actualStartTimestamp = now;
    }
    if (patch.status === 'Submitted' || patch.status === 'Manager Review') {
      enrichedPatch.submissionTimestamp = now;
    }
    if (patch.status === 'Completed') {
      enrichedPatch.approvalTimestamp = now;
      enrichedPatch.completionTimestamp = now;
      enrichedPatch.progress = 100;
    }

    const updated = await taskRepository.updateTask(taskId, enrichedPatch, expectedVersion);

    // Notify Master Admin (and Manager if approval is required) when an employee submits/completes a task
    if (
      actor.role === 'Employee' &&
      (patch.status === 'Manager Review' || patch.status === 'Submitted' || patch.status === 'Completed')
    ) {
      const founders = listUsers().filter((u) => u.role === 'Founder').map((u) => u.email);
      const manager = existing.reportingManager ? findUserById(existing.reportingManager) : undefined;
      const needsApproval = patch.status === 'Manager Review' || patch.status === 'Submitted';
      const toEmails = needsApproval && manager ? [...founders, manager.email] : founders;
      await sendTaskSubmittedEmail({
        toEmails,
        employeeName: actor.name,
        taskTitle: existing.taskTitle,
        needsApproval,
      }).catch(() => {});
    }

    return NextResponse.json({ task: updated });
  } catch (err) {
    if (err instanceof StaleUpdateError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed' },
      { status: 500 }
    );
  }
}
