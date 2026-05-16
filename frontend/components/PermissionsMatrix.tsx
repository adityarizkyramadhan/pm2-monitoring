'use client';

import { Check, Minus } from 'lucide-react';
import clsx from 'clsx';
import { CAPABILITIES, ROLE_DESCRIPTIONS } from '@/lib/rbac';
import { roleColor } from '@/lib/format';
import type { Role } from '@/lib/types';

const ROLES: Role[] = ['superadmin', 'operator', 'viewer'];

export default function PermissionsMatrix({ highlight }: { highlight?: Role }) {
  return (
    <div className="card overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <div className="font-semibold">Role permissions</div>
        <div className="text-xs text-fg-muted mt-0.5">Enforced server-side by <code className="font-mono">authorize([...])</code> middleware.</div>
      </div>

      <div className="px-4 py-3 grid md:grid-cols-3 gap-3 border-b border-border">
        {ROLES.map((r) => (
          <div key={r} className={clsx(
            'p-3 rounded-md border',
            highlight === r ? 'border-brand/60 bg-brand/5' : 'border-border'
          )}>
            <span className={`badge ${roleColor(r)}`}>{r}</span>
            <div className="text-xs text-fg-muted mt-2">{ROLE_DESCRIPTIONS[r]}</div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-surface-muted text-fg-muted">
            <tr>
              <th className="px-4 py-2 text-left font-medium">Capability</th>
              {ROLES.map((r) => (
                <th key={r} className={clsx(
                  'px-3 py-2 text-center font-medium',
                  highlight === r && 'text-brand'
                )}>{r}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CAPABILITIES.map((cap) => (
              <tr key={cap.key} className="border-t border-border">
                <td className="px-4 py-2">
                  <div className="font-medium">{cap.label}</div>
                  <div className="text-xs text-fg-muted">{cap.description}</div>
                </td>
                {ROLES.map((r) => {
                  const allowed = cap.roles.includes(r);
                  return (
                    <td key={r} className={clsx(
                      'px-3 py-2 text-center',
                      highlight === r && 'bg-brand/5'
                    )}>
                      {allowed
                        ? <Check className="inline size-4 text-emerald-500" />
                        : <Minus className="inline size-4 text-zinc-500/50" />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
