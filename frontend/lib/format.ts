export function formatUptime(ms: number): string {
  if (!ms || ms <= 0) return '—';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${sec}s`;
  return `${sec}s`;
}

export function statusColor(status: string): string {
  const s = (status || '').toLowerCase();
  if (s === 'online') return 'bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30';
  if (s === 'stopped' || s === 'stopping') return 'bg-zinc-500/15 text-zinc-400 ring-1 ring-zinc-500/30';
  if (s === 'errored') return 'bg-red-500/15 text-red-500 ring-1 ring-red-500/30';
  return 'bg-amber-500/15 text-amber-500 ring-1 ring-amber-500/30';
}

export function roleColor(role: string): string {
  switch (role) {
    case 'superadmin': return 'bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30';
    case 'operator':   return 'bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30';
    default:           return 'bg-zinc-500/15 text-zinc-400 ring-1 ring-zinc-500/30';
  }
}
