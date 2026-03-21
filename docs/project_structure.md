# 轻记（LightAccounts）项目结构设计

**版本**：v1.0  
**更新日期**：2026-03-21

---

## 1. 整体目录结构

```
accounts-app/
├── .gitignore
├── README.md
├── package.json                      # 根目录 package.json（如果需要）
│
├── docs/                             # 项目文档
│   ├── SPEC.md                       # 产品需求文档
│   ├── database_schema.sql           # 数据库表结构
│   ├── api_design.md                 # API 设计文档
│   └── project_structure.md         # 本文件
│
├── backend/                          # Node.js + Express 后端
│   ├── package.json
│   ├── .env                          # 环境变量（不上传到 Git）
│   ├── src/
│   │   ├── index.js                  # 后端入口文件
│   │   ├── config/
│   │   │   ├── database.js           # 数据库配置
│   │   │   └── cors.js               # CORS 配置
│   │   │
│   │   ├── routes/                   # 路由目录
│   │   │   ├── index.js              # 路由汇总
│   │   │   ├── auth.js               # 认证路由
│   │   │   ├── transactions.js       # 账单路由
│   │   │   ├── categories.js         # 类别路由
│   │   │   ├── reports.js            # 报表路由
│   │   │   └── export.js             # 导出路由
│   │   │
│   │   ├── controllers/              # 控制器目录
│   │   │   ├── authController.js
│   │   │   ├── transactionController.js
│   │   │   ├── categoryController.js
│   │   │   ├── reportController.js
│   │   │   └── exportController.js
│   │   │
│   │   ├── models/                   # 数据模型目录
│   │   │   ├── User.js
│   │   │   ├── Transaction.js
│   │   │   ├── Category.js
│   │   │   └── Session.js
│   │   │
│   │   ├── middlewares/              # 中间件目录
│   │   │   ├── auth.js               # 认证中间件
│   │   │   ├── errorHandler.js       # 错误处理中间件
│   │   │   ├── validator.js           # 参数验证中间件
│   │   │   └── upload.js             # 文件上传中间件
│   │   │
│   │   ├── services/                 # 业务逻辑层
│   │   │   ├── authService.js
│   │   │   ├── transactionService.js
│   │   │   ├── categoryService.js
│   │   │   └── reportService.js
│   │   │
│   │   ├── utils/                    # 工具函数
│   │   │   ├── response.js           # 统一响应格式
│   │   │   ├── dateHelper.js         # 日期处理工具
│   │   │   ├── csvHelper.js          # CSV 生成工具
│   │   │   └── passwordHelper.js     # 密码加密工具
│   │   │
│   │   └── db/                       # 数据库相关
│   │       ├── init.js               # 数据库初始化
│   │       ├── migrations/           # 数据库迁移
│   │       └── seeds/                # 种子数据
│   │
│   ├── data/                         # SQLite 数据文件目录
│   │   └── lightaccounts.db         # SQLite 数据库文件
│   │
│   └── uploads/                     # 上传文件目录
│       └── receipts/                # 小票图片存储
│
├── frontend/                         # React 前端
│   ├── package.json
│   ├── public/
│   │   ├── index.html
│   │   ├── favicon.ico
│   │   └── manifest.json
│   │
│   ├── src/
│   │   ├── index.jsx                 # React 入口文件
│   │   ├── App.jsx                   # 根组件
│   │   │
│   │   ├── api/                      # API 请求模块
│   │   │   ├── index.js              # axios 实例配置
│   │   │   ├── auth.js               # 认证 API
│   │   │   ├── transactions.js       # 账单 API
│   │   │   ├── categories.js         # 类别 API
│   │   │   └── reports.js            # 报表 API
│   │   │
│   │   ├── components/               # 通用组件
│   │   │   ├── common/
│   │   │   │   ├── Button/
│   │   │   │   ├── Input/
│   │   │   │   ├── Modal/
│   │   │   │   ├── Loading/
│   │   │   │   └── Empty/
│   │   │   │
│   │   │   ├── layout/
│   │   │   │   ├── Header/
│   │   │   │   ├── Footer/
│   │   │   │   ├── Sidebar/
│   │   │   │   └── Content/
│   │   │   │
│   │   │   ├── transaction/
│   │   │   │   ├── TransactionItem/   # 账单列表项
│   │   │   │   ├── TransactionForm/   # 账单表单
│   │   │   │   └── TransactionFilter/ # 账单筛选
│   │   │   │
│   │   │   ├── category/
│   │   │   │   ├── CategorySelect/   # 类别选择器
│   │   │   │   └── CategoryTag/       # 类别标签
│   │   │   │
│   │   │   └── chart/
│   │   │       ├── PieChart/          # 饼图组件
│   │   │       ├── LineChart/         # 折线图组件
│   │   │       └── BarChart/          # 柱状图组件
│   │   │
│   │   ├── pages/                    # 页面组件
│   │   │   ├── Home/                  # 首页
│   │   │   │   ├── index.jsx
│   │   │   │   └── components/
│   │   │   │
│   │   │   ├── Transactions/          # 账单页面
│   │   │   │   ├── index.jsx          # 账单列表
│   │   │   │   ├── New.jsx           # 新建账单
│   │   │   │   └── Edit.jsx          # 编辑账单
│   │   │   │
│   │   │   ├── Reports/              # 报表页面
│   │   │   │   ├── MonthlyReport.jsx  # 月度报表
│   │   │   │   └── TrendChart.jsx    # 趋势图表
│   │   │   │
│   │   │   ├── Categories/           # 类别管理
│   │   │   │   ├── index.jsx
│   │   │   │   └── Edit.jsx
│   │   │   │
│   │   │   ├── Settings/             # 设置页面
│   │   │   │   ├── index.jsx
│   │   │   │   └── Export.jsx        # 数据导出
│   │   │   │
│   │   │   ├── Login/                # 登录页面
│   │   │   │   └── index.jsx
│   │   │   │
│   │   │   └── Register/             # 注册页面
│   │   │       └── index.jsx
│   │   │
│   │   ├── hooks/                    # 自定义 Hooks
│   │   │   ├── useAuth.js            # 认证状态
│   │   │   ├── useTransactions.js    # 账单数据
│   │   │   ├── useCategories.js      # 类别数据
│   │   │   └── usePagination.js      # 分页逻辑
│   │   │
│   │   ├── context/                  # React Context
│   │   │   ├── AuthContext.jsx        # 认证上下文
│   │   │   └── ThemeContext.jsx      # 主题上下文
│   │   │
│   │   ├── utils/                    # 工具函数
│   │   │   ├── format.js             # 格式化（金额、日期）
│   │   │   ├── storage.js            # 本地存储
│   │   │   └── validation.js         # 表单验证
│   │   │
│   │   ├── styles/                   # 全局样式
│   │   │   ├── variables.less        # 变量定义
│   │   │   ├── reset.less            # CSS 重置
│   │   │   └── global.less          # 全局样式
│   │   │
│   │   └── assets/                   # 静态资源
│   │       ├── images/
│   │       └── icons/
│   │
│   └── vite.config.js               # Vite 配置
│
├── tests/                            # 测试目录
│   ├── backend/
│   │   ├── unit/                     # 后端单元测试
│   │   └── integration/              # 后端集成测试
│   │
│   └── frontend/
│       ├── unit/                     # 前端单元测试
│       └── e2e/                      # 端到端测试
│
└── scripts/                          # 脚本目录
    ├── init_db.sh                   # 数据库初始化脚本
    └── build.sh                     # 构建脚本
```

