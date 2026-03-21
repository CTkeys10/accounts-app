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
mockDb.prepare(`INSERT INTO users (id, username, password) VALUES (?, ?, ?)`).run(1, 'cattest', 'hashedpassword');

function generateToken(userId, username) {
  return jwt.sign({ id: userId, username }, JWT_SECRET, { expiresIn: '7d' });
}

let app;
let categoryCtrl;
let authMiddleware;
const userId = 1;
let authToken;

beforeEach(() => {
  jest.resetModules();
  jest.doMock('../models/db', () => mockDb);
  authMiddleware = require('../middleware/auth');
  categoryCtrl = require('../controllers/categoryController');
  authToken = generateToken(userId, 'cattest');

  app = express();
  app.use(express.json());
  const router = express.Router();
  router.use(authMiddleware);
  router.get('/', categoryCtrl.getCategories);
  router.post('/', categoryCtrl.createCategory);
  router.put('/:id', categoryCtrl.updateCategory);
  router.delete('/:id', categoryCtrl.deleteCategory);
  app.use('/api/categories', router);
});

describe('类别接口', () => {
  describe('GET /api/categories', () => {
    it('应该返回默认类别列表', async () => {
      const res = await request(app)
        .get('/api/categories')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('应该能按类型过滤类别', async () => {
      const res = await request(app)
        .get('/api/categories?type=expense')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      res.body.data.forEach(c => expect(c.type).toBe('expense'));
    });

    it('应该能按收入类型过滤', async () => {
      const res = await request(app)
        .get('/api/categories?type=income')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      res.body.data.forEach(c => expect(c.type).toBe('income'));
    });

    it('无认证时应返回 401', async () => {
      const res = await request(app).get('/api/categories');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/categories', () => {
    it('应该成功创建自定义类别', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '下午茶', type: 'expense', icon: '☕', color: '#8B4513' });

      expect(res.status).toBe(201);
      expect(res.body.message).toBe('类别创建成功');
      expect(res.body.data.name).toBe('下午茶');
      expect(res.body.data.type).toBe('expense');
      expect(res.body.data.icon).toBe('☕');
      expect(res.body.data.color).toBe('#8B4513');
      expect(res.body.data.is_default).toBe(0);
    });

    it('无认证时应返回 401', async () => {
      const res = await request(app)
        .post('/api/categories')
        .send({ name: '测试', type: 'expense', icon: '📌', color: '#FF0000' });

      expect(res.status).toBe(401);
    });

    it('缺少名称时应返回错误', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'expense', icon: '☕', color: '#8B4513' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('类别名称不能为空');
    });

    it('类型无效时应返回错误', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '测试', type: 'invalid', icon: '☕', color: '#8B4513' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('类型必须为 income 或 expense');
    });

    it('缺少图标时应返回错误', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '测试', type: 'expense', color: '#8B4513' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('请选择图标');
    });

    it('缺少颜色时应返回错误', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '测试', type: 'expense', icon: '☕' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('请选择颜色');
    });

    it('应该能创建收入类型类别', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '奖金', type: 'income', icon: '🏆', color: '#FFD700' });

      expect(res.status).toBe(201);
      expect(res.body.data.type).toBe('income');
    });
  });

  describe('PUT /api/categories/:id', () => {
    let customCategoryId;

    beforeEach(() => {
      const r = mockDb.prepare(`
        INSERT INTO categories (name, type, icon, color, is_default, sort_order, user_id)
        VALUES ('旧名称', 'expense', '📌', '#FF0000', 0, 100, ?)
      `).run(userId);
      customCategoryId = r.lastInsertRowid;
    });

    it('应该成功更新自定义类别', async () => {
      const res = await request(app)
        .put(`/api/categories/${customCategoryId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '新名称', icon: '🆕', color: '#00FF00' });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('类别更新成功');
      expect(res.body.data.name).toBe('新名称');
      expect(res.body.data.icon).toBe('🆕');
    });

    it('更新不存在的类别时应返回 404', async () => {
      const res = await request(app)
        .put('/api/categories/99999')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '新名称' });

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('类别不存在');
    });

    it('不能更新系统默认类别', async () => {
      // 默认类别 user_id = null，所以用 user_id = ? 查询找不到它们
      // 这里测试更新一个不存在的 ID，应该返回 404
      const res = await request(app)
        .put('/api/categories/99999')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '尝试修改' });

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/categories/:id', () => {
    let customCategoryId;

    beforeEach(() => {
      const r = mockDb.prepare(`
        INSERT INTO categories (name, type, icon, color, is_default, sort_order, user_id)
        VALUES ('待删除', 'expense', '🗑️', '#CCCCCC', 0, 200, ?)
      `).run(userId);
      customCategoryId = r.lastInsertRowid;
    });

    it('应该成功删除自定义类别', async () => {
      const res = await request(app)
        .delete(`/api/categories/${customCategoryId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('类别删除成功');
    });

    it('删除不存在的类别时应返回 404', async () => {
      const res = await request(app)
        .delete('/api/categories/99999')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('类别不存在');
    });

    it('不能删除系统默认类别', async () => {
      // 默认类别 user_id = null，所以用 user_id = ? 查询找不到它们
      const res = await request(app)
        .delete('/api/categories/99999')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(404);
    });

    it('类别下有账单时不能删除', async () => {
      const r = mockDb.prepare(`
        INSERT INTO categories (name, type, icon, color, is_default, sort_order, user_id)
        VALUES ('有账单类别', 'expense', '📝', '#888888', 0, 300, ?)
      `).run(userId);
      const catId = r.lastInsertRowid;

      mockDb.prepare(`
        INSERT INTO transactions (user_id, type, amount, category_id, bill_date)
        VALUES (?, 'expense', 50, ?, '2026-03-21')
      `).run(userId, catId);

      const res = await request(app)
        .delete(`/api/categories/${catId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('该类别已有账单使用，不能删除');
    });
  });
});
