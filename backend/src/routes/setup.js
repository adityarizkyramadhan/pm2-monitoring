'use strict';

const express = require('express');
const db = require('../db');
const users = require('../services/userService');
const audit = require('../services/auditService');
const { DEFAULT_USERNAME } = require('../db/bootstrap');

const router = express.Router();

function needsSetup() {
  const total = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (total === 0) return true;
  const realAdmins = db.prepare(`
    SELECT COUNT(*) AS n FROM users
    WHERE role = 'superadmin' AND enabled = 1
      AND NOT (username = ? AND must_change_password = 1)
  `).get(DEFAULT_USERNAME).n;
  return realAdmins === 0;
}

router.get('/status', (req, res) => {
  res.json({
    success: true,
    data: {
      needsSetup: needsSetup(),
      defaultUsername: DEFAULT_USERNAME,
    },
  });
});

router.post('/init', (req, res) => {
  if (!needsSetup()) {
    return res.status(400).json({ success: false, message: 'Setup already completed' });
  }
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password required' });
  }
  if (username === DEFAULT_USERNAME) {
    return res.status(400).json({ success: false, message: 'Choose a username other than the default' });
  }
  try {
    const user = users.createUser({ username, password, role: 'superadmin' });
    db.prepare(`DELETE FROM users WHERE username = ? AND must_change_password = 1`).run(DEFAULT_USERNAME);
    audit.log({ user, action: 'setup_init', target: username, ip: req.ip });
    res.json({ success: true, message: 'Setup complete', data: user });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

module.exports = router;
