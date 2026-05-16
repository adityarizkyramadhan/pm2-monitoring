'use strict';

const express = require('express');
const env = require('../config/env');
const auth = require('../services/authService');
const users = require('../services/userService');
const audit = require('../services/auditService');
const { requireAuth } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimit');

const router = express.Router();

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    path: '/',
    maxAge: env.sessionTtlHours * 60 * 60 * 1000,
  };
}

router.post('/login', loginLimiter, (req, res) => {
  const { username, password } = req.body || {};
  const result = auth.login({ username, password });
  if (result.error) {
    audit.log({
      user: null,
      action: 'login_failed',
      target: username || null,
      detail: { reason: result.error },
      ip: req.ip,
    });
    const msg = {
      INVALID_CREDENTIALS: 'Invalid username or password',
      LOCKED: 'Account temporarily locked due to failed attempts',
      DISABLED: 'Account is disabled',
    }[result.error] || 'Login failed';
    const status = result.error === 'LOCKED' ? 423 : 401;
    return res.status(status).json({ success: false, message: msg, lockUntil: result.lockUntil });
  }
  res.cookie(env.cookieName, result.token, cookieOptions());
  audit.log({ user: result.user, action: 'login', ip: req.ip });
  res.json({ success: true, message: 'Logged in', data: result.user });
});

router.post('/logout', requireAuth, (req, res) => {
  res.clearCookie(env.cookieName, { path: '/' });
  audit.log({ user: req.user, action: 'logout', ip: req.ip });
  res.json({ success: true, message: 'Logged out' });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: req.user });
});

router.post('/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  try {
    const u = users.changeOwnPassword(req.user.id, currentPassword, newPassword);
    audit.log({ user: req.user, action: 'change_password', ip: req.ip });
    res.json({ success: true, message: 'Password changed', data: u });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

module.exports = router;
