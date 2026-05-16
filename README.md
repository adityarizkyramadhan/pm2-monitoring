# PM2 Web Dashboard

Modern fullstack replacement for the abandoned `pm2-gui`. Express + Socket.io backend talks to PM2 via the **programmatic API** (no shell). Next.js (App Router) + Tailwind frontend. SQLite-backed user store with session JWT, RBAC, audit logging, and a first-run setup wizard.

## Architecture

```
┌──────────────────────┐  HTTPS   ┌────────────────────────────┐  pm2 API   ┌────────────┐
│ Next.js (App Router) │ ───────▶ │ Express + Socket.io        │ ─────────▶ │ PM2 daemon │
│  - Tailwind, TS      │ ◀─────── │  - JWT (HttpOnly cookie)   │ ◀───────── │            │
│  - socket.io-client  │   WS     │  - better-sqlite3 (users,  │            └────────────┘
└──────────────────────┘          │    audit, roles)           │
                                  │  - helmet, rate-limit, CSRF│
                                  └────────────────────────────┘
```

Realtime flow: backend polls `pm2.list()` every `PM2_POLL_MS` ms and broadcasts `processes:update` to authenticated socket clients. Mutations (restart/reload/stop/delete) trigger an immediate broadcast.

## Folder Structure

```
pm2-monitoring/
├── backend/
│   ├── src/
│   │   ├── app.js                  Express app wiring
│   │   ├── config/env.js           Env loader + defaults
│   │   ├── db/                     SQLite schema + bootstrap
│   │   ├── middleware/             auth, authorize, rate limits
│   │   ├── services/               pm2, users, auth, audit
│   │   ├── routes/                 REST endpoints
│   │   └── sockets/index.js        Socket.io auth + broadcast
│   ├── server.js                   HTTP + WS bootstrap
│   ├── ecosystem.config.js         PM2 config for the dashboard itself
│   ├── package.json
│   ├── .env.example
│   └── Dockerfile
├── frontend/
│   ├── app/                        Next.js App Router pages
│   ├── components/                 Tables, modals, sidebar
│   ├── lib/                        api + socket clients
│   ├── hooks/                      useAuth, useSocket, useTheme
│   ├── package.json
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── next.config.mjs
│   ├── .env.local.example
│   └── Dockerfile
├── nginx.conf.example
├── docker-compose.yml
└── README.md
```

## Quick Start (development)

```bash
# 1. Backend
cd backend
cp .env.example .env       # edit JWT_SECRET!
npm install
npm run dev                # http://localhost:4000

# 2. Frontend (new terminal)
cd frontend
cp .env.local.example .env.local
npm install
npm run dev                # http://localhost:3000
```

Open http://localhost:3000 and sign in with **guest / guest**. The UI will redirect you to the setup wizard to replace the default credentials.

## Production deployment (Ubuntu VPS)

```bash
# system prerequisites
sudo apt update && sudo apt install -y nodejs npm nginx
sudo npm install -g pm2

# clone + install
git clone <your-repo> /opt/pm2-monitoring
cd /opt/pm2-monitoring/backend && npm ci --omit=dev
cd ../frontend && npm ci && npm run build

# env
cd ../backend
cp .env.example .env && nano .env          # set JWT_SECRET, COOKIE_SECRET, NODE_ENV=production

# run both under PM2
pm2 start ecosystem.config.js
pm2 save && pm2 startup                    # persist on reboot

# nginx reverse proxy
sudo cp ../nginx.conf.example /etc/nginx/sites-available/pm2-dashboard
sudo ln -s /etc/nginx/sites-available/pm2-dashboard /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

For TLS use `certbot --nginx -d dashboard.example.com`.

## Docker

```bash
docker compose up -d --build
```

The compose file binds the host's PM2 daemon socket into the backend container so PM2 API calls reach the host's PM2 (see comments in `docker-compose.yml`). For most setups it is simpler to run the dashboard directly via PM2 (above) and skip Docker.

## REST API

All `/api/*` routes require a valid JWT cookie. Action endpoints are role-gated.

| Method | Path                              | Roles                       |
|--------|-----------------------------------|-----------------------------|
| POST   | `/api/auth/login`                 | public                      |
| POST   | `/api/auth/logout`                | authenticated               |
| GET    | `/api/auth/me`                    | authenticated               |
| POST   | `/api/auth/change-password`       | authenticated               |
| GET    | `/api/setup/status`               | public                      |
| POST   | `/api/setup/init`                 | public (only when unset)    |
| GET    | `/api/processes`                  | viewer+                     |
| POST   | `/api/process/:id/restart`        | operator, superadmin        |
| POST   | `/api/process/:id/reload`         | operator, superadmin        |
| POST   | `/api/process/:id/stop`           | superadmin                  |
| POST   | `/api/process/:id/delete`         | superadmin                  |
| GET    | `/api/process/:id/logs`           | viewer+                     |
| GET    | `/api/users`                      | superadmin                  |
| POST   | `/api/users`                      | superadmin                  |
| PATCH  | `/api/users/:id`                  | superadmin                  |
| POST   | `/api/users/:id/reset-password`   | superadmin                  |
| DELETE | `/api/users/:id`                  | superadmin                  |
| GET    | `/api/audit`                      | superadmin                  |

Standard response envelope:

```json
{ "success": true, "message": "Process restarted", "data": { } }
```

## Security checklist

- [x] bcrypt password hashing (10 rounds)
- [x] JWT in `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookie
- [x] Helmet default policy
- [x] CORS locked to `FRONTEND_ORIGIN`
- [x] Global rate limit (200/15m) + stricter login limit (10/15m)
- [x] Account lockout after 5 failed logins (15 min)
- [x] CSRF via double-submit cookie on state-changing requests
- [x] Socket.io handshake validates the same JWT cookie
- [x] Audit log for login/logout, all PM2 actions, all user CRUD
- [x] Setup wizard forces a non-default superadmin on first run
