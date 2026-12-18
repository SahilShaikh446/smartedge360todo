'use client';

import React, { useState } from 'react';
import { ShieldCheck, LogIn } from 'lucide-react';
import { Employee } from '@/types/task360';

export function LoginView({ onLogin }: { onLogin: (user: Employee) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid email or password');
        return;
      }
      onLogin(data.user);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">SmartEdge Task360</h1>
            <p className="text-xs font-medium text-teal-700">Hospital Operations & Accountability</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700">Email / Username</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sahilsk9322@gmail.com"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base focus:border-teal-600 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-base font-bold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <LogIn className="h-5 w-5" />
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
          <p className="font-bold text-slate-800">Quick Login (Password: 123456):</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[
              { label: 'Master Admin', email: 'sahilsk9322@gmail.com' },
              { label: 'Manager', email: 'smartedge2026@gmail.com' },
              { label: 'User', email: 'towingservice446@gmail.com' },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword('123456');
                }}
                className="rounded-lg border border-teal-200 bg-white px-2.5 py-1 font-semibold text-teal-800 hover:bg-teal-50"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
