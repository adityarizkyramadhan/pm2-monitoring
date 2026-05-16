'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import {
  LayoutDashboard, Users, Logs, Settings, Moon, Sun, LogOut, ShieldAlert,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth, can } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { roleColor } from '@/lib/format';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['superadmin', 'operator', 'viewer'] as const },
  { href: '/users',     label: 'Users',     icon: Users,           roles: ['superadmin'] as const },
  { href: '/audit',     label: 'Audit log', icon: Logs,            roles: ['superadmin'] as const },
  { href: '/settings',  label: 'Settings',  icon: Settings,        roles: ['superadmin', 'operator', 'viewer'] as const },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  if (loading || !user) {
    return <div className="min-h-screen grid place-items-center text-fg-muted text-sm">Loading…</div>;
  }

  return (
    <div className="min-h-screen flex">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-surface-raised">
        <div className="px-5 py-5 border-b border-border">
          <div className="text-base font-semibold">PM2 Dashboard</div>
          <div className="text-xs text-fg-muted">Process control panel</div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV.filter((n) => can(user, [...n.roles])).map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href}
                className={clsx(
                  'flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition',
                  active ? 'bg-brand/10 text-brand' : 'text-fg-muted hover:bg-surface-muted hover:text-fg'
                )}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-border space-y-1">
          {user.must_change_password && (
            <Link href="/settings/password" className="flex items-center gap-2 px-3 py-2 rounded-md text-xs text-amber-500 bg-amber-500/10 ring-1 ring-amber-500/30">
              <ShieldAlert className="size-4" />
              Change default password
            </Link>
          )}
          <button onClick={toggle} className="btn-ghost w-full justify-start">
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <button onClick={logout} className="btn-ghost w-full justify-start text-red-500 hover:text-red-400">
            <LogOut className="size-4" />
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col">
        <header className="flex items-center justify-between px-5 h-14 border-b border-border bg-surface-raised">
          <div className="md:hidden font-semibold">PM2 Dashboard</div>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className={`badge ${roleColor(user.role)}`}>{user.role}</span>
            <span className="text-fg-muted">{user.username}</span>
            <button onClick={toggle} className="btn-ghost !p-1.5 md:hidden">
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <button onClick={logout} className="btn-ghost !p-1.5 md:hidden text-red-500">
              <LogOut className="size-4" />
            </button>
          </div>
        </header>
        <div className="flex-1 p-4 md:p-6">{children}</div>
      </main>
    </div>
  );
}
