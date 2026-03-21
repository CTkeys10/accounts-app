const express = require('express');
const authMiddleware = require('../middleware/auth');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');

const router = express.Router();

// 所有路由都需要认证
router.use(authMiddleware);

// GET /api/categories - 获取类别列表
router.get('/', getCategories);

// POST /api/categories - 创建类别
router.post('/', createCategory);

// PUT /api/categories/:id - 更新类别
router.put('/:id', updateCategory);

// DELETE /api/categories/:id - 删除类别
router.delete('/:id', deleteCategory);

module.exports = router;
