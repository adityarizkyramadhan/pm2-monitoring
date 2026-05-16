'use strict';

const bcrypt = require('bcryptjs');
const db = require('../db');

const ROLES = ['superadmin', 'operator', 'viewer'];

function rowToUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    enabled: !!row.enabled,
    must_change_password: !!row.must_change_password,
    locked_until: row.locked_until,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function listUsers() {
  return db.prepare(`
    SELECT id, username, role, enabled, must_change_password, locked_until, created_at, updated_at
    FROM users
    ORDER BY id ASC
  `).all().map(rowToUser);
}

function findById(id) {
  return rowToUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
}

function findByUsername(username) {
  return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
}

function createUser({ username, password, role }) {
  if (!ROLES.includes(role)) throw new Error('Invalid role');
  if (!username || !password) throw new Error('Username and password required');
  if (password.length < 6) throw new Error('Password must be at least 6 characters');

  const existing = findByUsername(username);
  if (existing) throw new Error('Username already exists');

  const now = Date.now();
  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare(`
    INSERT INTO users (username, password_hash, role, enabled, must_change_password, created_at, updated_at)
    VALUES (?, ?, ?, 1, 0, ?, ?)
  `).run(username, hash, role, now, now);
  return findById(info.lastInsertRowid);
}

function updateUser(id, patch) {
  const user = findById(id);
  if (!user) throw new Error('User not found');
  const fields = [];
  const params = [];
  if (patch.role !== undefined) {
    if (!ROLES.includes(patch.role)) throw new Error('Invalid role');
    fields.push('role = ?'); params.push(patch.role);
  }
  if (patch.enabled !== undefined) {
    fields.push('enabled = ?'); params.push(patch.enabled ? 1 : 0);
  }
  if (fields.length === 0) return user;
  fields.push('updated_at = ?'); params.push(Date.now());
  params.push(id);
  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...params);
  return findById(id);
}

function resetPassword(id, newPassword) {
  if (!newPassword || newPassword.length < 6) throw new Error('Password must be at least 6 characters');
  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare(`
    UPDATE users SET password_hash = ?, must_change_password = 1, failed_attempts = 0, locked_until = NULL, updated_at = ?
    WHERE id = ?
  `).run(hash, Date.now(), id);
  return findById(id);
}

function changeOwnPassword(id, currentPassword, newPassword) {
  if (!newPassword || newPassword.length < 6) throw new Error('Password must be at least 6 characters');
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!row) throw new Error('User not found');
  if (!bcrypt.compareSync(currentPassword || '', row.password_hash)) {
    throw new Error('Current password is incorrect');
  }
  if (bcrypt.compareSync(newPassword, row.password_hash)) {
    throw new Error('New password must differ from current');
  }
  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare(`
    UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = ?
    WHERE id = ?
  `).run(hash, Date.now(), id);
  return findById(id);
}

function deleteUser(id) {
  const u = findById(id);
  if (!u) throw new Error('User not found');
  if (u.role === 'superadmin') {
    const remaining = db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role = 'superadmin' AND enabled = 1 AND id != ?`).get(id);
    if (remaining.n === 0) throw new Error('Cannot delete the last superadmin');
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  return true;
}

module.exports = {
  ROLES,
  listUsers,
  findById,
  findByUsername,
  createUser,
  updateUser,
  resetPassword,
  changeOwnPassword,
  deleteUser,
};
