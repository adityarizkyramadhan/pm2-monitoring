'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  KeyRound, Moon, Sun, LogOut, ShieldCheck, ShieldAlert, Activity,
  Wifi, WifiOff, CheckCircle2, XCircle, Server, Cpu, MemoryStick,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import PermissionsMatrix from '@/components/PermissionsMatrix';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useProcesses } from '@/hooks/useProcesses';
import { roleColor } from '@/lib/format';
import { CAPABILITIES } from '@/lib/rbac';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { connected, processes, error } = useProcesses();
  const [apiOk, setApiOk] = useState<null | boolean>(null);

  useEffect(() => {
    const base = (process.env.NEXT_PUBLIC_API_BASE || '').replace(/\/$/, '');
    fetch(`${base}/api/health`, { credentials: 'include' })
      .then((r) => setApiOk(r.ok))
      .catch(() => setApiOk(false));
  }, []);

  if (!user) return null;

  const myCaps = CAPABILITIES.filter((c) => c.roles.includes(user.role));
  const blockedCaps = CAPABILITIES.filter((c) => !c.roles.includes(user.role));

  return (
    <AppShell>
      <div className="mb-5">
        <div className="text-xl font-semibold">Account & preferences</div>
        <div className="text-sm text-fg-muted">Profile, password, role permissions, system status.</div>
      </div>

      {user.must_change_password && (
        <div className="mb-5 p-3 rounded-md text-sm bg-amber-500/10 ring-1 ring-amber-500/30 text-amber-500 flex items-center gap-2">
          <ShieldAlert className="size-4" />
          You are still using a default password.
          <Link href="/settings/password" className="ml-auto underline font-medium">Change it now</Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        {/* Profile */}
        <div className="card p-5 lg:col-span-1">
          <div className="text-xs uppercase tracking-wide text-fg-muted mb-2">Profile</div>
          <div className="text-lg font-medium">{user.username}</div>
          <div className="mt-1"><span className={`badge ${roleColor(user.role)}`}>{user.role}</span></div>
          <div className="text-xs text-fg-muted mt-3">
            User ID <span className="font-mono">{user.id}</span>
          </div>
          <div className="mt-4 flex gap-2 flex-wrap">
            <Link href="/settings/password" className="btn-ghost">
              <KeyRound className="size-4" /> Change password
            </Link>
            <button onClick={logout} className="btn-ghost text-red-500">
              <LogOut className="size-4" /> Log out
            </button>
          </div>
        </div>

        {/* Appearance */}
        <div className="card p-5 lg:col-span-1">
          <div className="text-xs uppercase tracking-wide text-fg-muted mb-2">Appearance</div>
          <div className="text-lg font-medium">Theme</div>
          <div className="text-sm text-fg-muted">
            Currently using <strong>{theme}</strong> mode. Preference is saved per browser.
          </div>
          <button onClick={toggle} className="btn-ghost mt-4">
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            Switch to {theme === 'dark' ? 'light' : 'dark'}
          </button>
        </div>

        {/* System status */}
        <div className="card p-5 lg:col-span-1">
          <div className="text-xs uppercase tracking-wide text-fg-muted mb-2">System status</div>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              {apiOk === null ? <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
                : apiOk ? <CheckCircle2 className="size-4 text-emerald-500" />
                : <XCircle className="size-4 text-red-500" />}
              <Server className="size-4 text-fg-muted" />
              Backend API
              <span className="ml-auto text-fg-muted text-xs">
                {apiOk === null ? 'checking…' : apiOk ? 'reachable' : 'unreachable'}
              </span>
            </li>
            <li className="flex items-center gap-2">
              {connected ? <Wifi className="size-4 text-emerald-500" /> : <WifiOff className="size-4 text-amber-500" />}
              <Activity className="size-4 text-fg-muted" />
              Realtime socket
              <span className="ml-auto text-fg-muted text-xs">
                {connected ? 'live' : 'reconnecting…'}
              </span>
            </li>
            <li className="flex items-center gap-2">
              {error ? <XCircle className="size-4 text-red-500" /> : <CheckCircle2 className="size-4 text-emerald-500" />}
              <Cpu className="size-4 text-fg-muted" />
              PM2 daemon
              <span className="ml-auto text-fg-muted text-xs">
                {error ? 'error' : `${processes.length} process${processes.length === 1 ? '' : 'es'}`}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <MemoryStick className="size-4 text-fg-muted" />
              Total memory
              <span className="ml-auto text-fg-muted text-xs tabular-nums">
                {processes.reduce((s, p) => s + p.memory, 0).toFixed(0)} MB
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Your permissions */}
      <div className="card p-5 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="size-4 text-brand" />
          <div className="font-semibold">Your permissions</div>
          <span className={`badge ${roleColor(user.role)} ml-2`}>{user.role}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-fg-muted mb-2">You can</div>
            <ul className="space-y-1.5 text-sm">
              {myCaps.map((c) => (
                <li key={c.key} className="flex items-start gap-2">
                  <CheckCircle2 className="size-4 text-emerald-500 mt-0.5 shrink-0" />
                  <span><strong>{c.label}</strong> <span className="text-fg-muted">— {c.description}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-fg-muted mb-2">You cannot</div>
            {blockedCaps.length === 0 ? (
              <div className="text-sm text-fg-muted">Nothing — you have every capability.</div>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {blockedCaps.map((c) => (
                  <li key={c.key} className="flex items-start gap-2">
                    <XCircle className="size-4 text-zinc-500 mt-0.5 shrink-0" />
                    <span><strong>{c.label}</strong> <span className="text-fg-muted">— requires {c.roles.join(' or ')}</span></span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Full RBAC matrix */}
      <PermissionsMatrix highlight={user.role} />
    </AppShell>
  );
}
