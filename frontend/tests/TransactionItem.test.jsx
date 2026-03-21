import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TransactionItem from '../src/components/TransactionItem';

const mockTransaction = {
  id: 1,
  type: 'expense',
  amount: 25.5,
  category_name: '餐饮',
  category_icon: '🍜',
  category_color: '#FF6B6B',
  remark: '午餐',
  bill_date: '2026-03-21',
};

function renderItem(transaction = mockTransaction, onDelete = vi.fn()) {
  return render(
    <MemoryRouter>
      <TransactionItem transaction={transaction} onDelete={onDelete} />
    </MemoryRouter>
  );
}

describe('TransactionItem 组件', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock window.confirm
    window.confirm = vi.fn(() => true);
  });

  it('应该显示账单类别名称', () => {
    renderItem();
    expect(screen.getByText('餐饮')).toBeInTheDocument();
  });

  it('应该显示账单备注', () => {
    renderItem();
    expect(screen.getByText('午餐')).toBeInTheDocument();
  });

  it('应该显示账单金额', () => {
    renderItem();
    expect(screen.getByText(/-25.5/)).toBeInTheDocument();
  });

  it('应该显示日期', () => {
    renderItem();
    expect(screen.getByText('03-21')).toBeInTheDocument();
  });

  it('支出金额应该以减号显示', () => {
    renderItem();
    expect(screen.getByText(/-25.5/)).toBeInTheDocument();
  });

  it('收入金额应该以加号显示', () => {
    const incomeTransaction = {
      ...mockTransaction,
      type: 'income',
      amount: 10000,
    };
    renderItem(incomeTransaction);
    expect(screen.getByText(/\+10000/)).toBeInTheDocument();
  });

  it('无备注时应显示"无备注"', () => {
    const noRemarkTransaction = { ...mockTransaction, remark: '' };
    renderItem(noRemarkTransaction);
    expect(screen.getByText('无备注')).toBeInTheDocument();
  });

  it('点击删除按钮应调用 onDelete', () => {
    const onDelete = vi.fn();
    renderItem(mockTransaction, onDelete);

    fireEvent.click(screen.getByTitle('删除'));

    expect(onDelete).toHaveBeenCalledWith(1);
  });

  it('删除取消时不应调用 onDelete', () => {
    window.confirm = vi.fn(() => false);
    const onDelete = vi.fn();
    renderItem(mockTransaction, onDelete);

    fireEvent.click(screen.getByTitle('删除'));

    expect(onDelete).not.toHaveBeenCalled();
  });
});
