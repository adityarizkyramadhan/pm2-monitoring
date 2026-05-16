'use strict';

const bcrypt = require('bcryptjs');
const db = require('./index');

const DEFAULT_USERNAME = 'guest';
const DEFAULT_PASSWORD = 'guest';

function ensureDefaultUser() {
  const row = db.prepare('SELECT COUNT(*) AS n FROM users').get();
  if (row.n > 0) return { created: false };

  const now = Date.now();
  const hash = bcrypt.hashSync(DEFAULT_PASSWORD, 10);
  db.prepare(`
    INSERT INTO users (username, password_hash, role, enabled, must_change_password, created_at, updated_at)
    VALUES (?, ?, 'superadmin', 1, 1, ?, ?)
  `).run(DEFAULT_USERNAME, hash, now, now);

  return { created: true };
}

function isFirstRun() {
  const row = db.prepare(`
    SELECT COUNT(*) AS n FROM users
    WHERE NOT (username = ? AND must_change_password = 1)
  `).get(DEFAULT_USERNAME);
  return row.n === 0;
}

module.exports = { ensureDefaultUser, isFirstRun, DEFAULT_USERNAME, DEFAULT_PASSWORD };
