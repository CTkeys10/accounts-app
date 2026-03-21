import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Auth from '../src/pages/Auth';

// Mock API module
const mockPost = vi.fn();
vi.mock('../src/api', () => ({
  default: { post: (...args) => mockPost(...args) },
}));

describe('Auth 页面', () => {
  beforeEach(() => {
    mockPost.mockReset();
    localStorage.clear();
  });

  it('应该渲染轻记标题和 Logo', () => {
    render(<MemoryRouter><Auth /></MemoryRouter>);
    expect(screen.getByText('轻记')).toBeInTheDocument();
    expect(screen.getByText('💰')).toBeInTheDocument();
  });

  it('应该渲染登录和注册 Tab', () => {
    render(<MemoryRouter><Auth /></MemoryRouter>);
    // 有两个 "注册" 文本：tab 和 submit button
    const registerButtons = screen.getAllByText('注册');
    expect(registerButtons.length).toBeGreaterThanOrEqual(1);
  });

  it('应该渲染用户名和密码输入框', () => {
    render(<MemoryRouter><Auth /></MemoryRouter>);
    expect(screen.getByPlaceholderText('用户名')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('密码')).toBeInTheDocument();
  });

  it('应该能输入用户名和密码', async () => {
    render(<MemoryRouter><Auth /></MemoryRouter>);
    const usernameInput = screen.getByPlaceholderText('用户名');
    const passwordInput = screen.getByPlaceholderText('密码');

    await userEvent.type(usernameInput, 'testuser');
    await userEvent.type(passwordInput, 'password123');

    expect(usernameInput).toHaveValue('testuser');
    expect(passwordInput).toHaveValue('password123');
  });

  it('游客模式应该设置 localStorage', () => {
    render(<MemoryRouter><Auth /></MemoryRouter>);
    fireEvent.click(screen.getByText('游客模式（演示）'));
    expect(localStorage.getItem('token')).toBe('demo-token');
  });
});
