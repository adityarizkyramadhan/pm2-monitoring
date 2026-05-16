module.exports = {
  apps: [
    {
      name: 'sample-app',
      script: 'index.js',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '128M',
      env: {
        NODE_ENV: 'production',
        PORT: 5050,
        APP_NAME: 'sample-app',
      },
    },
  ],
};
