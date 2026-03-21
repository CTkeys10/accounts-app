/**
 * 首页/仪表盘页面
 * 展示本月收支概况和最近账单
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { getTransactions, getMonthlyReport } from '../api';
import TransactionItem from '../components/TransactionItem';
import AmountDisplay from '../components/AmountDisplay';
import './Dashboard.css';

function Dashboard() {
  const [report, setReport] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // 当前月份
  const currentMonth = dayjs().format('YYYY-MM');

  // 加载数据
  useEffect(() => {
    const fetchData = async () => {
      try {
        // 并行请求月度报表和最近账单
        const [reportData, transData] = await Promise.all([
          getMonthlyReport(currentMonth),
          getTransactions({ limit: 5, month: currentMonth }),
        ]);
        setReport(reportData);
        setRecentTransactions(transData.list || transData);
      } catch (error) {
        console.error('加载数据失败', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currentMonth]);

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  return (
    <div className="dashboard">
      {/* 月度概览卡片 */}
      <div className="overview-card">
        <div className="month-title">
          {dayjs().format('YYYY年MM月')}
        </div>
        <div className="overview-balance">
          <span className="balance-label">本月结余</span>
          <AmountDisplay
            amount={report?.balance || 0}
            type={report?.balance >= 0 ? 'income' : 'expense'}
            size="large"
          />
        </div>
        <div className="overview-details">
          <div className="overview-item income">
            <span className="item-label">收入</span>
            <AmountDisplay amount={report?.total_income || 0} type="income" />
          </div>
          <div className="overview-divider" />
          <div className="overview-item expense">
            <span className="item-label">支出</span>
            <AmountDisplay amount={report?.total_expense || 0} type="expense" />
          </div>
        </div>
      </div>

      {/* 快捷记账入口 */}
      <Link to="/add" className="quick-add-btn">
        ✏️ 记一笔
      </Link>

      {/* 最近账单 */}
      <div className="recent-section">
        <div className="section-header">
          <h3>最近账单</h3>
          <Link to="/transactions" className="see-more">
            查看全部 →
          </Link>
        </div>
        {recentTransactions.length === 0 ? (
          <div className="empty-state">
            <p>暂无账单记录</p>
            <Link to="/add" className="empty-add-btn">
              记下第一笔
            </Link>
          </div>
        ) : (
          <div className="transaction-list">
            {recentTransactions.map((t) => (
              <TransactionItem key={t.id} transaction={t} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
