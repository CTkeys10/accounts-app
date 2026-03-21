# 轻记（LightAccounts）API 设计文档

**版本**：v1.0  
**更新日期**：2026-03-21  
**基础路径**：`/api/v1`

---

## 目录

1. [认证接口](#1-认证接口)
2. [账单接口](#2-账单接口)
3. [类别接口](#3-类别接口)
4. [报表接口](#4-报表接口)
5. [数据导出接口](#5-数据导出接口)
6. [通用说明](#6-通用说明)

---

## 1. 认证接口

### 1.1 用户注册

```
POST /api/v1/auth/register
```

**请求体**：
```json
{
  "username": "string",      // 用户名，4-20位字母数字
  "password": "string",     // 密码，6-20位
  "nickname": "string"      // 昵称，可选
}
```

**响应（201）**：
```json
{
  "code": 0,
  "message": "注册成功",
  "data": {
    "userId": 1,
    "username": "zhangsan"
  }
}
```

**错误码**：
- `1001` 用户名已存在
- `1002` 用户名或密码格式不正确

---

### 1.2 用户登录

```
POST /api/v1/auth/login
```

**请求体**：
```json
{
  "username": "string",
  "password": "string"
}
```

**响应（200）**：
```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresAt": "2026-03-22T21:00:00.000Z",
    "user": {
      "id": 1,
      "username": "zhangsan",
      "nickname": "张三"
    }
  }
}
```

**错误码**：
- `1003` 用户名或密码错误
- `1004` 账号已被禁用

---

### 1.3 用户登出

```
POST /api/v1/auth/logout
```

**请求头**：
```
Authorization: Bearer <token>
```

**响应（200）**：
```json
{
  "code": 0,
  "message": "登出成功"
}
```

---

### 1.4 获取当前用户信息

```
GET /api/v1/auth/me
```

**请求头**：
```
Authorization: Bearer <token>
```

**响应（200）**：
```json
{
  "code": 0,
  "data": {
    "id": 1,
    "username": "zhangsan",
    "nickname": "张三",
    "avatarUrl": null,
    "createdAt": "2026-03-21T10:00:00.000Z"
  }
}
```

---

## 2. 账单接口

### 2.1 获取账单列表

```
GET /api/v1/transactions
```

**请求头**：
```
Authorization: Bearer <token>
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页条数，默认 20，最大 100 |
| type | string | 否 | 账单类型：income / expense |
| categoryId | number | 否 | 类别 ID |
| startDate | string | 否 | 开始日期，格式：YYYY-MM-DD |
| endDate | string | 否 | 结束日期，格式：YYYY-MM-DD |
| keyword | string | 否 | 搜索关键词（匹配备注） |

**响应（200）**：
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "type": "expense",
        "amount": 25.50,
        "categoryId": 1,
        "categoryName": "餐饮",
        "categoryIcon": "🍜",
        "categoryColor": "#FF6B6B",
        "remark": "早餐",
        "billDate": "2026-03-21",
        "receiptUrl": "/uploads/receipts/20260321/abc123.jpg",
        "createdAt": "2026-03-21T08:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

---

### 2.2 获取账单详情

```
GET /api/v1/transactions/:id
```

**响应（200）**：
```json
{
  "code": 0,
  "data": {
    "id": 1,
    "type": "expense",
    "amount": 25.50,
    "categoryId": 1,
    "categoryName": "餐饮",
    "categoryIcon": "🍜",
    "categoryColor": "#FF6B6B",
    "remark": "早餐",
    "billDate": "2026-03-21",
    "receiptUrl": "/uploads/receipts/20260321/abc123.jpg",
    "createdAt": "2026-03-21T08:30:00.000Z",
    "updatedAt": "2026-03-21T08:30:00.000Z"
  }
}
```

**错误码**：
- `2001` 账单不存在
- `2002` 无权访问此账单

---

### 2.3 创建账单

```
POST /api/v1/transactions
```

**请求头**：
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**请求体**：
```json
{
  "type": "expense",
  "amount": 25.50,
  "categoryId": 1,
  "remark": "早餐",
  "billDate": "2026-03-21",
  "receipt": "file"  // 可选，小票图片文件
}
```

**响应（201）**：
```json
{
  "code": 0,
  "message": "创建成功",
  "data": {
    "id": 2,
    "type": "expense",
    "amount": 25.50,
    "categoryId": 1,
    "billDate": "2026-03-21"
  }
}
```

**错误码**：
- `2003` 金额必须大于 0
- `2004` 类别不存在

---

### 2.4 更新账单

```
PUT /api/v1/transactions/:id
```

**请求体**：
```json
{
  "type": "expense",
  "amount": 30.00,
  "categoryId": 1,
  "remark": "早餐（修改）",
  "billDate": "2026-03-21",
  "receipt": "file"  // 可选，更新小票图片
}
```

**响应（200）**：
```json
{
  "code": 0,
  "message": "更新成功",
  "data": {
    "id": 2,
    "type": "expense",
    "amount": 30.00,
    "categoryId": 1,
    "billDate": "2026-03-21"
  }
}
```

---

### 2.5 删除账单（软删除）

```
DELETE /api/v1/transactions/:id
```

**响应（200）**：
```json
{
  "code": 0,
  "message": "删除成功"
}
```

---

### 2.6 上传小票图片

```
POST /api/v1/transactions/:id/receipt
```

**请求头**：
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**请求体**：
```
receipt: file  // 图片文件，支持 jpg、png、webp，最大 5MB
```

**响应（200）**：
```json
{
  "code": 0,
  "message": "上传成功",
  "data": {
    "receiptUrl": "/uploads/receipts/20260321/abc123.jpg"
  }
}
```

---

## 3. 类别接口

### 3.1 获取类别列表

```
GET /api/v1/categories
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| type | string | 否 | 类别类型：income / expense |

**响应（200）**：
```json
{
  "code": 0,
  "data": {
    "income": [
      {
        "id": 10,
        "name": "工资",
        "icon": "💰",
        "color": "#4CAF50",
        "isDefault": true
      }
    ],
    "expense": [
      {
        "id": 1,
        "name": "餐饮",
        "icon": "🍜",
        "color": "#FF6B6B",
        "isDefault": true
      }
    ]
  }
}
```

---

### 3.2 创建类别

```
POST /api/v1/categories
```

**请求体**：
```json
{
  "name": "下午茶",
  "type": "expense",
  "icon": "☕",
  "color": "#8B4513",
  "sortOrder": 10
}
```

**响应（201）**：
```json
{
  "code": 0,
  "message": "创建成功",
  "data": {
    "id": 15,
    "name": "下午茶",
    "type": "expense",
    "icon": "☕",
    "color": "#8B4513",
    "isDefault": false
  }
}
```

---

### 3.3 更新类别

```
PUT /api/v1/categories/:id
```

**请求体**：
```json
{
  "name": "咖啡",
  "icon": "☕",
  "color": "#D2691E",
  "sortOrder": 5
}
```

**响应（200）**：
```json
{
  "code": 0,
  "message": "更新成功"
}
```

**注意**：系统默认类别不允许删除，仅允许修改名称、图标、颜色、排序。

---

### 3.4 删除类别

```
DELETE /api/v1/categories/:id
```

**响应（200）**：
```json
{
  "code": 0,
  "message": "删除成功"
}
```

**错误码**：
- `3001` 系统默认类别不允许删除
- `3002` 该类别下存在账单，无法删除

---

## 4. 报表接口

### 4.1 获取月度报表

```
GET /api/v1/reports/monthly
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| month | string | 否 | 月份，格式：YYYY-MM，默认当前月份 |

**响应（200）**：
```json
{
  "code": 0,
  "data": {
    "month": "2026-03",
    "income": {
      "total": 15000.00,
      "count": 2
    },
    "expense": {
      "total": 3500.50,
      "count": 45
    },
    "balance": 11499.50,
    "categoryBreakdown": [
      {
        "categoryId": 1,
        "categoryName": "餐饮",
        "categoryIcon": "🍜",
        "categoryColor": "#FF6B6B",
        "amount": 1200.00,
        "percentage": 34.28,
        "count": 15
      }
    ],
    "topExpenses": [
      {
        "id": 100,
        "amount": 500.00,
        "remark": "聚餐",
        "categoryName": "餐饮",
        "billDate": "2026-03-15"
      }
    ],
    "comparison": {
      "incomeChange": 10.5,
      "expenseChange": -5.2,
      "balanceChange": 18.3
    }
  }
}
```

---

### 4.2 获取支出趋势

```
GET /api/v1/reports/trend
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| months | number | 否 | 查询月份数，默认 6 |

**响应（200）**：
```json
{
  "code": 0,
  "data": {
    "trend": [
      {
        "month": "2026-03",
        "income": 15000.00,
        "expense": 3500.50,
        "balance": 11499.50
      },
      {
        "month": "2026-02",
        "income": 12000.00,
        "expense": 3200.00,
        "balance": 8800.00
      }
    ]
  }
}
```

---

### 4.3 获取首页概览

```
GET /api/v1/reports/overview
```

**响应（200）**：
```json
{
  "code": 0,
  "data": {
    "todayExpense": 85.00,
    "monthExpense": 3500.50,
    "monthIncome": 15000.00,
    "monthBalance": 11499.50,
    "expenseByCategory": [
      {
        "categoryName": "餐饮",
        "amount": 1200.00,
        "percentage": 34.28
      }
    ],
    "recentTransactions": [
      {
        "id": 101,
        "amount": 25.00,
        "categoryName": "餐饮",
        "remark": "午餐",
        "billDate": "2026-03-21"
      }
    ]
  }
}
```

---

## 5. 数据导出接口

### 5.1 导出账单数据

```
GET /api/v1/export
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| format | string | 否 | 导出格式：csv（默认） |
| startDate | string | 否 | 开始日期 |
| endDate | string | 否 | 结束日期 |

**响应（200）**：
- Content-Type: text/csv
- Content-Disposition: attachment; filename="lightaccounts_20260321.csv"

**CSV 格式**：
```csv
日期,类型,类别,金额,备注
2026-03-21,支出,餐饮,25.50,早餐
2026-03-21,收入,工资,10000.00,月薪
```

---

### 5.2 数据备份

```
GET /api/v1/backup
```

**响应（200）**：
- Content-Type: application/json
- Content-Disposition: attachment; filename="lightaccounts_backup_20260321.json"

---

### 5.3 数据恢复

```
POST /api/v1/restore
```

**请求头**：
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**请求体**：
```
file: file  // JSON 格式备份文件
```

**响应（200）**：
```json
{
  "code": 0,
  "message": "恢复成功",
  "data": {
    "restoredCount": 150
  }
}
```

---

## 6. 通用说明

### 6.1 统一响应格式

```json
{
  "code": 0,        // 错误码，0 表示成功
  "message": "OK",  // 消息
  "data": {}        // 数据（可选）
}
```

### 6.2 HTTP 状态码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未授权（未登录或 token 过期） |
| 403 | 禁止访问 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

### 6.3 错误码汇总

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 1001 | 用户名已存在 |
| 1002 | 用户名或密码格式不正确 |
| 1003 | 用户名或密码错误 |
| 1004 | 账号已被禁用 |
| 2001 | 账单不存在 |
| 2002 | 无权访问此账单 |
| 2003 | 金额必须大于 0 |
| 2004 | 类别不存在 |
| 3001 | 系统默认类别不允许删除 |
| 3002 | 该类别下存在账单，无法删除 |
| 5001 | 服务器内部错误 |

### 6.4 认证方式

- 使用 JWT Token 进行认证
- Token 有效期：24 小时
- 传递方式：`Authorization: Bearer <token>`

### 6.5 分页规则

- 默认 pageSize：20
- 最大 pageSize：100
- 返回相邻页码的导航数据

---

**文档版本**：v1.0  
**最后更新**：2026-03-21
