/**
 * API 封装层
 * 基于 axios 封装，统一处理请求配置和错误处理
 */
import axios from 'axios';

// 创建 axios 实例
const api = axios.create({
  baseURL: 'http://localhost:3001/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器：添加 token（如果存在）
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 响应拦截器：统一处理错误
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      if (status === 401) {
        // 未授权，跳转到登录页
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
      return Promise.reject(data);
    }
    return Promise.reject(error);
  }
);

// ============ 账单相关 API ============

/**
 * 获取账单列表
 * @param {Object} params - 查询参数 { page, limit, type, category_id, start_date, end_date, keyword }
 */
export const getTransactions = (params) => api.get('/transactions', { params });

/**
 * 获取单个账单详情
 * @param {number} id - 账单ID
 */
export const getTransaction = (id) => api.get(`/transactions/${id}`);

/**
 * 创建账单
 * @param {Object} data - 账单数据 { type, amount, category_id, remark, bill_date, receipt_url }
 */
export const createTransaction = (data) => api.post('/transactions', data);

/**
 * 更新账单
 * @param {number} id - 账单ID
 * @param {Object} data - 更新的数据
 */
export const updateTransaction = (id, data) => api.put(`/transactions/${id}`, data);

/**
 * 删除账单（软删除）
 * @param {number} id - 账单ID
 */
export const deleteTransaction = (id) => api.delete(`/transactions/${id}`);

// ============ 类别相关 API ============

/**
 * 获取类别列表
 * @param {string} type - 类型过滤（income/expense），不传则返回全部
 */
export const getCategories = (type) => api.get('/categories', { params: { type } });

/**
 * 创建类别
 * @param {Object} data - 类别数据 { name, type, icon, color }
 */
export const createCategory = (data) => api.post('/categories', data);

/**
 * 删除类别
 * @param {number} id - 类别ID
 */
export const deleteCategory = (id) => api.delete(`/categories/${id}`);

// ============ 报表相关 API ============

/**
 * 获取月度报表
 * @param {string} month - 月份，格式 YYYY-MM
 */
export const getMonthlyReport = (month) => api.get('/reports/monthly', { params: { month } });

/**
 * 获取收支趋势（近6个月）
 */
export const getTrendReport = () => api.get('/reports/trend');

// ============ 导出相关 API ============

/**
 * 导出数据为 CSV
 */
export const exportData = () => api.get('/export', { responseType: 'blob' });

export default api;
