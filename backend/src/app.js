'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const { globalLimiter } = require('./middleware/rateLimit');
const { csrf } = require('./middleware/csrf');

const authRoutes = require('./routes/auth');
const setupRoutes = require('./routes/setup');
const processRoutes = require('./routes/processes');
const userRoutes = require('./routes/users');
const auditRoutes = require('./routes/audit');

function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({
    contentSecurityPolicy: false,    // frontend served separately; CSP belongs on the frontend
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.use(cors({
    origin: env.frontendOrigin,
    credentials: true,
  }));
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());
  app.use(globalLimiter);
  app.use(csrf);

  app.get('/api/health', (req, res) => res.json({ success: true, message: 'ok' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/setup', setupRoutes);
  app.use('/api', processRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/audit', auditRoutes);

  app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Not found' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    // eslint-disable-next-line no-console
    console.error('[error]', err);
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Internal server error',
    });
  });

  return app;
}

module.exports = { createApp };
