-- =====================================================
-- 轻记（LightAccounts）数据库表结构设计
-- 数据库：SQLite
-- 版本：v1.0
-- 创建日期：2026-03-21
-- =====================================================

-- =====================================================
-- 1. 用户表（users）
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    username        TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    nickname        TEXT,
    avatar_url      TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login_at   DATETIME
);

-- 用户表索引
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- =====================================================
-- 2. 类别表（categories）
-- =====================================================
CREATE TABLE IF NOT EXISTS categories (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER DEFAULT 1,              -- 默认用户ID，后续支持多用户
    name            TEXT NOT NULL,                   -- 类别名称
    type            TEXT NOT NULL CHECK(type IN ('income', 'expense')),  -- income=收入, expense=支出
    icon            TEXT NOT NULL,                   -- 图标名称/emoji
    color           TEXT NOT NULL,                   -- 颜色码，如 #FF5733
    is_default      INTEGER DEFAULT 0,              -- 是否系统默认：1是，0否（用户自定义）
    sort_order      INTEGER DEFAULT 0,              -- 排序序号
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP,

    -- 外键约束（暂不启用，支持数据迁移）
    -- FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 类别表索引
CREATE INDEX IF NOT EXISTS idx_categories_type ON categories(type);
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON categories(user_id);

-- =====================================================
-- 3. 账单表（transactions）
-- =====================================================
CREATE TABLE IF NOT EXISTS transactions (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER DEFAULT 1,              -- 用户ID
    type            TEXT NOT NULL CHECK(type IN ('income', 'expense')),  -- income=收入, expense=支出
    amount          DECIMAL(12, 2) NOT NULL CHECK(amount > 0),  -- 金额，必须为正数
    category_id     INTEGER NOT NULL,              -- 类别ID，外键
    remark          TEXT,                          -- 备注信息
    bill_date       DATE NOT NULL,                 -- 账单日期
    receipt_url     TEXT,                          -- 小票图片URL（本地存储路径）
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    deleted_at      DATETIME,                      -- 软删除时间，为NULL表示未删除

    -- 外键约束
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);

-- 账单表索引
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_category_id ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_bill_date ON transactions(bill_date);
CREATE INDEX IF NOT EXISTS idx_transactions_deleted_at ON transactions(deleted_at);

-- 复合索引：查询已删除/未删除的账单
CREATE INDEX IF NOT EXISTS idx_transactions_user_deleted ON transactions(user_id, deleted_at);

-- =====================================================
-- 4. 会话表（sessions）- 用于认证
-- =====================================================
CREATE TABLE IF NOT EXISTS sessions (
    id              TEXT PRIMARY KEY,               -- Session ID (UUID)
    user_id         INTEGER NOT NULL,
    expires_at      DATETIME NOT NULL,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Session表索引
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

-- =====================================================
-- 5. 预设数据 - 支出类别
-- =====================================================
INSERT OR IGNORE INTO categories (id, name, type, icon, color, is_default, sort_order) VALUES
    (1, '餐饮', 'expense', '🍜', '#FF6B6B', 1, 1),
    (2, '交通', 'expense', '🚗', '#4ECDC4', 1, 2),
    (3, '购物', 'expense', '🛒', '#FFE66D', 1, 3),
    (4, '娱乐', 'expense', '🎮', '#95E1D3', 1, 4),
    (5, '居住', 'expense', '🏠', '#F38181', 1, 5),
    (6, '医疗', 'expense', '💊', '#AA96DA', 1, 6),
    (7, '教育', 'expense', '📚', '#FCBAD3', 1, 7),
    (8, '通讯', 'expense', '📱', '#A8D8EA', 1, 8),
    (9, '其他', 'expense', '📦', '#C9C9C9', 1, 9);

-- =====================================================
-- 6. 预设数据 - 收入类别
-- =====================================================
INSERT OR IGNORE INTO categories (id, name, type, icon, color, is_default, sort_order) VALUES
    (10, '工资', 'income', '💰', '#4CAF50', 1, 1),
    (11, '兼职', 'income', '💼', '#8BC34A', 1, 2),
    (12, '理财', 'income', '📈', '#2196F3', 1, 3),
    (13, '礼金', 'income', '🎁', '#E91E63', 1, 4),
    (14, '其他', 'income', '💵', '#9E9E9E', 1, 5);

-- =====================================================
-- 7. 预设默认用户（用于单用户模式）
-- =====================================================
INSERT OR IGNORE INTO users (id, username, password_hash, nickname) VALUES
    (1, 'default', '$2a$10$placeholder.hash.for.default.user', '默认用户');

-- =====================================================
-- 数据库版本管理（可选，用于后续迁移）
-- =====================================================
CREATE TABLE IF NOT EXISTS schema_version (
    version         INTEGER PRIMARY KEY,
    applied_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    description     TEXT
);

INSERT OR IGNORE INTO schema_version (version, description) VALUES (1, 'Initial schema');

-- =====================================================
-- 视图：月度收支汇总（方便报表查询）
-- =====================================================
CREATE VIEW IF NOT EXISTS v_monthly_summary AS
SELECT 
    strftime('%Y-%m', bill_date) AS month,
    type,
    SUM(amount) AS total_amount,
    COUNT(*) AS transaction_count
FROM transactions
WHERE deleted_at IS NULL
GROUP BY strftime('%Y-%m', bill_date), type;

-- =====================================================
-- 视图：月度分类支出明细
-- =====================================================
CREATE VIEW IF NOT EXISTS v_monthly_category_expense AS
SELECT 
    strftime('%Y-%m', t.bill_date) AS month,
    t.category_id,
    c.name AS category_name,
    c.icon AS category_icon,
    c.color AS category_color,
    SUM(t.amount) AS total_amount,
    COUNT(*) AS transaction_count
FROM transactions t
LEFT JOIN categories c ON t.category_id = c.id
WHERE t.deleted_at IS NULL AND t.type = 'expense'
GROUP BY strftime('%Y-%m', t.bill_date), t.category_id;
