'use strict';

/**
 * Thin wrapper around the PM2 programmatic API.
 * All access to PM2 from this app MUST go through here so we can guarantee
 * we never shell out (no exec, no spawn, no `pm2` CLI).
 */

const pm2 = require('pm2');

let connecting = null;
let connected = false;

function connect() {
  if (connected) return Promise.resolve();
  if (connecting) return connecting;
  connecting = new Promise((resolve, reject) => {
    pm2.connect((err) => {
      connecting = null;
      if (err) return reject(err);
      connected = true;
      resolve();
    });
  });
  return connecting;
}

function disconnect() {
  if (!connected) return;
  pm2.disconnect();
  connected = false;
}

function shape(proc) {
  const monit = proc.monit || {};
  const env = proc.pm2_env || {};
  return {
    pm_id: proc.pm_id,
    name: proc.name,
    pid: proc.pid || 0,
    status: env.status || 'unknown',
    mode: env.exec_mode === 'cluster_mode' ? 'cluster' : 'fork',
    instances: env.instances || 1,
    restarts: env.restart_time || 0,
    unstable_restarts: env.unstable_restarts || 0,
    uptime: env.pm_uptime ? Date.now() - env.pm_uptime : 0,
    created_at: env.created_at || null,
    cpu: typeof monit.cpu === 'number' ? monit.cpu : 0,
    memory: typeof monit.memory === 'number' ? Math.round(monit.memory / (1024 * 1024) * 10) / 10 : 0,
    user: env.username || env.USER || null,
    script: env.pm_exec_path || null,
    cwd: env.pm_cwd || null,
    node_version: env.node_version || null,
    version: env.version || null,
  };
}

async function list() {
  await connect();
  return new Promise((resolve, reject) => {
    pm2.list((err, procs) => {
      if (err) return reject(err);
      resolve((procs || []).map(shape));
    });
  });
}

async function describe(pmId) {
  await connect();
  return new Promise((resolve, reject) => {
    pm2.describe(pmId, (err, procs) => {
      if (err) return reject(err);
      if (!procs || procs.length === 0) return resolve(null);
      resolve(shape(procs[0]));
    });
  });
}

function action(method, pmId) {
  return async function () {
    await connect();
    return new Promise((resolve, reject) => {
      pm2[method](pmId, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  }();
}

const restart = (id) => action('restart', id);
const reload = (id) => action('reload', id);
const stop = (id) => action('stop', id);
const remove = (id) => action('delete', id);

/**
 * Read recent log lines from PM2's on-disk log files.
 * Reads the tail of out/err logs without shelling out — pure fs.
 */
const fs = require('fs');
const path = require('path');

async function readLogs(pmId, { lines = 200 } = {}) {
  await connect();
  const proc = await new Promise((resolve, reject) => {
    pm2.describe(pmId, (err, procs) => {
      if (err) return reject(err);
      resolve(procs && procs[0]);
    });
  });
  if (!proc) return { out: [], err: [] };

  const outPath = proc.pm2_env && proc.pm2_env.pm_out_log_path;
  const errPath = proc.pm2_env && proc.pm2_env.pm_err_log_path;

  function tail(filePath) {
    if (!filePath || !fs.existsSync(filePath)) return [];
    const stat = fs.statSync(filePath);
    const size = stat.size;
    const readBytes = Math.min(size, 256 * 1024); // 256 KiB cap
    const buf = Buffer.alloc(readBytes);
    const fd = fs.openSync(filePath, 'r');
    try {
      fs.readSync(fd, buf, 0, readBytes, Math.max(0, size - readBytes));
    } finally {
      fs.closeSync(fd);
    }
    const text = buf.toString('utf8');
    const all = text.split(/\r?\n/);
    return all.slice(-lines).filter((l) => l.length > 0);
  }

  return {
    out: tail(outPath),
    err: tail(errPath),
  };
}

module.exports = {
  connect,
  disconnect,
  list,
  describe,
  restart,
  reload,
  stop,
  remove,
  readLogs,
};
