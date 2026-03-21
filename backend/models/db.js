const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '..', 'data', 'accounts.db');

// 确保 data 目录存在
const fs = require('fs');
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

// 启用外键约束
db.pragma('foreign_keys = ON');

// 初始化表结构
function initTables() {
  // 用户表
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 类别表
  db.exec(`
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

  // 账单表
  db.exec(`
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

  // 创建索引
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_bill_date ON transactions(bill_date);
    CREATE INDEX IF NOT EXISTS idx_transactions_category_id ON transactions(category_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_deleted_at ON transactions(deleted_at);
  `);
}

// 初始化默认类别数据
function initDefaultCategories() {
  const expenseCategories = [
    { name: '餐饮', icon: '🍜', color: '#FF6B6B' },
    { name: '交通', icon: '🚗', color: '#4ECDC4' },
    { name: '购物', icon: '🛒', color: '#FFE66D' },
    { name: '娱乐', icon: '🎮', color: '#95E1D3' },
    { name: '居住', icon: '🏠', color: '#F38181' },
    { name: '医疗', icon: '💊', color: '#AA96DA' },
    { name: '教育', icon: '📚', color: '#FCBAD3' },
    { name: '通讯', icon: '📱', color: '#A8D8EA' },
    { name: '其他', icon: '📦', color: '#C9C9C9' },
  ];

  const incomeCategories = [
    { name: '工资', icon: '💰', color: '#4CAF50' },
    { name: '兼职', icon: '💼', color: '#8BC34A' },
    { name: '理财', icon: '📈', color: '#2196F3' },
    { name: '礼金', icon: '🎁', color: '#E91E63' },
    { name: '其他', icon: '💵', color: '#9E9E9E' },
  ];

  const insertCategory = db.prepare(`
    INSERT OR IGNORE INTO categories (name, type, icon, color, is_default, sort_order)
    VALUES (?, ?, ?, ?, 1, ?)
  `);

  expenseCategories.forEach((cat, index) => {
    insertCategory.run(cat.name, 'expense', cat.icon, cat.color, index);
  });

  incomeCategories.forEach((cat, index) => {
    insertCategory.run(cat.name, 'income', cat.icon, cat.color, index);
  });
}

// 初始化数据库
function initDatabase() {
  initTables();
  initDefaultCategories();
}

// 执行初始化
initDatabase();

module.exports = db;
