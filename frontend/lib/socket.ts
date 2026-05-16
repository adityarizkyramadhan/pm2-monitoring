import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

/**
 * Connect directly to the backend's socket.io endpoint.
 *
 * In dev, the Next.js dev server's `rewrites` do *not* reliably proxy the
 * WebSocket upgrade, which leaves the client stuck on long-polling and the
 * "reconnecting…" badge on. To avoid that we connect to the backend origin
 * directly when `NEXT_PUBLIC_API_BASE` is set.
 *
 * In production behind Nginx the env var is unset, the frontend and backend
 * share an origin, and we just connect to same-origin (Nginx proxies the
 * WebSocket upgrade correctly).
 */
function resolveTarget(): string | undefined {
  const base = (process.env.NEXT_PUBLIC_API_BASE || '').replace(/\/$/, '');
  return base || undefined;
}

export function getSocket(): Socket {
  if (socket && socket.connected) return socket;
  if (!socket) {
    socket = io(resolveTarget(), {
      path: '/socket.io',
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Infinity,
    });
  } else {
    socket.connect();
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
