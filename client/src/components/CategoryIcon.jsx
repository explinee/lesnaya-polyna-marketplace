import { CATEGORIES } from '../utils/constants';
import './CategoryIcon.scss';

export default function CategoryIcon({ slug, category, size = 'md', className = '' }) {
  const cat = category || CATEGORIES[slug];
  if (!cat?.image) return null;

  return (
    <img
      src={cat.image}
      alt=""
      className={`category-icon category-icon--${size} ${className}`.trim()}
      loading="lazy"
    />
  );
}