---

## 2. 前端目录详解

### 2.1 前端技术栈

| 技术 | 说明 |
|------|------|
| React 18+ | UI 框架 |
| Vite | 构建工具 |
| React Router v6 | 路由管理 |
| Axios | HTTP 客户端 |
| ECharts / Recharts | 图表库 |
| Ant Design Mobile | 移动端 UI 组件库 |
| Less | CSS 预处理器 |
| React Context + Hooks | 状态管理 |

### 2.2 前端页面结构

```
pages/
├── Home/                  # 首页
│   ├── 今日支出概览
│   ├── 本月支出统计
│   ├── 分类占比饼图
│   └── 最近账单列表
│
├── Transactions/          # 账单管理
│   ├── index.jsx         # 账单列表（支持筛选、分页）
│   ├── New.jsx           # 新建账单（快速记账）
│   └── Edit.jsx          # 编辑/查看账单详情
│
├── Reports/               # 报表中心
│   ├── MonthlyReport.jsx # 月度收支报表
│   └── TrendChart.jsx    # 趋势分析图表
│
├── Categories/            # 类别管理
│   ├── index.jsx         # 类别列表
│   └── Edit.jsx          # 添加/编辑类别
│
├── Settings/              # 设置
│   ├── index.jsx         # 基本设置
│   └── Export.jsx        # 数据导出/备份
│
├── Login/                 # 登录
└── Register/              # 注册
```

### 2.3 前端组件层级

```
components/
├── common/                # 基础组件（原子级别）
│   ├── Button/
│   ├── Input/
│   ├── Modal/
│   └── Loading/
│
├── layout/                # 布局组件
│   ├── Header/           # 顶部导航
│   ├── Sidebar/          # 侧边栏
│   └── Content/          # 内容区域
│
├── transaction/          # 账单相关组件
│   ├── TransactionItem/   # 单条账单展示
│   ├── TransactionForm/   # 账单表单
│   └── TransactionFilter/ # 账单筛选组件
│
├── category/             # 类别相关组件
│   ├── CategorySelect/   # 类别下拉选择器
│   └── CategoryTag/      # 类别标签展示
│
└── chart/                # 图表组件
    ├── PieChart/          # 饼图（分类占比）
    ├── LineChart/         # 折线图（趋势）
    └── BarChart/          # 柱状图（对比）
```

