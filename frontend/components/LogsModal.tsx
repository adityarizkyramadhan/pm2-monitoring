'use client';

import { useEffect, useState } from 'react';
import { X, RefreshCw, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { ProcessInfo } from '@/lib/types';

interface Props {
  process: ProcessInfo;
  onClose: () => void;
}

export default function LogsModal({ process, onClose }: Props) {
  const [out, setOut] = useState<string[]>([]);
  const [err, setErr] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'out' | 'err'>('out');

  async function load() {
    setLoading(true);
    try {
      const r = await api.get<{ out: string[]; err: string[] }>(`/api/process/${process.pm_id}/logs?lines=300`);
      setOut(r.data?.out || []);
      setErr(r.data?.err || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [process.pm_id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const lines = tab === 'out' ? out : err;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="card w-full max-w-4xl flex flex-col max-h-[80vh]" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 flex items-center gap-3 border-b border-border">
          <div>
            <div className="font-semibold">{process.name}</div>
            <div className="text-xs text-fg-muted">id {process.pm_id} · {process.mode} · {process.status}</div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="flex rounded-md overflow-hidden border border-border text-xs">
              <button className={`px-2.5 py-1 ${tab === 'out' ? 'bg-brand text-brand-fg' : 'hover:bg-surface-muted'}`} onClick={() => setTab('out')}>stdout</button>
              <button className={`px-2.5 py-1 ${tab === 'err' ? 'bg-brand text-brand-fg' : 'hover:bg-surface-muted'}`} onClick={() => setTab('err')}>stderr</button>
            </div>
            <button className="btn-ghost !p-1.5" onClick={load} title="Refresh">
              {loading ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
            </button>
            <button className="btn-ghost !p-1.5" onClick={onClose} title="Close"><X className="size-4" /></button>
          </div>
        </div>
        <pre className="flex-1 overflow-auto p-3 text-xs font-mono bg-surface text-fg-muted whitespace-pre">
{lines.length ? lines.join('\n') : (loading ? 'Loading…' : '(empty)')}
        </pre>
      </div>
    </div>
  );
}
