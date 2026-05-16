module.exports = {
  apps: [
    {
      name: 'pm2-dashboard-api',
      script: 'server.js',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '256M',
      out_file: './logs/out.log',
      error_file: './logs/err.log',
      merge_logs: true,
      time: true,
    },
    {
      name: 'pm2-dashboard-web',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      cwd: require('path').resolve(__dirname, '../frontend'),
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '512M',
    },
  ],
};
