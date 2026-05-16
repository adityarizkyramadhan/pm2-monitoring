'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, KeyRound } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (next.length < 8) return toast.error('Use at least 8 characters');
    if (next !== confirm) return toast.error('Passwords do not match');
    setBusy(true);
    try {
      await api.post('/api/auth/change-password', { currentPassword: current, newPassword: next });
      toast.success('Password updated');
      await refresh();
      router.replace('/dashboard');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-md">
        <div className="mb-4">
          <div className="text-xl font-semibold">Change password</div>
          {user?.must_change_password && (
            <div className="text-sm text-amber-500 mt-1">You are using a default password — please change it now.</div>
          )}
        </div>
        <form onSubmit={onSubmit} className="card p-5 space-y-3">
          <div>
            <label className="text-xs uppercase tracking-wide text-fg-muted">Current password</label>
            <input className="input mt-1" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-fg-muted">New password</label>
            <input className="input mt-1" type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-fg-muted">Confirm new password</label>
            <input className="input mt-1" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} />
          </div>
          <button className="btn-primary w-full" disabled={busy} type="submit">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
            Update password
          </button>
        </form>
      </div>
    </AppShell>
  );
}
