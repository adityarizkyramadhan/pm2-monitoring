'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, LogIn } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    api.get<{ needsSetup: boolean }>('/api/setup/status')
      .then((r) => setNeedsSetup(!!r.data?.needsSetup))
      .catch(() => {});
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(username.trim(), password);
      if (user.must_change_password || username === 'guest') {
        toast.warning('Please change the default password');
        router.replace('/settings/password');
      } else {
        router.replace('/dashboard');
      }
    } catch (err: any) {
      toast.error(err.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center p-6">
      <div className="card w-full max-w-sm p-6">
        <div className="mb-5">
          <div className="text-2xl font-semibold">PM2 Dashboard</div>
          <div className="text-fg-muted text-sm mt-1">Sign in to monitor and control processes</div>
        </div>

        {needsSetup && (
          <div className="mb-4 p-3 rounded-md text-sm bg-amber-500/10 ring-1 ring-amber-500/30 text-amber-500">
            First run detected. After signing in with{' '}
            <code className="font-mono">guest / guest</code> you will be guided to set up your superadmin account.
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="text-xs uppercase tracking-wide text-fg-muted">Username</label>
            <input className="input mt-1" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-fg-muted">Password</label>
            <input className="input mt-1" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="btn-primary w-full mt-2" disabled={busy} type="submit">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
            Sign in
          </button>
        </form>
      </div>
    </div>
  );
}
