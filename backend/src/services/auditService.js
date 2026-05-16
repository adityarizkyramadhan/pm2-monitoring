'use strict';

const db = require('../db');

function log({ user, action, target, detail, ip }) {
  db.prepare(`
    INSERT INTO audit_logs (user_id, username, action, target, detail, ip, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    user ? user.id : null,
    user ? user.username : null,
    action,
    target || null,
    detail ? JSON.stringify(detail) : null,
    ip || null,
    Date.now(),
  );
}

function list({ limit = 100, offset = 0, userId, action } = {}) {
  const where = [];
  const params = [];
  if (userId) { where.push('user_id = ?'); params.push(userId); }
  if (action) { where.push('action = ?'); params.push(action); }
  const sql = `
    SELECT id, user_id, username, action, target, detail, ip, timestamp
    FROM audit_logs
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY timestamp DESC
    LIMIT ? OFFSET ?
  `;
  params.push(limit, offset);
  return db.prepare(sql).all(...params).map((row) => ({
    ...row,
    detail: row.detail ? safeParse(row.detail) : null,
    timestamp: new Date(row.timestamp).toISOString(),
  }));
}

function safeParse(s) {
  try { return JSON.parse(s); } catch { return s; }
}

module.exports = { log, list };
