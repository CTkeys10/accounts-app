# 轻记记账软件

一个简单易用的个人记账应用。

## 技术栈

- 前端：React + Vite
- 后端：Node.js + Express
- 数据库：SQLite (better-sqlite3)
- 部署：Docker + Docker Compose

## 项目结构

```
accounts-app/
├── backend/          # 后端 API 服务
├── frontend/         # 前端 React 应用
├── docker-compose.yml
├── Dockerfile
└── ecosystem.config.js
```

---

## 快速开始

### 本地开发环境

**前置条件：** Node.js 22+

```bash
# 克隆项目
git clone https://github.com/CTkeys10/accounts-app.git
cd accounts-app

# 后端依赖安装
cd backend && npm install && cd ..

# 前端依赖安装
cd frontend && npm install && cd ..

# 启动后端（端口 3001）
cd backend && npm run dev

# 新开终端，启动前端（端口 5173）
cd frontend && npm run dev
```

前端开发服务器会自动代理 `/api` 请求到后端。

---

### Docker 一键启动（推荐）

```bash
# 复制环境变量配置
cp .env.example .env
# 编辑 .env，修改 JWT_SECRET 为强随机字符串

# 启动所有服务
docker compose up -d

# 查看服务状态
docker compose ps

# 查看日志
docker compose logs -f
```

启动后：
- 前端：http://localhost:80
- 后端 API：http://localhost:3001
- 健康检查：http://localhost:3001/api/health

**停止服务：**
```bash
docker compose down
```

**重新构建：**
```bash
docker compose up -d --build
```

---

## 部署说明

### 服务器部署（SSH）

```bash
# 在服务器上克隆项目
git clone https://github.com/CTkeys10/accounts-app.git
cd accounts-app

# 复制并配置环境变量
cp .env.example .env
vim .env  # 修改 JWT_SECRET 等配置

# 使用 Docker Compose 启动
docker compose up -d --build

# 配置 Nginx 反向代理（可选）
# 将域名请求转发到 localhost:80
```

### PM2 部署（Node 直接运行）

```bash
# 安装 PM2
npm install -g pm2

# 在项目根目录
pm2 start ecosystem.config.js --env production

# 保存进程列表
pm2 save

# 设置开机自启
pm2 startup
```

### GitHub Actions 自动部署

push 到 `main` 分支自动触发构建和部署。

**需要配置以下 GitHub Secrets：**

| Secret | 说明 |
|--------|------|
| `DOCKERHUB_USERNAME` | Docker Hub 用户名 |
| `DOCKERHUB_TOKEN` | Docker Hub Access Token |
| `SERVER_HOST` | 目标服务器 IP/域名 |
| `SERVER_USER` | SSH 用户名 |
| `SERVER_SSH_KEY` | SSH 私钥 |

---

## 环境变量

### 后端 (.env)

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `PORT` | 服务端口 | 3001 |
| `NODE_ENV` | 运行环境 | production |
| `DB_PATH` | SQLite 数据库路径 | ./data/accounts.db |
| `JWT_SECRET` | JWT 签名密钥（**必须修改**） | - |
| `JWT_EXPIRES_IN` | Token 过期时间 | 7d |

### 前端 (frontend/.env)

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `VITE_API_BASE_URL` | API 基础路径 | /api |

---

## API 文档

- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/transactions` - 获取交易记录
- `POST /api/transactions` - 创建交易记录
- `GET /api/categories` - 获取分类
- `GET /api/stats` - 获取统计

---

## 项目进度

- [x] 需求分析
- [x] 系统设计
- [x] 后端开发
- [x] 前端开发
- [x] 测试
- [ ] 部署

## 团队成员

- 产品 agent
- 设计 agent
- 后端 agent
- 前端 agent
- 测试 agent
- 运维 agent
