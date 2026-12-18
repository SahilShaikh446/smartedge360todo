'use client';

import React, { useState } from 'react';
import { Users, Save, UserCheck, UserX } from 'lucide-react';
import { Employee } from '@/types/task360';

interface UserManagementViewProps {
  users: Employee[];
  actorId: string;
  onUpdated: (msg: string) => Promise<void>;
}

export function UserManagementView({
  users,
  actorId,
  onUpdated,
}: UserManagementViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const startEdit = (u: Employee) => {
    setEditingId(u.employeeId);
    setEmail(u.email);
    setPassword('');
  };

  const saveUser = async (employeeId: string, patch: Record<string, unknown>, msg: string) => {
    setBusyId(employeeId);
    try {
      const res = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actorId, employeeId, ...patch }),
      });
      if (res.ok) {
        setEditingId(null);
        await onUpdated(msg);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2.5">
        <Users className="h-6 w-6 text-teal-600" />
        <div>
          <h2 className="text-xl font-bold text-slate-900">User Management (Master Admin)</h2>
          <p className="text-sm text-slate-600">
            Update user email, reset password, or activate/deactivate accounts.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-slate-50 text-xs font-bold uppercase text-slate-600">
              <th className="p-3">Name</th>
              <th className="p-3">Role</th>
              <th className="p-3">Email</th>
              <th className="p-3">New Password</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => {
              const isEditing = editingId === u.employeeId;
              return (
                <tr key={u.employeeId} className="hover:bg-slate-50/70">
                  <td className="p-3 font-semibold text-slate-900">{u.name}</td>
                  <td className="p-3 text-slate-600">{u.role}</td>
                  <td className="p-3">
                    {isEditing ? (
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="min-h-[38px] w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                      />
                    ) : (
                      <span className="text-slate-700">{u.email}</span>
                    )}
                  </td>
                  <td className="p-3">
                    {isEditing ? (
                      <input
                        type="text"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Leave blank to keep"
                        className="min-h-[38px] w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">••••••</span>
                    )}
                  </td>
                  <td className="p-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        u.active
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {u.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      {isEditing ? (
                        <button
                          type="button"
                          disabled={busyId === u.employeeId}
                          onClick={() =>
                            saveUser(
                              u.employeeId,
                              {
                                email,
                                ...(password.trim() ? { password: password.trim() } : {}),
                              },
                              `Updated ${u.name}`
                            )
                          }
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-teal-600 px-3 text-xs font-bold text-white hover:bg-teal-700"
                        >
                          <Save className="h-3.5 w-3.5" />
                          Save
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEdit(u)}
                          className="min-h-[36px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Edit
                        </button>
                      )}

                      {u.employeeId !== actorId && (
                        <button
                          type="button"
                          disabled={busyId === u.employeeId}
                          onClick={() =>
                            saveUser(
                              u.employeeId,
                              { active: !u.active },
                              `${u.name} marked ${!u.active ? 'Active' : 'Inactive'}`
                            )
                          }
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-3 text-xs font-bold text-white ${
                            u.active
                              ? 'bg-red-600 hover:bg-red-700'
                              : 'bg-emerald-600 hover:bg-emerald-700'
                          }`}
                        >
                          {u.active ? (
                            <>
                              <UserX className="h-3.5 w-3.5" /> Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" /> Activate
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
