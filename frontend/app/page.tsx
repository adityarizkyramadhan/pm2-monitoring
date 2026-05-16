'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';

export default function Index() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    (async () => {
      try {
        const r = await api.get<{ needsSetup: boolean }>('/api/setup/status');
        if (r.data?.needsSetup) { router.replace('/setup'); return; }
      } catch { /* ignore */ }
      router.replace(user ? '/dashboard' : '/login');
    })();
  }, [user, loading, router]);

  return (
    <div className="min-h-screen grid place-items-center">
      <div className="text-fg-muted text-sm">Loading…</div>
    </div>
  );
}
