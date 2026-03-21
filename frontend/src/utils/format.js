/**
 * 格式化工具函数
 */
import dayjs from 'dayjs';

/**
 * 格式化金额（千分位，保留2位小数）
 * @param {number|string} amount
 * @returns {string}
 */
export const formatMoney = (amount) => {
  const num = parseFloat(amount) || 0;
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/**
 * 格式化日期
 * @param {string|Date} date
 * @param {string} format - 格式，默认 'YYYY-MM-DD'
 * @returns {string}
 */
export const formatDate = (date, format = 'YYYY-MM-DD') => {
  return dayjs(date).format(format);
};

/**
 * 格式化日期为友好显示
 * @param {string|Date} date
 * @returns {string}
 */
export const formatDateFriendly = (date) => {
  const d = dayjs(date);
  const today = dayjs().startOf('day');
  const targetDay = d.startOf('day');

  if (targetDay.isSame(today)) {
    return '今天';
  }
  if (targetDay.isSame(today.subtract(1, 'day'))) {
    return '昨天';
  }
  return d.format('MM月DD日');
};

/**
 * 获取相对月份字符串
 * @param {number} offset - 偏移月数，0=当前月
 * @returns {string} YYYY-MM
 */
export const getRelativeMonth = (offset = 0) => {
  return dayjs().add(offset, 'month').format('YYYY-MM');
};
