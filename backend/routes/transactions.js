const express = require('express');
const authMiddleware = require('../middleware/auth');
const {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');

const router = express.Router();

// 所有路由都需要认证
router.use(authMiddleware);

// GET /api/transactions - 获取账单列表
router.get('/', getTransactions);

// POST /api/transactions - 创建账单
router.post('/', createTransaction);

// PUT /api/transactions/:id - 更新账单
router.put('/:id', updateTransaction);

// DELETE /api/transactions/:id - 删除账单
router.delete('/:id', deleteTransaction);

module.exports = router;
