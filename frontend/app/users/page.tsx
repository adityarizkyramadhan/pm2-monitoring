'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, KeyRound, Trash2, Loader2, ShieldCheck, ShieldOff } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { roleColor } from '@/lib/format';
import type { Role, User } from '@/lib/types';

const ROLES: Role[] = ['superadmin', 'operator', 'viewer'];

export default function UsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ username: '', password: '', role: 'viewer' as Role });

  async function reload() {
    setLoading(true);
    try {
      const r = await api.get<User[]>('/api/users');
      setUsers(r.data || []);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { reload(); }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/api/users', draft);
      toast.success(`Created ${draft.username}`);
      setDraft({ username: '', password: '', role: 'viewer' });
      reload();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setCreating(false);
    }
  }

  async function updateRole(id: number, role: Role) {
    try {
      await api.patch(`/api/users/${id}`, { role });
      toast.success('Role updated');
      reload();
    } catch (e: any) { toast.error(e.message); }
  }

  async function toggleEnabled(u: User) {
    try {
      await api.patch(`/api/users/${u.id}`, { enabled: !u.enabled });
      reload();
    } catch (e: any) { toast.error(e.message); }
  }

  async function resetPassword(id: number) {
    const pw = prompt('New password (min 6 chars):');
    if (!pw) return;
    try {
      await api.post(`/api/users/${id}/reset-password`, { password: pw });
      toast.success('Password reset');
    } catch (e: any) { toast.error(e.message); }
  }

  async function removeUser(u: User) {
    if (!confirm(`Delete user "${u.username}"?`)) return;
    try {
      await api.del(`/api/users/${u.id}`);
      toast.success('User deleted');
      reload();
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xl font-semibold">User management</div>
          <div className="text-sm text-fg-muted">Superadmins manage accounts and roles here.</div>
        </div>
      </div>

      <form onSubmit={onCreate} className="card p-4 mb-5 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-1">
          <label className="text-xs uppercase tracking-wide text-fg-muted">Username</label>
          <input className="input mt-1" value={draft.username} onChange={(e) => setDraft({ ...draft, username: e.target.value })} required minLength={3} />
        </div>
        <div className="md:col-span-1">
          <label className="text-xs uppercase tracking-wide text-fg-muted">Password</label>
          <input className="input mt-1" type="password" value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} required minLength={6} />
        </div>
        <div className="md:col-span-1">
          <label className="text-xs uppercase tracking-wide text-fg-muted">Role</label>
          <select className="input mt-1" value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value as Role })}>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="md:col-span-1 flex items-end">
          <button className="btn-primary w-full" disabled={creating} type="submit">
            {creating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            Add user
          </button>
        </div>
      </form>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-surface-muted text-fg-muted">
              <tr>
                <th className="px-3 py-2 text-left font-medium">User</th>
                <th className="px-3 py-2 text-left font-medium">Role</th>
                <th className="px-3 py-2 text-left font-medium">Status</th>
                <th className="px-3 py-2 text-left font-medium">Created</th>
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={5} className="text-center py-8 text-fg-muted">Loading…</td></tr>}
              {!loading && users.length === 0 && <tr><td colSpan={5} className="text-center py-8 text-fg-muted">No users.</td></tr>}
              {users.map((u) => {
                const isSelf = u.id === user?.id;
                return (
                  <tr key={u.id} className="border-t border-border hover:bg-surface-muted/40">
                    <td className="px-3 py-2 font-medium">{u.username}{isSelf && <span className="ml-2 text-xs text-fg-muted">(you)</span>}</td>
                    <td className="px-3 py-2">
                      <select
                        className={`badge ${roleColor(u.role)} bg-transparent border-none focus:outline-none`}
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) => updateRole(u.id, e.target.value as Role)}
                      >
                        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      {u.enabled
                        ? <span className="badge bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30">enabled</span>
                        : <span className="badge bg-zinc-500/15 text-zinc-400 ring-1 ring-zinc-500/30">disabled</span>}
                      {u.must_change_password && <span className="ml-2 badge bg-amber-500/15 text-amber-500 ring-1 ring-amber-500/30">must change password</span>}
                    </td>
                    <td className="px-3 py-2 text-fg-muted">{u.created_at ? new Date(u.created_at).toLocaleString() : '—'}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end gap-1">
                        <button title={u.enabled ? 'Disable' : 'Enable'} onClick={() => toggleEnabled(u)} disabled={isSelf} className="p-1.5 rounded-md hover:bg-surface-muted text-fg-muted hover:text-fg disabled:opacity-30">
                          {u.enabled ? <ShieldOff className="size-4" /> : <ShieldCheck className="size-4" />}
                        </button>
                        <button title="Reset password" onClick={() => resetPassword(u.id)} className="p-1.5 rounded-md hover:bg-surface-muted text-fg-muted hover:text-fg">
                          <KeyRound className="size-4" />
                        </button>
                        <button title="Delete" onClick={() => removeUser(u)} disabled={isSelf} className="p-1.5 rounded-md hover:bg-red-500/10 text-red-500 disabled:opacity-30">
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
