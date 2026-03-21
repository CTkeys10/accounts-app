const request = require('supertest');
const express = require('express');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'lightaccounts_secret_key_2024';

// 测试用内存数据库（变量名必须以 mock 开头，jest.mock 才能访问）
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
mockDb.exec(`CREATE INDEX IF NOT EXISTS idx_trans_deleted ON transactions(deleted_at)`);

const insertCat = mockDb.prepare(`INSERT INTO categories (name, type, icon, color, is_default, sort_order) VALUES (?, ?, ?, ?, 1, ?)`);
insertCat.run('餐饮', 'expense', '🍜', '#FF6B6B', 0);
insertCat.run('工资', 'income', '💰', '#4CAF50', 0);

let app;
let authController;

beforeAll(() => {
  jest.resetModules();
  jest.mock('../models/db', () => mockDb);
});

beforeEach(() => {
  jest.resetModules();
  jest.doMock('../models/db', () => mockDb);
  const authCtrl = require('../controllers/authController');
  authController = authCtrl;

  app = express();
  app.use(express.json());
  const router = express.Router();
  router.post('/register', authCtrl.register);
  router.post('/login', authCtrl.login);
  app.use('/api/auth', router);
});

describe('认证接口', () => {
  describe('POST /api/auth/register', () => {
    it('应该成功注册新用户', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'testuser1', password: 'password123' });

      expect(res.status).toBe(201);
      expect(res.body.message).toBe('注册成功');
      expect(res.body.token).toBeDefined();
      expect(res.body.user.username).toBe('testuser1');
      expect(res.body.user.id).toBeDefined();
    });

    it('用户名已存在时应返回错误', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ username: 'duplicate', password: 'password123' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'duplicate', password: 'password456' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('用户名已存在');
    });

    it('用户名为空时应返回错误', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: '', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('用户名和密码不能为空');
    });

    it('密码为空时应返回错误', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'testuser', password: '' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('用户名和密码不能为空');
    });

    it('用户名太短时应返回错误', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'ab', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('用户名长度需在3-20个字符之间');
    });

    it('密码太短时应返回错误', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'validuser', password: '12345' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('密码长度不能少于6个字符');
    });

    it('密码应被加密存储', async () => {
      const plainPassword = 'plainpassword';
      await request(app)
        .post('/api/auth/register')
        .send({ username: 'encrypttest', password: plainPassword });

      const user = mockDb.prepare('SELECT password FROM users WHERE username = ?').get('encrypttest');
      expect(user.password).not.toBe(plainPassword);
      expect(bcrypt.compareSync(plainPassword, user.password)).toBe(true);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ username: 'logintest', password: 'correctpassword' });
    });

    it('应该成功登录', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'logintest', password: 'correctpassword' });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('登录成功');
      expect(res.body.token).toBeDefined();
      expect(res.body.user.username).toBe('logintest');

      const decoded = jwt.verify(res.body.token, JWT_SECRET);
      expect(decoded.username).toBe('logintest');
    });

    it('用户名不存在时应返回错误', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'nonexistent', password: 'password123' });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('用户名或密码错误');
    });

    it('密码错误时应返回错误', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'logintest', password: 'wrongpassword' });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('用户名或密码错误');
    });

    it('用户名为空时应返回错误', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: '', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('用户名和密码不能为空');
    });

    it('密码为空时应返回错误', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'logintest', password: '' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('用户名和密码不能为空');
    });

    it('登录后应返回正确的用户信息', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'logintest', password: 'correctpassword' });

      expect(res.body.user.id).toBeDefined();
      expect(res.body.user.username).toBe('logintest');
    });
  });
});
