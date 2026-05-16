import type { Role } from './types';

export interface Capability {
  key: string;
  label: string;
  description: string;
  roles: Role[];
}

/**
 * Single source of truth for what each role can do. The backend
 * enforces these rules via `authorize([...])` middleware; this matrix
 * mirrors them for UI display and gating.
 */
export const CAPABILITIES: Capability[] = [
  { key: 'view_processes',  label: 'View processes',          description: 'See the live PM2 process list and metrics.',     roles: ['superadmin', 'operator', 'viewer'] },
  { key: 'view_logs',       label: 'View logs',               description: 'Open the stdout/stderr modal for a process.',    roles: ['superadmin', 'operator', 'viewer'] },
  { key: 'restart',         label: 'Restart process',         description: 'Restart a process (hard restart).',              roles: ['superadmin', 'operator'] },
  { key: 'reload',          label: 'Reload process',          description: 'Zero-downtime reload (cluster mode).',           roles: ['superadmin', 'operator'] },
  { key: 'stop',            label: 'Stop process',            description: 'Stop a running process.',                        roles: ['superadmin'] },
  { key: 'delete',          label: 'Delete process',          description: 'Remove a process from PM2 entirely.',            roles: ['superadmin'] },
  { key: 'manage_users',    label: 'Manage users',            description: 'Create users, change roles, reset passwords.',   roles: ['superadmin'] },
  { key: 'view_audit',      label: 'View audit log',          description: 'Read the audit trail of every privileged action.', roles: ['superadmin'] },
];

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  superadmin: 'Full access. Can do everything, including managing users and deleting processes.',
  operator:   'Day-to-day operations. Can restart and reload but cannot stop, delete, or manage users.',
  viewer:     'Read-only. Can see dashboards and logs but cannot change anything.',
};

export function can(role: Role | undefined | null, capability: string): boolean {
  if (!role) return false;
  const c = CAPABILITIES.find((x) => x.key === capability);
  return !!c && c.roles.includes(role);
}
