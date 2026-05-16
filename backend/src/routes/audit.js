'use strict';

const express = require('express');
const audit = require('../services/auditService');
const { requireAuth, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, authorize(['superadmin']));

router.get('/', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '100', 10), 500);
  const offset = Math.max(parseInt(req.query.offset || '0', 10), 0);
  res.json({
    success: true,
    data: audit.list({ limit, offset, userId: req.query.userId ? parseInt(req.query.userId, 10) : undefined, action: req.query.action }),
  });
});

module.exports = router;
