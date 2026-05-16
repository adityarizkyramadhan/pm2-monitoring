'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, ShieldCheck } from 'lucide-react';
import { api, primeCsrf } from '@/lib/api';

export default function SetupPage() {
  const router = useRouter();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    primeCsrf().then(() =>
      api.get<{ needsSetup: boolean }>('/api/setup/status')
        .then((r) => { if (!r.data?.needsSetup) router.replace('/login'); })
        .catch(() => {})
        .finally(() => setChecking(false))
    );
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { toast.error('Use at least 8 characters'); return; }
    if (password !== confirm) { toast.error('Passwords do not match'); return; }
    setBusy(true);
    try {
      await api.post('/api/setup/init', { username: username.trim(), password });
      toast.success('Superadmin created — please sign in');
      router.replace('/login');
    } catch (err: any) {
      toast.error(err.message || 'Setup failed');
    } finally {
      setBusy(false);
    }
  }

  if (checking) return <div className="min-h-screen grid place-items-center text-fg-muted text-sm">Checking…</div>;

  return (
    <div className="min-h-screen grid place-items-center p-6">
      <div className="card w-full max-w-md p-6">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="size-5 text-brand" />
          <div className="text-xl font-semibold">Initial setup</div>
        </div>
        <p className="text-sm text-fg-muted mb-5">
          Create your first superadmin account. The default <code className="font-mono">guest</code> user will be removed.
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="text-xs uppercase tracking-wide text-fg-muted">Username</label>
            <input className="input mt-1" value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-fg-muted">Password</label>
            <input className="input mt-1" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-fg-muted">Confirm password</label>
            <input className="input mt-1" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} />
          </div>
          <button className="btn-primary w-full mt-2" disabled={busy} type="submit">
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            Complete setup
          </button>
        </form>
      </div>
    </div>
  );
}