---

## 3. 后端目录详解

### 3.1 后端技术栈

| 技术 | 说明 |
|------|------|
| Node.js | 运行时 |
| Express | Web 框架 |
| better-sqlite3 | SQLite 数据库驱动 |
| bcrypt | 密码加密 |
| jsonwebtoken | JWT 认证 |
| multer | 文件上传 |
| express-validator | 参数验证 |

### 3.2 后端分层架构

```
backend/src/
├── index.js              # 应用入口

├── config/               # 配置层
│   ├── database.js       # 数据库连接配置
│   └── cors.js           # 跨域配置

├── routes/               # 路由层（负责 HTTP 请求路由）
│   ├── index.js          # 路由汇总
│   ├── auth.js           # 认证相关路由
│   ├── transactions.js   # 账单相关路由
│   ├── categories.js     # 类别相关路由
│   ├── reports.js        # 报表相关路由
│   └── export.js         # 导出相关路由

├── controllers/          # 控制器层（处理请求参数和响应）
│   ├── authController.js
│   ├── transactionController.js
│   ├── categoryController.js
│   ├── reportController.js
│   └── exportController.js

├── services/             # 业务逻辑层（核心业务处理）
│   ├── authService.js
│   ├── transactionService.js
│   ├── categoryService.js
│   └── reportService.js

├── models/               # 数据模型层（数据结构和关系）
│   ├── User.js
│   ├── Transaction.js
│   ├── Category.js
│   └── Session.js

├── middlewares/          # 中间件层
│   ├── auth.js           # JWT 认证中间件
│   ├── errorHandler.js   # 全局错误处理
│   ├── validator.js       # 参数验证中间件
│   └── upload.js         # 文件上传中间件

├── utils/                # 工具函数
│   ├── response.js       # 统一响应格式
│   ├── dateHelper.js     # 日期处理
│   ├── csvHelper.js      # CSV 生成
│   └── passwordHelper.js # 密码加密

└── db/                   # 数据库相关
    ├── init.js           # 数据库初始化
    ├── migrations/       # 数据库迁移脚本
    └── seeds/            # 种子数据
```

### 3.3 后端请求处理流程

```
客户端请求
    │
    ▼
┌─────────────┐
│ Middleware  │  → 认证、跨域、错误处理
└─────────────┘
    │
    ▼
┌─────────────┐
│   Routes    │  → URL 匹配，路由分发
└─────────────┘
    │
    ▼
┌─────────────┐
│ Controllers │  → 参数验证，调用 Service，返回响应
└─────────────┘
    │
    ▼
┌─────────────┐
│  Services   │  → 业务逻辑处理
└─────────────┘
    │
    ▼
┌─────────────┐
│   Models    │  → 数据结构定义，SQL 操作
└─────────────┘
    │
    ▼
   SQLite 数据库
```

---

## 4. 文件命名规范

### 4.1 前端命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 组件文件 | PascalCase | `TransactionItem.jsx` |
| 组件目录 | PascalCase | `TransactionItem/` |
| 样式文件 | 与组件同名 | `TransactionItem.less` |
| Hook 文件 | camelCase，use 前缀 | `useTransactions.js` |
| 工具文件 | camelCase | `format.js`、`storage.js` |
| API 文件 | 与后端资源对应 | `transactions.js` |

### 4.2 后端命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 路由文件 | 小写，复数形式 | `transactions.js` |
| 控制器文件 | 小写，Controller 后缀 | `transactionController.js` |
| 服务文件 | 小写，Service 后缀 | `transactionService.js` |
| 模型文件 | PascalCase，单数 | `Transaction.js` |
| 中间件文件 | 小写 | `auth.js`、`errorHandler.js` |
| 工具文件 | 小写，Helper 后缀 | `dateHelper.js` |

---

## 5. 数据库文件位置

```
backend/
└── data/
    └── lightaccounts.db   # SQLite 数据库文件
```

**注意**：
- `data/` 目录应添加到 `.gitignore`，避免数据库文件被提交到 Git
- 生产环境建议定期备份数据库文件

---

## 6. 环境变量配置

后端 `.env` 文件示例：

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# 数据库配置
DB_PATH=./data/lightaccounts.db

# JWT 配置
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=24h

# 文件上传配置
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880

# CORS 配置
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

---

## 7. Git 忽略规则

`.gitignore` 应包含：

```
# 依赖
node_modules/

# 数据库
*.db
data/

# 上传文件
uploads/

# 环境变量
.env
.env.local

# 构建产物
dist/
build/

# IDE
.idea/
.vscode/
*.swp
*.swo

# 系统文件
.DS_Store
Thumbs.db

# 日志
*.log
npm-debug.log*

# 测试覆盖率
coverage/
```

---

**文档版本**：v1.0  
**最后更新**：2026-03-21
