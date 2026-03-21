const request = require('supertest');
const express = require('express');
const Database = require('better-sqlite3');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'lightaccounts_secret_key_2024';

// 测试用内存数据库（变量名必须以 mock 开头）
const mockDb = new Database(':memory:');
mockDb.pragma('foreign_keys = ON');

mockDb.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);
mockDb.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    icon TEXT NOT NULL,
    color TEXT NOT NULL,
    is_default INTEGER DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    user_id INTEGER,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);
mockDb.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    amount REAL NOT NULL,
    category_id INTEGER NOT NULL,
    remark TEXT,
    bill_date DATE NOT NULL,
    receipt_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    deleted_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
  )
`);
mockDb.exec(`CREATE INDEX IF NOT EXISTS idx_trans_user_id ON transactions(user_id)`);
mockDb.exec(`CREATE INDEX IF NOT EXISTS idx_trans_bill_date ON transactions(bill_date)`);
mockDb.exec(`CREATE INDEX IF NOT EXISTS idx_trans_cat_id ON transactions(category_id)`);
mockDb.exec(`CREATE INDEX IF NOT EXISTS idx_trans_deleted ON transactions(deleted_at)`);

// 插入默认类别
const insertCat = mockDb.prepare(`INSERT INTO categories (name, type, icon, color, is_default, sort_order) VALUES (?, ?, ?, ?, 1, ?)`);
insertCat.run('餐饮', 'expense', '🍜', '#FF6B6B', 0);
insertCat.run('交通', 'expense', '🚗', '#4ECDC4', 1);
insertCat.run('购物', 'expense', '🛒', '#FFE66D', 2);
insertCat.run('工资', 'income', '💰', '#4CAF50', 0);
insertCat.run('兼职', 'income', '💼', '#8BC34A', 1);

// 插入测试用户
mockDb.prepare(`INSERT INTO users (id, username, password) VALUES (?, ?, ?)`).run(1, 'stattest', 'hashedpassword');

function generateToken(userId, username) {
  return jwt.sign({ id: userId, username }, JWT_SECRET, { expiresIn: '7d' });
}

let app;
let statsCtrl;
let authMiddleware;
const userId = 1;
let authToken;
let expenseCatId;
let incomeCatId;

beforeEach(() => {
  jest.resetModules();
  jest.doMock('../models/db', () => mockDb);
  authMiddleware = require('../middleware/auth');
  statsCtrl = require('../controllers/statsController');
  authToken = generateToken(userId, 'stattest');
  expenseCatId = mockDb.prepare("SELECT id FROM categories WHERE type = 'expense' LIMIT 1").get().id;
  incomeCatId = mockDb.prepare("SELECT id FROM categories WHERE type = 'income' LIMIT 1").get().id;
  mockDb.prepare('DELETE FROM transactions WHERE user_id = ?').run(userId);

  app = express();
  app.use(express.json());
  const router = express.Router();
  router.use(authMiddleware);
  router.get('/monthly', statsCtrl.getMonthlyStats);
  router.get('/trend', statsCtrl.getTrend);
  app.use('/api/stats', router);
});

describe('报表接口', () => {
  describe('GET /api/stats/monthly', () => {
    // getMonthlyStats 返回: { data: { year, month, summary: { totalIncome, totalExpense, balance, transactionCount }, categoryStats, comparison: { ... } } }
    it('应该返回月度统计数据结构（空数据）', async () => {
      const res = await request(app)
        .get('/api/stats/monthly')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.data.summary).toBeDefined();
      expect(res.body.data.summary.totalIncome).toBe(0);
      expect(res.body.data.summary.totalExpense).toBe(0);
      expect(res.body.data.summary.balance).toBe(0);
      expect(res.body.data.summary.transactionCount).toBe(0);
    });

    it('无认证时应返回 401', async () => {
      const res = await request(app).get('/api/stats/monthly');
      expect(res.status).toBe(401);
    });

    it('应该正确统计当月支出', async () => {
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

      mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, bill_date) VALUES (?, 'expense', 100, ?, ?)`).run(userId, expenseCatId, `${currentMonth}-15`);
      mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, bill_date) VALUES (?, 'expense', 200, ?, ?)`).run(userId, expenseCatId, `${currentMonth}-20`);

      const res = await request(app)
        .get('/api/stats/monthly')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.totalExpense).toBe(300);
    });

    it('应该正确统计当月收入', async () => {
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

      mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, bill_date) VALUES (?, 'income', 10000, ?, ?)`).run(userId, incomeCatId, `${currentMonth}-01`);

      const res = await request(app)
        .get('/api/stats/monthly')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.totalIncome).toBe(10000);
    });

    it('应该正确计算结余', async () => {
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

      mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, bill_date) VALUES (?, 'income', 10000, ?, ?)`).run(userId, incomeCatId, `${currentMonth}-01`);
      mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, bill_date) VALUES (?, 'expense', 3000, ?, ?)`).run(userId, expenseCatId, `${currentMonth}-15`);

      const res = await request(app)
        .get('/api/stats/monthly')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.balance).toBe(7000);
    });

    it('应该支持指定年月的查询', async () => {
      const res = await request(app)
        .get('/api/stats/monthly?year=2026&month=3')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.year).toBe(2026);
      expect(res.body.data.month).toBe(3);
      expect(res.body.data.summary.totalIncome).toBe(0);
      expect(res.body.data.summary.totalExpense).toBe(0);
    });

    it('应该返回账单数量', async () => {
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

      mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, bill_date) VALUES (?, 'expense', 100, ?, ?)`).run(userId, expenseCatId, `${currentMonth}-01`);
      mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, bill_date) VALUES (?, 'income', 5000, ?, ?)`).run(userId, incomeCatId, `${currentMonth}-02`);

      const res = await request(app)
        .get('/api/stats/monthly')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.transactionCount).toBe(2);
    });

    it('应该返回类别统计和环比数据', async () => {
      const res = await request(app)
        .get('/api/stats/monthly')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.categoryStats).toBeDefined();
      expect(Array.isArray(res.body.data.categoryStats)).toBe(true);
      expect(res.body.data.comparison).toBeDefined();
      expect(res.body.data.comparison.lastMonth).toBeDefined();
      expect(res.body.data.comparison.changes).toBeDefined();
    });
  });

  describe('GET /api/stats/trend', () => {
    // getTrend 返回: { data: [{ year, month, label, income, expense, balance }] }
    it('应该返回趋势数据（近6个月）', async () => {
      const res = await request(app)
        .get('/api/stats/trend')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(6);
    });

    it('无认证时应返回 401', async () => {
      const res = await request(app).get('/api/stats/trend');
      expect(res.status).toBe(401);
    });

    it('应该包含正确的月份数据字段', async () => {
      const res = await request(app)
        .get('/api/stats/trend')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      res.body.data.forEach(item => {
        expect(item.year).toBeDefined();
        expect(item.month).toBeDefined();
        expect(item.label).toBeDefined();
        expect(item.income).toBeDefined();
        expect(item.expense).toBeDefined();
        expect(item.balance).toBeDefined();
      });
    });

    it('结余应等于收入减支出', async () => {
      const res = await request(app)
        .get('/api/stats/trend')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      res.body.data.forEach(item => {
        expect(item.balance).toBe(item.income - item.expense);
      });
    });

    it('应该按时间顺序排列（从旧到新）', async () => {
      const res = await request(app)
        .get('/api/stats/trend')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      const data = res.body.data;
      // getTrend 返回从5个月前到当前月（时间正序）
      for (let i = 1; i < data.length; i++) {
        const prev = data[i - 1];
        const curr = data[i];
        const prevKey = prev.year * 100 + prev.month;
        const currKey = curr.year * 100 + curr.month;
        expect(prevKey).toBeLessThan(currKey);
      }
    });
  });
});
