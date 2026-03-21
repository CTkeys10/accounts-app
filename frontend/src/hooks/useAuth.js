/**
 * 认证状态 Hook
 * 管理登录状态和 Token
 */
import { useState, useEffect } from 'react';

function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    setIsAuthenticated(!!token);
    setUser(username ? { username } : null);
  }, []);

  const login = (token, username) => {
    localStorage.setItem('token', token);
    if (username) localStorage.setItem('username', username);
    setIsAuthenticated(true);
    setUser({ username });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    setIsAuthenticated(false);
    setUser(null);
  };

  return { isAuthenticated, user, login, logout };
}

export default useAuth;
