'use strict';

require('dotenv').config();

const required = ['JWT_SECRET'];
for (const key of required) {
  if (!process.env[key] || process.env[key] === 'change-me-please-generate-a-real-secret') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`Missing required env var: ${key}`);
    }
    // eslint-disable-next-line no-console
    console.warn(`[env] ${key} is unset or default — fine for dev, MUST be set in production`);
  }
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:3000',

  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-do-not-use-in-prod',
  cookieName: process.env.COOKIE_NAME || 'pm2_dash_token',
  sessionTtlHours: parseInt(process.env.SESSION_TTL_HOURS || '12', 10),

  sqlitePath: process.env.SQLITE_PATH || './data/dashboard.sqlite',

  pm2PollMs: parseInt(process.env.PM2_POLL_MS || '3000', 10),

  loginMaxAttempts: parseInt(process.env.LOGIN_MAX_ATTEMPTS || '5', 10),
  loginLockoutMinutes: parseInt(process.env.LOGIN_LOCKOUT_MINUTES || '15', 10),
};

env.isProd = env.nodeEnv === 'production';

module.exports = env;
