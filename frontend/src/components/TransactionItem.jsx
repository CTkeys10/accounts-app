/**
 * 账单单项组件
 * 展示单条账单记录的信息
 */
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import './TransactionItem.css';

/**
 * 账单单项
 * @param {Object} props
 * @param {Object} props.transaction - 账单数据
 * @param {Function} props.onDelete - 删除回调
 */
function TransactionItem({ transaction, onDelete }) {
  const navigate = useNavigate();
  const isIncome = transaction.type === 'income';

  // 点击进入详情编辑
  const handleClick = () => {
    navigate(`/transactions/${transaction.id}`);
  };

  // 处理删除
  const handleDelete = (e) => {
    e.stopPropagation();
    if (window.confirm('确定要删除这条账单吗？')) {
      onDelete?.(transaction.id);
    }
  };

  return (
    <div className="transaction-item" onClick={handleClick}>
      {/* 左侧：类别图标 */}
      <div
        className="transaction-icon"
        style={{ backgroundColor: transaction.category_color + '22' }}
      >
        <span style={{ fontSize: '24px' }}>{transaction.category_icon}</span>
      </div>

      {/* 中间：类别名 + 备注 */}
      <div className="transaction-info">
        <div className="transaction-category">{transaction.category_name}</div>
        <div className="transaction-remark">
          {transaction.remark || '无备注'}
        </div>
        <div className="transaction-date">
          {dayjs(transaction.bill_date).format('MM-DD')}
        </div>
      </div>

      {/* 右侧：金额 */}
      <div className="transaction-amount">
        <span className={`amount ${isIncome ? 'income' : 'expense'}`}>
          {isIncome ? '+' : '-'}{transaction.amount}
        </span>
        <button
          className="delete-btn"
          onClick={handleDelete}
          title="删除"
        >
          🗑️
        </button>
      </div>
    </div>
  );
}

export default TransactionItem;
