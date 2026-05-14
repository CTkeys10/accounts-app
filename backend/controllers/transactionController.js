const db = require('../models/db');

// 获取账单列表
function getTransactions(req, res, next) {
  try {
    const userId = req.user.id;
    const { startDate, endDate, categoryId, type, page = 1, pageSize = 20 } = req.query;

    let sql = `
      SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = ? AND t.deleted_at IS NULL
    `;
    const params = [userId];

    if (startDate) {
      sql += ' AND t.bill_date >= ?';
      params.push(startDate);
    }

    if (endDate) {
      sql += ' AND t.bill_date <= ?';
      params.push(endDate);
    }

    if (categoryId) {
      sql += ' AND t.category_id = ?';
      params.push(categoryId);
    }

    if (type) {
      sql += ' AND t.type = ?';
      params.push(type);
    }

    // 获取总数
    const countSql = sql.replace('SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color', 'SELECT COUNT(*) as total');
    const totalResult = db.prepare(countSql).get(...params);
    const total = totalResult.total;

    // 分页
    sql += ' ORDER BY t.bill_date DESC, t.created_at DESC';
    sql += ' LIMIT ? OFFSET ?';
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    params.push(parseInt(pageSize), offset);

    const transactions = db.prepare(sql).all(...params);

    res.json({
      data: transactions,
      pagination: {
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        total,
        totalPages: Math.ceil(total / parseInt(pageSize)),
      },
    });
  } catch (error) {
    next(error);
  }
}

// 创建账单
function createTransaction(req, res, next) {
  try {
    const userId = req.user.id;
    const { type, amount, category_id, remark, bill_date, receipt_url } = req.body;

    // 参数验证
    if (!type || !['income', 'expense'].includes(type)) {
      return res.status(400).json({ error: '类型必须为 income 或 expense' });
    }

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: '金额必须大于0' });
    }

    if (!category_id) {
      return res.status(400).json({ error: '请选择类别' });
    }

    if (!bill_date) {
      return res.status(400).json({ error: '请选择账单日期' });
    }

    // 验证类别存在
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(category_id);
    if (!category) {
      return res.status(400).json({ error: '指定的类别不存在' });
    }

    // 创建账单
    const result = db.prepare(`
      INSERT INTO transactions (user_id, type, amount, category_id, remark, bill_date, receipt_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(userId, type, amount, category_id, remark || null, bill_date, receipt_url || null);

    const transaction = db.prepare(`
      SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({
      message: '账单创建成功',
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
}

// 更新账单
function updateTransaction(req, res, next) {
  try {
    const userId = req.user.id;
    const transactionId = req.params.id;
    const { type, amount, category_id, remark, bill_date, receipt_url } = req.body;

    // 检查账单是否存在且属于当前用户
    const transaction = db.prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ? AND deleted_at IS NULL').get(transactionId, userId);
    if (!transaction) {
      return res.status(404).json({ error: '账单不存在' });
    }

    // 参数验证
    if (type && !['income', 'expense'].includes(type)) {
      return res.status(400).json({ error: '类型必须为 income 或 expense' });
    }

    if (amount !== undefined && amount <= 0) {
      return res.status(400).json({ error: '金额必须大于0' });
    }

    if (category_id !== undefined) {
      const category = db.prepare('SELECT id, type FROM categories WHERE id = ?').get(category_id);
      if (!category) {
        return res.status(400).json({ error: '指定的类别不存在' });
      }

      const nextType = type || transaction.type;
      if (category.type !== nextType) {
        return res.status(400).json({ error: '类别与账单类型不匹配' });
      }
    }

    // 更新账单
    db.prepare(`
      UPDATE transactions
      SET type = COALESCE(?, type),
          amount = COALESCE(?, amount),
          category_id = COALESCE(?, category_id),
          remark = COALESCE(?, remark),
          bill_date = COALESCE(?, bill_date),
          receipt_url = COALESCE(?, receipt_url),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(type, amount, category_id, remark, bill_date, receipt_url, transactionId, userId);

    const updatedTransaction = db.prepare(`
      SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?
    `).get(transactionId);

    res.json({
      message: '账单更新成功',
      data: updatedTransaction,
    });
  } catch (error) {
    next(error);
  }
}

// 删除账单（软删除）
function deleteTransaction(req, res, next) {
  try {
    const userId = req.user.id;
    const transactionId = req.params.id;

    // 检查账单是否存在且属于当前用户
    const transaction = db.prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ? AND deleted_at IS NULL').get(transactionId, userId);
    if (!transaction) {
      return res.status(404).json({ error: '账单不存在' });
    }

    // 软删除
    db.prepare('UPDATE transactions SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?').run(transactionId, userId);

    res.json({ message: '账单删除成功' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
