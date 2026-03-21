/**
 * 登录/注册页面
 * 简单的 Token 认证
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import './Auth.css';

function Auth() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 处理登录/注册
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let data;
      if (isLogin) {
        // 登录
        data = await api.post('/auth/login', { username, password });
      } else {
        // 注册
        data = await api.post('/auth/register', { username, password });
      }

      // 保存 token 并跳转
      if (data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('username', username);
        navigate('/');
      } else {
        setError('返回数据异常');
      }
    } catch (err) {
      console.error('认证失败', err);
      setError(err.message || '操作失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-logo">💰</div>
      <h1 className="auth-title">轻记</h1>
      <p className="auth-subtitle">轻松记账，明白花钱</p>

      {/* 切换登录/注册 */}
      <div className="auth-tabs">
        <button
          type="button"
          className={`auth-tab ${isLogin ? 'active' : ''}`}
          onClick={() => setIsLogin(true)}
        >
          登录
        </button>
        <button
          type="button"
          className={`auth-tab ${!isLogin ? 'active' : ''}`}
          onClick={() => setIsLogin(false)}
        >
          注册
        </button>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className="auth-input"
          placeholder="用户名"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          autoComplete="username"
        />
        <input
          type="password"
          className="auth-input"
          placeholder="密码"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete={isLogin ? 'current-password' : 'new-password'}
        />

        {error && <div className="auth-error">{error}</div>}

        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? '处理中...' : isLogin ? '登录' : '注册'}
        </button>
      </form>

      {/* 跳过登录（演示用） */}
      <button
        className="skip-btn"
        onClick={() => {
          localStorage.setItem('token', 'demo-token');
          navigate('/');
        }}
      >
        游客模式（演示）
      </button>
    </div>
  );
}

export default Auth;
