const Database = require('better-sqlite3');
const jwt = require('jsonwebtoken');

// 创建内存数据库
function createTestDb() {
  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');

  // 初始化表结构
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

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

  // 插入默认类别
  const expenseCategories = [
    { name: '餐饮', icon: '🍜', color: '#FF6B6B' },
    { name: '交通', icon: '🚗', color: '#4ECDC4' },
    { name: '购物', icon: '🛒', color: '#FFE66D' },
  ];

  const incomeCategories = [
    { name: '工资', icon: '💰', color: '#4CAF50' },
    { name: '兼职', icon: '💼', color: '#8BC34A' },
  ];

  const insertCategory = db.prepare(`
    INSERT INTO categories (name, type, icon, color, is_default, sort_order)
    VALUES (?, ?, ?, ?, 1, ?)
  `);

  expenseCategories.forEach((cat, index) => {
    insertCategory.run(cat.name, 'expense', cat.icon, cat.color, index);
  });

  incomeCategories.forEach((cat, index) => {
    insertCategory.run(cat.name, 'income', cat.icon, cat.color, index);
  });

  return db;
}

// 生成 JWT token
function generateToken(userId, username) {
  return jwt.sign(
    { id: userId, username },
    process.env.JWT_SECRET || 'lightaccounts_secret_key_2024',
    { expiresIn: '7d' }
  );
}

module.exports = { createTestDb, generateToken };
