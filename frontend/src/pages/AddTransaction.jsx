/**
 * 记账页面
 * 快速记一笔收入或支出
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { createTransaction } from '../api';
import CategorySelect from '../components/CategorySelect';
import './AddTransaction.css';

function AddTransaction() {
  const navigate = useNavigate();

  // 表单状态
  const [type, setType] = useState('expense'); // expense | income
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [remark, setRemark] = useState('');
  const [billDate, setBillDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [submitting, setSubmitting] = useState(false);

  // 提交表单
  const handleSubmit = async (e) => {
    e.preventDefault();

    // 简单校验
    if (!amount || parseFloat(amount) <= 0) {
      alert('请输入有效金额');
      return;
    }
    if (!categoryId) {
      alert('请选择类别');
      return;
    }

    setSubmitting(true);
    try {
      await createTransaction({
        type,
        amount: parseFloat(amount),
        category_id: categoryId,
        remark: remark.trim(),
        bill_date: billDate,
      });
      alert('记账成功！');
      navigate('/');
    } catch (error) {
      console.error('记账失败', error);
      alert('记账失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="add-transaction">
      <h2 className="page-title">记一笔</h2>

      {/* 类型切换 */}
      <div className="type-tabs">
        <button
          type="button"
          className={`type-tab ${type === 'expense' ? 'active' : ''} expense`}
          onClick={() => setType('expense')}
        >
          支出 💸
        </button>
        <button
          type="button"
          className={`type-tab ${type === 'income' ? 'active' : ''} income`}
          onClick={() => setType('income')}
        >
          收入 💰
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        {/* 金额输入 */}
        <div className="amount-input-section">
          <span className="currency-symbol">¥</span>
          <input
            type="number"
            className="amount-input"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            step="0.01"
            min="0"
            inputMode="decimal"
            autoFocus
          />
        </div>

        {/* 类别选择 */}
        <div className="form-section">
          <label className="section-label">选择类别</label>
          <CategorySelect
            type={type}
            value={categoryId}
            onChange={setCategoryId}
          />
        </div>

        {/* 日期选择 */}
        <div className="form-section">
          <label className="section-label">日期</label>
          <input
            type="date"
            className="date-input"
            value={billDate}
            onChange={(e) => setBillDate(e.target.value)}
            max={dayjs().format('YYYY-MM-DD')}
          />
        </div>

        {/* 备注 */}
        <div className="form-section">
          <label className="section-label">备注（选填）</label>
          <textarea
            className="remark-input"
            placeholder="添加备注..."
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            rows={3}
            maxLength={200}
          />
        </div>

        {/* 提交按钮 */}
        <button
          type="submit"
          className={`submit-btn ${type}`}
          disabled={submitting}
        >
          {submitting ? '保存中...' : '保存'}
        </button>
      </form>
    </div>
  );
}

export default AddTransaction;
