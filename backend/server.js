'use strict';

const http = require('http');
const { Server } = require('socket.io');

const env = require('./src/config/env');
const { createApp } = require('./src/app');
const pm2 = require('./src/services/pm2Service');
const { ensureDefaultUser } = require('./src/db/bootstrap');
const sockets = require('./src/sockets');

async function main() {
  const seed = ensureDefaultUser();
  if (seed.created) {
    // eslint-disable-next-line no-console
    console.log('[bootstrap] created default account guest/guest (superadmin, must change on first login)');
  }

  await pm2.connect().catch((err) => {
    // eslint-disable-next-line no-console
    console.error('[pm2] could not connect to PM2 daemon at startup —', err.message);
    // eslint-disable-next-line no-console
    console.error('[pm2] make sure PM2 is installed on this host and the daemon is running');
  });

  const app = createApp();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: env.frontendOrigin, credentials: true },
    path: '/socket.io',
  });
  const handle = sockets.attach(io);
  app.set('broadcastProcesses', handle.broadcast);

  server.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(`[server] listening on :${env.port} (${env.nodeEnv})`);
  });

  function shutdown(signal) {
    // eslint-disable-next-line no-console
    console.log(`[server] ${signal} received, shutting down`);
    handle.stop();
    io.close();
    server.close(() => {
      pm2.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  }
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[fatal]', err);
  process.exit(1);
});
