import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createUser, findUserById, listUsers, updateUser } from '@/lib/auth/user-store';
import { DEMO_DEPARTMENTS } from '@/lib/data/demo-data';

const createUserSchema = z.object({
  actorId: z.string().min(1),
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(4).max(100),
  role: z.enum(['Manager', 'Employee']),
  departmentId: z.string().min(1),
});

export async function GET(req: NextRequest) {
  const includeInactive = req.nextUrl.searchParams.get('includeInactive') === 'true';
  return NextResponse.json({ users: listUsers(includeInactive) });
}

const updateUserSchema = z.object({
  actorId: z.string().min(1),
  employeeId: z.string().min(1),
  email: z.string().email().optional(),
  password: z.string().min(4).max(100).optional(),
  active: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid update payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { actorId, employeeId, email, password, active } = parsed.data;
    const actor = findUserById(actorId);
    if (!actor || !actor.active || actor.role !== 'Founder') {
      return NextResponse.json(
        { error: 'Forbidden: Only Master Admin can update users' },
        { status: 403 }
      );
    }

    const updated = updateUser(employeeId, { email, password, active });
    return NextResponse.json({ user: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update user' },
      { status: 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid user details', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { actorId, name, email, password, role, departmentId } = parsed.data;
    const actor = findUserById(actorId);
    if (!actor || !actor.active || actor.role === 'Employee') {
      return NextResponse.json(
        { error: 'Forbidden: Only Master Admin or Manager can create users' },
        { status: 403 }
      );
    }

    const dept = DEMO_DEPARTMENTS.find((d) => d.departmentId === departmentId);
    const created = createUser({
      name,
      email,
      password,
      role,
      departmentId,
      departmentName: dept?.name,
      managerId: actor.employeeId,
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create user' },
      { status: 400 }
    );
  }
}
