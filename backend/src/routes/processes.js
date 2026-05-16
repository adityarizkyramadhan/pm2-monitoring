'use strict';

const express = require('express');
const pm2 = require('../services/pm2Service');
const audit = require('../services/auditService');
const { requireAuth, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/processes', async (req, res, next) => {
  try {
    const procs = await pm2.list();
    res.json({ success: true, data: procs });
  } catch (e) { next(e); }
});

router.get('/process/:id/logs', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const lines = Math.min(parseInt(req.query.lines || '200', 10), 1000);
    const logs = await pm2.readLogs(id, { lines });
    res.json({ success: true, data: logs });
  } catch (e) { next(e); }
});

function actionHandler(method, requiredRoles, label) {
  return [
    authorize(requiredRoles),
    async (req, res, next) => {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return res.status(400).json({ success: false, message: 'Invalid process id' });
      }
      try {
        const before = await pm2.describe(id);
        await pm2[method](id);
        audit.log({
          user: req.user,
          action: label,
          target: before ? before.name : String(id),
          detail: { pm_id: id },
          ip: req.ip,
        });
        const broadcast = req.app.get('broadcastProcesses');
        if (broadcast) broadcast().catch(() => {});
        res.json({ success: true, message: `Process ${label}ed` });
      } catch (e) { next(e); }
    },
  ];
}

router.post('/process/:id/restart', ...actionHandler('restart', ['superadmin', 'operator'], 'restart'));
router.post('/process/:id/reload',  ...actionHandler('reload',  ['superadmin', 'operator'], 'reload'));
router.post('/process/:id/stop',    ...actionHandler('stop',    ['superadmin'], 'stop'));
router.post('/process/:id/delete',  ...actionHandler('remove',  ['superadmin'], 'delete'));

module.exports = router;
