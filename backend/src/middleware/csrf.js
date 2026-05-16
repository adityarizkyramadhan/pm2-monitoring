'use strict';

const crypto = require('crypto');
const env = require('../config/env');

const CSRF_COOKIE = 'pm2_dash_csrf';
const CSRF_HEADER = 'x-csrf-token';

/**
 * Double-submit cookie CSRF protection.
 * Sets the cookie if missing; for state-changing requests, requires the
 * header to match the cookie. Safe methods (GET/HEAD/OPTIONS) skip the check.
 */
function csrf(req, res, next) {
  let token = req.cookies ? req.cookies[CSRF_COOKIE] : null;
  if (!token) {
    token = crypto.randomBytes(24).toString('hex');
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false,
      sameSite: 'lax',
      secure: env.isProd,
      path: '/',
    });
    req.cookies = req.cookies || {};
    req.cookies[CSRF_COOKIE] = token;
  }

  const safe = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (safe) return next();

  // Allow login/setup since the cookie has not been issued yet on first POST.
  if (req.path === '/api/auth/login' || req.path.startsWith('/api/setup/')) {
    return next();
  }

  const header = req.get(CSRF_HEADER);
  if (!header || header !== token) {
    return res.status(403).json({ success: false, message: 'Invalid CSRF token' });
  }
  next();
}

module.exports = { csrf, CSRF_COOKIE, CSRF_HEADER };
