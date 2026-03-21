/**
 * 统计页面
 * 月度收支报表
 */
import { useState, useEffect } from 'react';
import dayjs from 'dayjs';
import { getMonthlyReport, getTrendReport } from '../api';
import AmountDisplay from '../components/AmountDisplay';
import './Stats.css';

function Stats() {
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
  const [report, setReport] = useState(null);
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);

  // 加载报表数据
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [reportData, trendData] = await Promise.all([
          getMonthlyReport(month),
          getTrendReport(),
        ]);
        setReport(reportData);
        setTrend(trendData || []);
      } catch (error) {
        console.error('加载报表失败', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [month]);

  // 切换月份
  const changeMonth = (offset) => {
    setMonth(dayjs(month).add(offset, 'month').format('YYYY-MM'));
  };

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  return (
    <div className="stats-page">
      <h2 className="page-title">统计报表</h2>

      {/* 月份选择器 */}
      <div className="month-selector">
        <button onClick={() => changeMonth(-1)}>◀</button>
        <span className="current-month">{dayjs(month).format('YYYY年MM月')}</span>
        <button
          onClick={() => changeMonth(1)}
          disabled={month >= dayjs().format('YYYY-MM')}
        >
          ▶
        </button>
      </div>

      {/* 月度概览 */}
      <div className="stats-overview">
        <div className="stat-card">
          <span className="stat-label">收入</span>
          <AmountDisplay amount={report?.total_income || 0} type="income" />
        </div>
        <div className="stat-card">
          <span className="stat-label">支出</span>
          <AmountDisplay amount={report?.total_expense || 0} type="expense" />
        </div>
        <div className="stat-card balance">
          <span className="stat-label">结余</span>
          <AmountDisplay
            amount={report?.balance || 0}
            type={(report?.balance || 0) >= 0 ? 'income' : 'expense'}
          />
        </div>
      </div>

      {/* 环比数据 */}
      {report?.compare && (
        <div className="compare-section">
          <div className="compare-item">
            <span>收入环比</span>
            <span className={report.compare.income >= 0 ? 'up' : 'down'}>
              {report.compare.income >= 0 ? '↑' : '↓'}{' '}
              {Math.abs(report.compare.income).toFixed(1)}%
            </span>
          </div>
          <div className="compare-item">
            <span>支出环比</span>
            <span className={report.compare.expense <= 0 ? 'up' : 'down'}>
              {report.compare.expense >= 0 ? '↑' : '↓'}{' '}
              {Math.abs(report.compare.expense).toFixed(1)}%
            </span>
          </div>
        </div>
      )}

      {/* 支出分类占比 */}
      <div className="stats-section">
        <h3>支出分类</h3>
        {report?.categories && report.categories.length > 0 ? (
          <div className="category-breakdown">
            {report.categories.map((cat) => (
              <div key={cat.id} className="category-row">
                <div className="cat-info">
                  <span className="cat-icon">{cat.icon}</span>
                  <span className="cat-name">{cat.name}</span>
                </div>
                <div className="cat-bar-wrapper">
                  <div
                    className="cat-bar"
                    style={{
                      width: `${cat.percentage}%`,
                      background: cat.color,
                    }}
                  />
                </div>
                <div className="cat-amount">
                  <span className="amount">¥{cat.amount}</span>
                  <span className="percent">{cat.percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-section">暂无数据</div>
        )}
      </div>

      {/* 支出趋势 */}
      <div className="stats-section">
        <h3>近月支出趋势</h3>
        {trend.length > 0 ? (
          <div className="trend-chart">
            {trend.map((item, index) => (
              <div key={index} className="trend-bar-wrapper">
                <div
                  className="trend-bar"
                  style={{
                    height: `${(item.expense / Math.max(...trend.map(t => t.expense))) * 100}%`,
                  }}
                />
                <span className="trend-label">{dayjs(item.month).format('MM月')}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-section">暂无数据</div>
        )}
      </div>
    </div>
  );
}

export default Stats;
