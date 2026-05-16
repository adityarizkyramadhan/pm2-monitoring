'use strict';

const express = require('express');
const users = require('../services/userService');
const audit = require('../services/auditService');
const { requireAuth, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, authorize(['superadmin']));

router.get('/', (req, res) => {
  res.json({ success: true, data: users.listUsers() });
});

router.post('/', (req, res) => {
  try {
    const user = users.createUser(req.body || {});
    audit.log({ user: req.user, action: 'user_create', target: user.username, detail: { role: user.role }, ip: req.ip });
    res.status(201).json({ success: true, message: 'User created', data: user });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.patch('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    const user = users.updateUser(id, req.body || {});
    audit.log({ user: req.user, action: 'user_update', target: user.username, detail: req.body, ip: req.ip });
    res.json({ success: true, message: 'User updated', data: user });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/:id/reset-password', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { password } = req.body || {};
  try {
    const user = users.resetPassword(id, password);
    audit.log({ user: req.user, action: 'user_reset_password', target: user.username, ip: req.ip });
    res.json({ success: true, message: 'Password reset', data: user });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (id === req.user.id) {
    return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
  }
  try {
    const target = users.findById(id);
    users.deleteUser(id);
    audit.log({ user: req.user, action: 'user_delete', target: target ? target.username : String(id), ip: req.ip });
    res.json({ success: true, message: 'User deleted' });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

module.exports = router;
