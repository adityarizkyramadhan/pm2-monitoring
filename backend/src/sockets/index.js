'use strict';

const cookie = require('cookie');
const env = require('../config/env');
const { verifyToken } = require('../services/authService');
const { findById } = require('../services/userService');
const pm2 = require('../services/pm2Service');

function attach(io) {
  io.use((socket, next) => {
    try {
      const raw = socket.handshake.headers.cookie || '';
      const cookies = cookie.parse(raw);
      const token = cookies[env.cookieName] || socket.handshake.auth?.token;
      const payload = token && verifyToken(token);
      if (!payload) return next(new Error('Unauthorized'));
      const user = findById(payload.sub);
      if (!user || !user.enabled) return next(new Error('Unauthorized'));
      socket.user = user;
      next();
    } catch (e) {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', async (socket) => {
    socket.emit('hello', { user: socket.user });
    try {
      const procs = await pm2.list();
      socket.emit('processes:update', procs);
    } catch {
      // ignore initial fetch error; periodic loop will retry
    }
  });

  let timer = null;
  let lastSerialized = null;

  async function broadcast() {
    try {
      const procs = await pm2.list();
      const serialized = JSON.stringify(procs);
      if (serialized !== lastSerialized) {
        lastSerialized = serialized;
        io.emit('processes:update', procs);
      }
    } catch (err) {
      io.emit('processes:error', { message: err.message });
    }
  }

  function start() {
    if (timer) return;
    timer = setInterval(broadcast, env.pm2PollMs);
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  start();

  return { broadcast, stop };
}

module.exports = { attach };
