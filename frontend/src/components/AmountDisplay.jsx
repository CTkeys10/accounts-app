/**
 * 金额展示组件
 * 统一格式化金额显示
 */

/**
 * 格式化金额为千分位
 * @param {number|string} amount - 金额
 * @returns {string} 格式化后的金额
 */
export const formatAmount = (amount) => {
  const num = parseFloat(amount) || 0;
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/**
 * 金额展示组件
 * @param {Object} props
 * @param {number|string} props.amount - 金额
 * @param {string} props.type - income | expense
 * @param {string} props.size - small | normal | large
 */
function AmountDisplay({ amount, type, size = 'normal' }) {
  const isIncome = type === 'income';
  const prefix = isIncome ? '+' : '-';

  return (
    <span className={`amount-display ${type} ${size}`}>
      {prefix}¥{formatAmount(amount)}
    </span>
  );
}

export default AmountDisplay;
