'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import AppShell from '@/components/AppShell';
import { api } from '@/lib/api';
import type { AuditEntry } from '@/lib/types';

const ACTION_BADGE: Record<string, string> = {
  login: 'bg-emerald-500/15 text-emerald-500',
  login_failed: 'bg-red-500/15 text-red-500',
  logout: 'bg-zinc-500/15 text-zinc-400',
  restart: 'bg-sky-500/15 text-sky-400',
  reload: 'bg-sky-500/15 text-sky-400',
  stop: 'bg-amber-500/15 text-amber-500',
  delete: 'bg-red-500/15 text-red-500',
  user_create: 'bg-indigo-500/15 text-indigo-400',
  user_update: 'bg-indigo-500/15 text-indigo-400',
  user_delete: 'bg-red-500/15 text-red-500',
  user_reset_password: 'bg-indigo-500/15 text-indigo-400',
  change_password: 'bg-indigo-500/15 text-indigo-400',
  setup_init: 'bg-emerald-500/15 text-emerald-500',
};

export default function AuditPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<AuditEntry[]>('/api/audit?limit=200')
      .then((r) => setEntries(r.data || []))
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="mb-4">
        <div className="text-xl font-semibold">Audit log</div>
        <div className="text-sm text-fg-muted">Most recent 200 events.</div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-surface-muted text-fg-muted">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Timestamp</th>
                <th className="px-3 py-2 text-left font-medium">User</th>
                <th className="px-3 py-2 text-left font-medium">Action</th>
                <th className="px-3 py-2 text-left font-medium">Target</th>
                <th className="px-3 py-2 text-left font-medium">Detail</th>
                <th className="px-3 py-2 text-left font-medium">IP</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="text-center py-8 text-fg-muted">Loading…</td></tr>}
              {!loading && entries.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-fg-muted">No events.</td></tr>}
              {entries.map((e) => (
                <tr key={e.id} className="border-t border-border hover:bg-surface-muted/40">
                  <td className="px-3 py-2 font-mono text-xs text-fg-muted">{new Date(e.timestamp).toLocaleString()}</td>
                  <td className="px-3 py-2">{e.username || <span className="text-fg-muted">—</span>}</td>
                  <td className="px-3 py-2"><span className={`badge ${ACTION_BADGE[e.action] || 'bg-zinc-500/15 text-zinc-400'} ring-1 ring-current/30`}>{e.action}</span></td>
                  <td className="px-3 py-2 font-mono text-xs">{e.target || '—'}</td>
                  <td className="px-3 py-2 font-mono text-xs text-fg-muted truncate max-w-[24rem]">{e.detail ? JSON.stringify(e.detail) : '—'}</td>
                  <td className="px-3 py-2 font-mono text-xs text-fg-muted">{e.ip || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
