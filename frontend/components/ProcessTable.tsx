'use client';

import { useMemo, useState } from 'react';
import {
  ArrowDownUp, ArrowDown, ArrowUp, Search, Activity, Cpu, MemoryStick, Clock,
  RotateCcw, RefreshCw, Square, Trash2, FileText, Loader2,
} from 'lucide-react';
import clsx from 'clsx';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAuth, can } from '@/hooks/useAuth';
import type { ProcessInfo } from '@/lib/types';
import { formatUptime, statusColor } from '@/lib/format';
import LogsModal from './LogsModal';

type SortKey = 'name' | 'status' | 'cpu' | 'memory' | 'uptime' | 'restarts';
type SortDir = 'asc' | 'desc';

interface Props {
  processes: ProcessInfo[];
}

export default function ProcessTable({ processes }: Props) {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'name', dir: 'asc' });
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [logsFor, setLogsFor] = useState<ProcessInfo | null>(null);

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const filtered = ql
      ? processes.filter((p) => p.name.toLowerCase().includes(ql) || String(p.pm_id).includes(ql))
      : processes;
    const dir = sort.dir === 'asc' ? 1 : -1;
    const sorted = [...filtered].sort((a, b) => {
      const av = a[sort.key] as number | string;
      const bv = b[sort.key] as number | string;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
    return sorted;
  }, [processes, q, sort]);

  function toggleSort(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sort.key !== k) return <ArrowDownUp className="size-3 opacity-40" />;
    return sort.dir === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />;
  }

  async function act(p: ProcessInfo, action: 'restart' | 'reload' | 'stop' | 'delete') {
    if (action === 'delete' && !confirm(`Delete process "${p.name}"? This removes it from PM2.`)) return;
    setPendingId(p.pm_id);
    try {
      await api.post(`/api/process/${p.pm_id}/${action}`);
      toast.success(`Process ${action}ed: ${p.name}`);
    } catch (err: any) {
      toast.error(err.message || `Failed to ${action} ${p.name}`);
    } finally {
      setPendingId(null);
    }
  }

  const canRestart = can(user, ['superadmin', 'operator']);
  const canDelete  = can(user, ['superadmin']);

  return (
    <div className="card overflow-hidden">
      <div className="p-3 flex items-center gap-3 border-b border-border">
        <div className="relative flex-1 max-w-xs">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted pointer-events-none" />
          <input className="input pl-9" placeholder="Search by name or id" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="text-xs text-fg-muted ml-auto">{rows.length} of {processes.length}</div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-surface-muted text-fg-muted">
            <tr>
              <Th>ID</Th>
              <Th onClick={() => toggleSort('name')}>Name <SortIcon k="name" /></Th>
              <Th onClick={() => toggleSort('status')}>Status <SortIcon k="status" /></Th>
              <Th onClick={() => toggleSort('cpu')}><Cpu className="size-3" /> CPU <SortIcon k="cpu" /></Th>
              <Th onClick={() => toggleSort('memory')}><MemoryStick className="size-3" /> Mem <SortIcon k="memory" /></Th>
              <Th onClick={() => toggleSort('uptime')}><Clock className="size-3" /> Uptime <SortIcon k="uptime" /></Th>
              <Th onClick={() => toggleSort('restarts')}><Activity className="size-3" /> Restarts <SortIcon k="restarts" /></Th>
              <Th>Mode</Th>
              <Th>PID</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={10} className="text-center py-10 text-fg-muted">
                {processes.length === 0 ? 'No PM2 processes detected on the host.' : 'No matches.'}
              </td></tr>
            )}
            {rows.map((p) => {
              const busy = pendingId === p.pm_id;
              return (
                <tr key={p.pm_id} className="border-t border-border hover:bg-surface-muted/40">
                  <td className="px-3 py-2 font-mono text-xs">{p.pm_id}</td>
                  <td className="px-3 py-2 font-medium">{p.name}</td>
                  <td className="px-3 py-2"><span className={`badge ${statusColor(p.status)}`}>{p.status}</span></td>
                  <td className="px-3 py-2 tabular-nums">{p.cpu.toFixed(1)}%</td>
                  <td className="px-3 py-2 tabular-nums">{p.memory} MB</td>
                  <td className="px-3 py-2">{formatUptime(p.uptime)}</td>
                  <td className="px-3 py-2 tabular-nums">{p.restarts}</td>
                  <td className="px-3 py-2 text-fg-muted">{p.mode}{p.mode === 'cluster' ? ` ×${p.instances}` : ''}</td>
                  <td className="px-3 py-2 font-mono text-xs text-fg-muted">{p.pid || '—'}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-end gap-1">
                      <ActionBtn onClick={() => setLogsFor(p)} title="View logs" icon={FileText} />
                      <ActionBtn onClick={() => act(p, 'restart')} disabled={!canRestart || busy} busy={busy} title="Restart" icon={RotateCcw} />
                      <ActionBtn onClick={() => act(p, 'reload')}  disabled={!canRestart || busy} busy={busy} title="Reload"  icon={RefreshCw} />
                      <ActionBtn onClick={() => act(p, 'stop')}    disabled={!canDelete || busy}  busy={busy} title="Stop"    icon={Square} />
                      <ActionBtn onClick={() => act(p, 'delete')}  disabled={!canDelete || busy}  busy={busy} title="Delete"  icon={Trash2} danger />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {logsFor && <LogsModal process={logsFor} onClose={() => setLogsFor(null)} />}
    </div>
  );
}

function Th({ children, onClick, className }: { children: React.ReactNode; onClick?: () => void; className?: string }) {
  return (
    <th className={clsx('px-3 py-2 text-left font-medium', onClick && 'cursor-pointer select-none', className)} onClick={onClick}>
      <span className="inline-flex items-center gap-1">{children}</span>
    </th>
  );
}

function ActionBtn({ icon: Icon, onClick, disabled, title, busy, danger }: {
  icon: any; onClick: () => void; disabled?: boolean; title: string; busy?: boolean; danger?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        'p-1.5 rounded-md border border-transparent transition',
        danger ? 'text-red-500 hover:bg-red-500/10' : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
        'disabled:opacity-30 disabled:cursor-not-allowed'
      )}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
    </button>
  );
}
