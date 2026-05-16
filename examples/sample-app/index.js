'use strict';

const http = require('http');

const PORT = parseInt(process.env.PORT || '5050', 10);
const NAME = process.env.APP_NAME || 'sample-app';
const startedAt = Date.now();
let requests = 0;

const server = http.createServer((req, res) => {
  requests += 1;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({
    app: NAME,
    pid: process.pid,
    uptime_ms: Date.now() - startedAt,
    requests,
    memory_mb: Math.round(process.memoryUsage().rss / (1024 * 1024) * 10) / 10,
  }));
});

server.listen(PORT, () => {
  console.log(`[${NAME}] listening on :${PORT} (pid ${process.pid})`);
});

// Heartbeat so logs scroll in the dashboard's logs modal.
setInterval(() => {
  console.log(`[${NAME}] heartbeat — uptime ${Math.floor((Date.now() - startedAt) / 1000)}s, requests ${requests}`);
}, 5000);

function shutdown(signal) {
  console.log(`[${NAME}] ${signal} received, closing`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 3000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
