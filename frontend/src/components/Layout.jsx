/**
 * 页面布局组件
 * 包含底部导航栏的通用页面布局
 */
import { Link, useLocation } from 'react-router-dom';
import './Layout.css';

// 底部导航项配置
const NAV_ITEMS = [
  { path: '/', label: '首页', icon: '🏠' },
  { path: '/add', label: '记账', icon: '✏️' },
  { path: '/transactions', label: '账单', icon: '📋' },
  { path: '/stats', label: '统计', icon: '📊' },
];

function Layout({ children }) {
  const location = useLocation();

  return (
    <div className="layout">
      {/* 主内容区 */}
      <main className="layout-content">
        {children}
      </main>

      {/* 底部导航栏 */}
      <nav className="layout-nav">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

export default Layout;
