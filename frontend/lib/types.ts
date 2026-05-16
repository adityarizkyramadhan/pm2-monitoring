export type Role = 'superadmin' | 'operator' | 'viewer';

export interface User {
  id: number;
  username: string;
  role: Role;
  enabled: boolean;
  must_change_password: boolean;
  locked_until?: number | null;
  created_at?: number;
  updated_at?: number;
}

export interface ProcessInfo {
  pm_id: number;
  name: string;
  pid: number;
  status: 'online' | 'stopped' | 'errored' | 'launching' | 'stopping' | 'one-launch-status' | string;
  mode: 'fork' | 'cluster';
  instances: number;
  restarts: number;
  unstable_restarts: number;
  uptime: number;
  cpu: number;
  memory: number;
  user?: string | null;
  script?: string | null;
  cwd?: string | null;
  node_version?: string | null;
  version?: string | null;
}

export interface AuditEntry {
  id: number;
  user_id: number | null;
  username: string | null;
  action: string;
  target: string | null;
  detail: any;
  ip: string | null;
  timestamp: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}
