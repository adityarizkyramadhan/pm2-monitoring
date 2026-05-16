'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const env = require('../config/env');

function isLocked(row) {
  return row.locked_until && row.locked_until > Date.now();
}

function recordFailure(row) {
  const next = row.failed_attempts + 1;
  let lockUntil = null;
  if (next >= env.loginMaxAttempts) {
    lockUntil = Date.now() + env.loginLockoutMinutes * 60 * 1000;
  }
  db.prepare(`
    UPDATE users SET failed_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?
  `).run(next, lockUntil, Date.now(), row.id);
  return { attempts: next, lockUntil };
}

function clearFailures(id) {
  db.prepare(`
    UPDATE users SET failed_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ?
  `).run(Date.now(), id);
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: `${env.sessionTtlHours}h` },
  );
}

function verifyToken(token) {
  try {
    return jwt.verify(token, env.jwtSecret);
  } catch {
    return null;
  }
}

function login({ username, password }) {
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username || '');
  if (!row) return { error: 'INVALID_CREDENTIALS' };
  if (!row.enabled) return { error: 'DISABLED' };
  if (isLocked(row)) return { error: 'LOCKED', lockUntil: row.locked_until };

  const ok = bcrypt.compareSync(password || '', row.password_hash);
  if (!ok) {
    const f = recordFailure(row);
    return { error: 'INVALID_CREDENTIALS', attempts: f.attempts, lockUntil: f.lockUntil };
  }
  clearFailures(row.id);

  const safeUser = {
    id: row.id,
    username: row.username,
    role: row.role,
    must_change_password: !!row.must_change_password,
  };
  return { user: safeUser, token: signToken(safeUser) };
}

module.exports = { login, signToken, verifyToken };
