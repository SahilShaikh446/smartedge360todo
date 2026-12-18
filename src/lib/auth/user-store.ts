import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { DEMO_EMPLOYEES, ORG_ID } from '@/lib/data/demo-data';
import { Employee, UserRole } from '@/types/task360';

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

const DEFAULT_HASH = hashPassword('123456');

// Server-side in-memory user store seeded with DEMO_EMPLOYEES
const users: Employee[] = [...DEMO_EMPLOYEES];
const passwordHashes = new Map<string, string>(
  DEMO_EMPLOYEES.map((e) => [e.email.toLowerCase(), DEFAULT_HASH])
);

export function listUsers(): Employee[] {
  return users.filter((u) => u.active);
}

export function findUserById(employeeId: string): Employee | undefined {
  return users.find((u) => u.employeeId === employeeId);
}

export function findUserByEmail(email: string): Employee | undefined {
  return users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
}

export function verifyUserLogin(email: string, password: string): Employee | null {
  const normalized = email.trim().toLowerCase();
  const expected = passwordHashes.get(normalized);
  if (!expected || hashPassword(password) !== expected) {
    return null;
  }
  const user = findUserByEmail(normalized);
  return user && user.active ? user : null;
}

export function createUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  departmentId: string;
  departmentName?: string;
  managerId?: string;
}): Employee {
  const normalized = input.email.trim().toLowerCase();
  if (findUserByEmail(normalized)) {
    throw new Error('A user with this email already exists');
  }
  const emp: Employee = {
    employeeId: `emp-${uuidv4().slice(0, 8)}`,
    organizationId: ORG_ID,
    name: input.name.trim(),
    email: normalized,
    phone: '',
    role: input.role,
    departmentId: input.departmentId,
    departmentName: input.departmentName || 'General',
    managerId: input.managerId,
    active: true,
    joinedAt: new Date().toISOString(),
  };
  users.push(emp);
  passwordHashes.set(normalized, hashPassword(input.password));
  return emp;
}
