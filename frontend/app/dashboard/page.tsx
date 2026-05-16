'use client';

import { useMemo } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import AppShell from '@/components/AppShell';
import ProcessTable from '@/components/ProcessTable';
import StatCard from '@/components/StatCard';
import { useProcesses } from '@/hooks/useProcesses';

export default function DashboardPage() {
  const { processes, connected, error } = useProcesses();

  const stats = useMemo(() => {
    const total = processes.length;
    const online = processes.filter((p) => p.status === 'online').length;
    const errored = processes.filter((p) => p.status === 'errored').length;
    const stopped = processes.filter((p) => p.status === 'stopped').length;
    const cpu = processes.reduce((s, p) => s + (p.cpu || 0), 0);
    const mem = processes.reduce((s, p) => s + (p.memory || 0), 0);
    return { total, online, errored, stopped, cpu, mem };
  }, [processes]);

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xl font-semibold">Processes</div>
          <div className="text-sm text-fg-muted">Realtime view of the PM2 daemon</div>
        </div>
        <div className={`badge ${connected ? 'bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30' : 'bg-amber-500/15 text-amber-500 ring-1 ring-amber-500/30'}`}>
          {connected ? <Wifi className="size-3" /> : <WifiOff className="size-3" />}
          {connected ? 'live' : 'reconnecting…'}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-md text-sm bg-red-500/10 ring-1 ring-red-500/30 text-red-500">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
        <StatCard label="Total" value={stats.total} />
        <StatCard label="Online" value={stats.online} accent="emerald" />
        <StatCard label="Stopped" value={stats.stopped} />
        <StatCard label="Errored" value={stats.errored} accent="red" />
        <StatCard label="CPU / Mem" value={`${stats.cpu.toFixed(0)}% · ${stats.mem.toFixed(0)} MB`} accent="sky" />
      </div>

      <ProcessTable processes={processes} />
    </AppShell>
  );
}
