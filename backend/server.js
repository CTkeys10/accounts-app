const express = require('express');
const cors = require('cors');
const path = require('path');

// 引入路由
const authRoutes = require('./routes/auth');
const transactionRoutes = require('./routes/transactions');
const categoryRoutes = require('./routes/categories');
const statsRoutes = require('./routes/stats');

// 引入中间件
const errorHandler = require('./middleware/errorHandler');

// 初始化数据库（创建表和默认数据）
require('./models/db');

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件（如果前端打包后需要）
app.use(express.static(path.join(__dirname, '..', 'client', 'build')));

// API 路由
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/stats', statsRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '轻记记账 API 服务运行中' });
});

// 前端路由（SPA）- Express 5 语法
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'client', 'build', 'index.html'));
});

// 错误处理中间件
app.use(errorHandler);

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 轻记记账 API 服务已启动: http://localhost:${PORT}`);
  console.log(`📊 API 健康检查: http://localhost:${PORT}/api/health`);
});

module.exports = app;
