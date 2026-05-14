const request = require('supertest');
const express = require('express');
const Database = require('better-sqlite3');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'lightaccounts_secret_key_2024';

// 测试用内存数据库（模块级别，每个测试文件一份）
// 注意：变量名必须以 mock 开头，jest.mock 工厂函数才能访问
const mockDb = new Database(':memory:');
mockDb.pragma('foreign_keys = ON');

// 初始化测试数据库表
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

// 插入测试类别
const insertCat = mockDb.prepare(`INSERT INTO categories (name, type, icon, color, is_default, sort_order) VALUES (?, ?, ?, ?, 1, ?)`);
insertCat.run('餐饮', 'expense', '🍜', '#FF6B6B', 0);
insertCat.run('交通', 'expense', '🚗', '#4ECDC4', 1);
insertCat.run('购物', 'expense', '🛒', '#FFE66D', 2);
insertCat.run('工资', 'income', '💰', '#4CAF50', 0);
insertCat.run('兼职', 'income', '💼', '#8BC34A', 1);

// 插入测试用户
mockDb.prepare(`INSERT INTO users (id, username, password) VALUES (?, ?, ?)`).run(1, 'billtest', 'hashedpassword');

function generateToken(userId, username) {
  return jwt.sign({ id: userId, username }, JWT_SECRET, { expiresIn: '7d' });
}

// 在所有测试之前设置 mock（只执行一次）
beforeAll(() => {
  jest.resetModules();
  jest.mock('../models/db', () => mockDb);
});

// 每个测试前重置模块并重建 app
let app;
let transactionCtrl;
let authMiddleware;

beforeEach(() => {
  jest.resetModules();

  // 重新设置 mock（每次测试前）
  jest.doMock('../models/db', () => mockDb);

  // 重新 require 控制器（获取最新 mock 版本）
  authMiddleware = require('../middleware/auth');
  transactionCtrl = require('../controllers/transactionController');

  app = express();
  app.use(express.json());
  const router = express.Router();
  router.use(authMiddleware);
  router.get('/', transactionCtrl.getTransactions);
  router.post('/', transactionCtrl.createTransaction);
  router.put('/:id', transactionCtrl.updateTransaction);
  router.delete('/:id', transactionCtrl.deleteTransaction);
  app.use('/api/transactions', router);
});

const userId = 1;
let authToken;
let expenseCatId;
let incomeCatId;

beforeEach(() => {
  authToken = generateToken(userId, 'billtest');
  expenseCatId = mockDb.prepare("SELECT id FROM categories WHERE type = 'expense' LIMIT 1").get().id;
  incomeCatId = mockDb.prepare("SELECT id FROM categories WHERE type = 'income' LIMIT 1").get().id;
  // 每个测试前清理数据
  mockDb.prepare('DELETE FROM transactions WHERE user_id = ?').run(userId);
});

