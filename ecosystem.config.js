module.exports = {
  apps: [
    {
      name: 'lightaccounts-backend',
      script: 'server.js',
      cwd: './backend',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
        DB_PATH: './data/accounts.db',
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001,
        DB_PATH: '/opt/lightaccounts/data/accounts.db',
        JWT_SECRET: '${JWT_SECRET}',
        JWT_EXPIRES_IN: '7d',
      },
      error_file: './logs/backend-error.log',
      out_file: './logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
    },
  ],
};
