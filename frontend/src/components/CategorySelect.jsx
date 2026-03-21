/**
 * 分类选择组件
 * 展示可选的收支类别供用户选择
 */
import { useState, useEffect } from 'react';
import { getCategories } from '../api';
import './CategorySelect.css';

/**
 * 分类选择器
 * @param {Object} props
 * @param {string} props.type - 类别类型：income | expense
 * @param {number|string} props.value - 当前选中的类别ID
 * @param {Function} props.onChange - 选中后的回调
 */
function CategorySelect({ type, value, onChange }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // 加载类别列表
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await getCategories(type);
        setCategories(data);
      } catch (error) {
        console.error('加载类别失败', error);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
  }, [type]);

  if (loading) {
    return <div className="category-loading">加载中...</div>;
  }

  return (
    <div className="category-select">
      {categories.map((cat) => (
        <button
          key={cat.id}
          type="button"
          className={`category-btn ${value === cat.id ? 'selected' : ''}`}
          onClick={() => onChange(cat.id)}
          style={{
            '--cat-color': cat.color,
          }}
        >
          <span className="cat-icon">{cat.icon}</span>
          <span className="cat-name">{cat.name}</span>
        </button>
      ))}
    </div>
  );
}

export default CategorySelect;