describe('账单接口', () => {
  describe('POST /api/transactions', () => {
    it('应该成功创建账单', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'expense', amount: 25.5, category_id: expenseCatId, remark: '早餐', bill_date: '2026-03-21' });

      expect(res.status).toBe(201);
      expect(res.body.message).toBe('账单创建成功');
      expect(res.body.data.amount).toBe(25.5);
      expect(res.body.data.type).toBe('expense');
    });

    it('无认证时应返回 401', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .send({ type: 'expense', amount: 25.5, category_id: expenseCatId, bill_date: '2026-03-21' });

      expect(res.status).toBe(401);
    });

    it('金额为 0 时应返回错误', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'expense', amount: 0, category_id: expenseCatId, bill_date: '2026-03-21' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('金额必须大于0');
    });

    it('金额为负数时应返回错误', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'expense', amount: -10, category_id: expenseCatId, bill_date: '2026-03-21' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('金额必须大于0');
    });

    it('类型无效时应返回错误', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'invalid', amount: 25.5, category_id: expenseCatId, bill_date: '2026-03-21' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('类型必须为 income 或 expense');
    });

    it('缺少类别时应返回错误', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'expense', amount: 25.5, bill_date: '2026-03-21' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('请选择类别');
    });

    it('缺少账单日期时应返回错误', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'expense', amount: 25.5, category_id: expenseCatId });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('请选择账单日期');
    });

    it('类别不存在时应返回错误', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'expense', amount: 25.5, category_id: 99999, bill_date: '2026-03-21' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('指定的类别不存在');
    });

    it('应该能创建收入类型账单', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'income', amount: 10000, category_id: incomeCatId, remark: '月薪', bill_date: '2026-03-01' });

      expect(res.status).toBe(201);
      expect(res.body.data.type).toBe('income');
      expect(res.body.data.amount).toBe(10000);
    });
  });

  describe('GET /api/transactions', () => {
    beforeEach(() => {
      mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, remark, bill_date) VALUES (?, 'expense', 25.5, ?, '早餐', '2026-03-15')`).run(userId, expenseCatId);
      mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, remark, bill_date) VALUES (?, 'income', 10000, ?, '月薪', '2026-03-10')`).run(userId, incomeCatId);
      mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, remark, bill_date) VALUES (?, 'expense', 50, ?, '午餐', '2026-03-05')`).run(userId, expenseCatId);
    });

    it('应该返回账单列表', async () => {
      const res = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.total).toBeGreaterThan(0);
    });

    it('无认证时应返回 401', async () => {
      const res = await request(app).get('/api/transactions');
      expect(res.status).toBe(401);
    });

    it('应该支持按类型过滤', async () => {
      const res = await request(app)
        .get('/api/transactions?type=expense')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      res.body.data.forEach(t => expect(t.type).toBe('expense'));
    });

    it('应该支持按日期范围过滤', async () => {
      const res = await request(app)
        .get('/api/transactions?startDate=2026-03-01&endDate=2026-03-20')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
    });

    it('应该支持分页', async () => {
      const res = await request(app)
        .get('/api/transactions?page=1&pageSize=2')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.pagination.page).toBe(1);
      expect(res.body.pagination.pageSize).toBe(2);
    });

    it('应该返回分页信息', async () => {
      const res = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.body.pagination.totalPages).toBeDefined();
      expect(res.body.pagination.total).toBeDefined();
    });
  });

  describe('PUT /api/transactions/:id', () => {
    let transactionId;

    beforeEach(() => {
      const r = mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, remark, bill_date) VALUES (?, 'expense', 25.5, ?, '测试账单', '2026-03-21')`).run(userId, expenseCatId);
      transactionId = r.lastInsertRowid;
    });

    it('应该成功更新账单', async () => {
      const res = await request(app)
        .put(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ amount: 30.0, remark: '修改后的备注' });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('账单更新成功');
      expect(res.body.data.amount).toBe(30.0);
      expect(res.body.data.remark).toBe('修改后的备注');
    });

    it('更新不存在的账单时应返回 404', async () => {
      const res = await request(app)
        .put('/api/transactions/99999')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ amount: 30.0 });

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('账单不存在');
    });

    it('金额为 0 时应返回错误', async () => {
      const res = await request(app)
        .put(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ amount: 0 });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('金额必须大于0');
    });

    it('类型无效时应返回错误', async () => {
      const res = await request(app)
        .put(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'invalid' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('类型必须为 income 或 expense');
    });


    it('更新为不存在的类别时应返回错误', async () => {
      const res = await request(app)
        .put(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ category_id: 99999 });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('指定的类别不存在');
    });

    it('类别与账单类型不匹配时应返回错误', async () => {
      const res = await request(app)
        .put(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ category_id: incomeCatId });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('类别与账单类型不匹配');
    });
  });

  describe('DELETE /api/transactions/:id', () => {
    let transactionId;

    beforeEach(() => {
      const r = mockDb.prepare(`INSERT INTO transactions (user_id, type, amount, category_id, remark, bill_date) VALUES (?, 'expense', 25.5, ?, '待删除账单', '2026-03-21')`).run(userId, expenseCatId);
      transactionId = r.lastInsertRowid;
    });

    it('应该成功删除账单（软删除）', async () => {
      const res = await request(app)
        .delete(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('账单删除成功');

      const transaction = mockDb.prepare('SELECT * FROM transactions WHERE id = ?').get(transactionId);
      expect(transaction.deleted_at).toBeDefined();
    });

    it('删除不存在的账单时应返回 404', async () => {
      const res = await request(app)
        .delete('/api/transactions/99999')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('账单不存在');
    });
  });
});
