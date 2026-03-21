const express = require('express');
const authMiddleware = require('../middleware/auth');
const { getMonthlyStats, getTrend } = require('../controllers/statsController');

const router = express.Router();

// 所有路由都需要认证
router.use(authMiddleware);

// GET /api/stats/monthly - 获取月度统计
router.get('/monthly', getMonthlyStats);

// GET /api/stats/trend - 获取趋势数据
router.get('/trend', getTrend);

module.exports = router;
