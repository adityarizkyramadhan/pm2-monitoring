'use strict';

const env = require('../config/env');
const { verifyToken } = require('../services/authService');
const { findById } = require('../services/userService');

function extractToken(req) {
  if (req.cookies && req.cookies[env.cookieName]) return req.cookies[env.cookieName];
  const h = req.headers.authorization;
  if (h && h.startsWith('Bearer ')) return h.slice(7);
  return null;
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  const payload = token && verifyToken(token);
  if (!payload) return res.status(401).json({ success: false, message: 'Unauthorized' });

  const user = findById(payload.sub);
  if (!user || !user.enabled) return res.status(401).json({ success: false, message: 'Unauthorized' });

  req.user = user;
  next();
}

function authorize(roles) {
  const allowed = new Set(roles);
  return function (req, res, next) {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!allowed.has(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    next();
  };
}

module.exports = { requireAuth, authorize, extractToken };
