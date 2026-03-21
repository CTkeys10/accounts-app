const db = require('../models/db');

// 获取月度统计
function getMonthlyStats(req, res, next) {
  try {
    const userId = req.user.id;
    const { year, month } = req.query;

    const now = new Date();
    const targetYear = parseInt(year) || now.getFullYear();
    const targetMonth = parseInt(month) || now.getMonth() + 1;

    const startDate = `${targetYear}-${String(targetMonth).padStart(2, '0')}-01`;
    const endDate = new Date(targetYear, targetMonth, 0).toISOString().split('T')[0];

    // 获取总收入
    const incomeResult = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM transactions
      WHERE user_id = ? AND type = 'income' AND deleted_at IS NULL
        AND bill_date >= ? AND bill_date <= ?
    `).get(userId, startDate, endDate);

    // 获取总支出
    const expenseResult = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM transactions
      WHERE user_id = ? AND type = 'expense' AND deleted_at IS NULL
        AND bill_date >= ? AND bill_date <= ?
    `).get(userId, startDate, endDate);

    const totalIncome = incomeResult.total;
    const totalExpense = expenseResult.total;
    const balance = totalIncome - totalExpense;

    // 获取各类别支出统计
    const categoryStats = db.prepare(`
      SELECT c.id, c.name, c.icon, c.color, COALESCE(SUM(t.amount), 0) as total
      FROM categories c
      LEFT JOIN transactions t ON c.id = t.category_id AND t.type = 'expense' AND t.deleted_at IS NULL
        AND t.bill_date >= ? AND t.bill_date <= ? AND t.user_id = ?
      WHERE c.type = 'expense'
      GROUP BY c.id
      HAVING total > 0
      ORDER BY total DESC
    `).all(startDate, endDate, userId);

    // 获取上月数据进行环比
    const lastMonth = targetMonth === 1 ? 12 : targetMonth - 1;
    const lastYear = targetMonth === 1 ? targetYear - 1 : targetYear;
    const lastStartDate = `${lastYear}-${String(lastMonth).padStart(2, '0')}-01`;
    const lastEndDate = new Date(lastYear, lastMonth, 0).toISOString().split('T')[0];

    const lastIncomeResult = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM transactions
      WHERE user_id = ? AND type = 'income' AND deleted_at IS NULL
        AND bill_date >= ? AND bill_date <= ?
    `).get(userId, lastStartDate, lastEndDate);

    const lastExpenseResult = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM transactions
      WHERE user_id = ? AND type = 'expense' AND deleted_at IS NULL
        AND bill_date >= ? AND bill_date <= ?
    `).get(userId, lastStartDate, lastEndDate);

    const lastTotalIncome = lastIncomeResult.total;
    const lastTotalExpense = lastExpenseResult.total;
    const lastBalance = lastTotalIncome - lastTotalExpense;

    // 计算环比
    const incomeChange = lastTotalIncome > 0 ? ((totalIncome - lastTotalIncome) / lastTotalIncome * 100).toFixed(1) : null;
    const expenseChange = lastTotalExpense > 0 ? ((totalExpense - lastTotalExpense) / lastTotalExpense * 100).toFixed(1) : null;
    const balanceChange = lastBalance !== 0 ? ((balance - lastBalance) / Math.abs(lastBalance) * 100).toFixed(1) : null;

    // 获取账单数量
    const transactionCount = db.prepare(`
      SELECT COUNT(*) as count
      FROM transactions
      WHERE user_id = ? AND deleted_at IS NULL
        AND bill_date >= ? AND bill_date <= ?
    `).get(userId, startDate, endDate);

    res.json({
      data: {
        year: targetYear,
        month: targetMonth,
        summary: {
          totalIncome,
          totalExpense,
          balance,
          transactionCount: transactionCount.count,
        },
        categoryStats,
        comparison: {
          lastMonth: {
            totalIncome: lastTotalIncome,
            totalExpense: lastTotalExpense,
            balance: lastBalance,
          },
          changes: {
            incomeChange: incomeChange ? parseFloat(incomeChange) : null,
            expenseChange: expenseChange ? parseFloat(expenseChange) : null,
            balanceChange: balanceChange ? parseFloat(balanceChange) : null,
          },
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// 获取趋势数据（近6个月）
function getTrend(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();

    const trends = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
      const endDate = new Date(year, month, 0).toISOString().split('T')[0];

      const incomeResult = db.prepare(`
        SELECT COALESCE(SUM(amount), 0) as total
        FROM transactions
        WHERE user_id = ? AND type = 'income' AND deleted_at IS NULL
          AND bill_date >= ? AND bill_date <= ?
      `).get(userId, startDate, endDate);

      const expenseResult = db.prepare(`
        SELECT COALESCE(SUM(amount), 0) as total
        FROM transactions
        WHERE user_id = ? AND type = 'expense' AND deleted_at IS NULL
          AND bill_date >= ? AND bill_date <= ?
      `).get(userId, startDate, endDate);

      trends.push({
        year,
        month,
        label: `${year}年${month}月`,
        income: incomeResult.total,
        expense: expenseResult.total,
        balance: incomeResult.total - expenseResult.total,
      });
    }

    res.json({ data: trends });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMonthlyStats,
  getTrend,
};
