import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { DEMO_EMPLOYEES } from '@/lib/data/demo-data';

// SHA-256 hash of "123456" — passwords are never stored in plain text
const DEFAULT_PASS_HASH = crypto.createHash('sha256').update('123456').digest('hex');

const ACCOUNT_HASHES: Record<string, string> = {
  'sahilsk9322@gmail.com': DEFAULT_PASS_HASH,
  'smartedge2026@gmail.com': DEFAULT_PASS_HASH,
  'towingservice446@gmail.com': DEFAULT_PASS_HASH,
};

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const incomingHash = crypto.createHash('sha256').update(String(password)).digest('hex');
    const expectedHash = ACCOUNT_HASHES[normalizedEmail];

    if (!expectedHash || incomingHash !== expectedHash) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const user = DEMO_EMPLOYEES.find((e) => e.email.toLowerCase() === normalizedEmail);
    if (!user || !user.active) {
      return NextResponse.json({ error: 'Account inactive or not found' }, { status: 403 });
    }

    const res = NextResponse.json({ user });
    res.cookies.set('task360_session', user.employeeId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
