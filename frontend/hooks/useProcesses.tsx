'use client';

import { useEffect, useState } from 'react';
import { getSocket } from '@/lib/socket';
import { api } from '@/lib/api';
import type { ProcessInfo } from '@/lib/types';

export function useProcesses() {
  const [processes, setProcesses] = useState<ProcessInfo[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    api.get<ProcessInfo[]>('/api/processes')
      .then((r) => { if (mounted && r.data) setProcesses(r.data); })
      .catch((e) => mounted && setError(e.message));

    const s = getSocket();
    const onConnect    = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onUpdate     = (procs: ProcessInfo[]) => setProcesses(procs);
    const onError      = (e: { message: string }) => setError(e?.message || 'pm2 error');

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('processes:update', onUpdate);
    s.on('processes:error', onError);
    if (s.connected) setConnected(true);

    return () => {
      mounted = false;
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('processes:update', onUpdate);
      s.off('processes:error', onError);
    };
  }, []);

  return { processes, connected, error };
}
