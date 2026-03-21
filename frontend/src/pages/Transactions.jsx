/**
 * 账单列表页面
 * 查看所有账单，支持筛选
 */
import { useState, useEffect } from 'react';
import { getTransactions, getCategories, deleteTransaction } from '../api';
import TransactionItem from '../components/TransactionItem';
import './Transactions.css';

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // 筛选条件
  const [type, setType] = useState(''); // '' | income | expense
  const [categoryId, setCategoryId] = useState('');
  const [month, setMonth] = useState(''); // YYYY-MM

  // 加载数据
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 构建筛选参数
        const params = {};
        if (type) params.type = type;
        if (categoryId) params.category_id = categoryId;
        if (month) params.month = month;

        const [transData, catData] = await Promise.all([
          getTransactions(params),
          getCategories(),
        ]);
        setTransactions(Array.isArray(transData) ? transData : transData.list || []);
        setCategories(catData);
      } catch (error) {
        console.error('加载失败', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [type, categoryId, month]);

  // 处理删除
  const handleDelete = async (id) => {
    try {
      await deleteTransaction(id);
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    } catch (error) {
      console.error('删除失败', error);
      alert('删除失败');
    }
  };

  // 清除筛选
  const clearFilters = () => {
    setType('');
    setCategoryId('');
    setMonth('');
  };

  const hasFilters = type || categoryId || month;

  return (
    <div className="transactions-page">
      <h2 className="page-title">账单</h2>

      {/* 筛选栏 */}
      <div className="filter-bar">
        {/* 类型筛选 */}
        <select
          className="filter-select"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">全部类型</option>
          <option value="expense">支出</option>
          <option value="income">收入</option>
        </select>

        {/* 类别筛选 */}
        <select
          className="filter-select"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">全部分类</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.icon} {cat.name}
            </option>
          ))}
        </select>

        {/* 月份筛选 */}
        <input
          type="month"
          className="filter-month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
      </div>

      {/* 清除筛选按钮 */}
      {hasFilters && (
        <button className="clear-filters-btn" onClick={clearFilters}>
          清除筛选
        </button>
      )}

      {/* 账单列表 */}
      <div className="transaction-list">
        {loading ? (
          <div className="loading">加载中...</div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <p>暂无账单记录</p>
          </div>
        ) : (
          transactions.map((t) => (
            <TransactionItem
              key={t.id}
              transaction={t}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>

      {/* 账单数量统计 */}
      {!loading && transactions.length > 0 && (
        <div className="list-footer">
          共 {transactions.length} 条记录
        </div>
      )}
    </div>
  );
}

export default Transactions;
