const db = require('../models/db');

// 获取类别列表
function getCategories(req, res, next) {
  try {
    const userId = req.user.id;
    const { type } = req.query;

    let sql = `
      SELECT * FROM categories
      WHERE (is_default = 1 OR user_id = ?)
    `;
    const params = [userId];

    if (type) {
      sql += ' AND type = ?';
      params.push(type);
    }

    sql += ' ORDER BY type, sort_order';

    const categories = db.prepare(sql).all(...params);

    res.json({ data: categories });
  } catch (error) {
    next(error);
  }
}

// 创建类别
function createCategory(req, res, next) {
  try {
    const userId = req.user.id;
    const { name, type, icon, color } = req.body;

    // 参数验证
    if (!name) {
      return res.status(400).json({ error: '类别名称不能为空' });
    }

    if (!type || !['income', 'expense'].includes(type)) {
      return res.status(400).json({ error: '类型必须为 income 或 expense' });
    }

    if (!icon) {
      return res.status(400).json({ error: '请选择图标' });
    }

    if (!color) {
      return res.status(400).json({ error: '请选择颜色' });
    }

    // 获取当前用户该类型的最大排序值
    const maxSort = db.prepare('SELECT MAX(sort_order) as max_sort FROM categories WHERE user_id = ? OR is_default = 1').get(userId);
    const sortOrder = (maxSort.max_sort || 0) + 1;

    // 创建类别
    const result = db.prepare(`
      INSERT INTO categories (name, type, icon, color, is_default, sort_order, user_id)
      VALUES (?, ?, ?, ?, 0, ?, ?)
    `).run(name, type, icon, color, sortOrder, userId);

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({
      message: '类别创建成功',
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

// 更新类别
function updateCategory(req, res, next) {
  try {
    const userId = req.user.id;
    const categoryId = req.params.id;
    const { name, icon, color } = req.body;

    // 检查类别是否存在且属于当前用户
    const category = db.prepare('SELECT * FROM categories WHERE id = ? AND user_id = ?').get(categoryId, userId);
    if (!category) {
      return res.status(404).json({ error: '类别不存在' });
    }

    // 不能修改系统默认类别
    if (category.is_default === 1) {
      return res.status(400).json({ error: '不能修改系统默认类别' });
    }

    // 更新类别
    db.prepare(`
      UPDATE categories
      SET name = COALESCE(?, name),
          icon = COALESCE(?, icon),
          color = COALESCE(?, color)
      WHERE id = ?
    `).run(name, icon, color, categoryId);

    const updatedCategory = db.prepare('SELECT * FROM categories WHERE id = ?').get(categoryId);

    res.json({
      message: '类别更新成功',
      data: updatedCategory,
    });
  } catch (error) {
    next(error);
  }
}

// 删除类别
function deleteCategory(req, res, next) {
  try {
    const userId = req.user.id;
    const categoryId = req.params.id;

    // 检查类别是否存在且属于当前用户
    const category = db.prepare('SELECT * FROM categories WHERE id = ? AND user_id = ?').get(categoryId, userId);
    if (!category) {
      return res.status(404).json({ error: '类别不存在' });
    }

    // 不能删除系统默认类别
    if (category.is_default === 1) {
      return res.status(400).json({ error: '不能删除系统默认类别' });
    }

    // 检查是否有账单使用该类别
    const usedCount = db.prepare('SELECT COUNT(*) as count FROM transactions WHERE category_id = ? AND deleted_at IS NULL').get(categoryId);
    if (usedCount.count > 0) {
      return res.status(400).json({ error: '该类别已有账单使用，不能删除' });
    }

    // 删除类别
    db.prepare('DELETE FROM categories WHERE id = ? AND user_id = ?').run(categoryId, userId);

    res.json({ message: '类别删除成功' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
