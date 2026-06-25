import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { addToCart } from '../store/slices/cartSlice';
import CategoryIcon from '../components/CategoryIcon';
import { CATEGORIES, formatPrice, getProductMainImage, onImageError } from '../utils/constants';
import Stars from './Stars';
import './ProductCard.scss';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const category = CATEGORIES[product.category];

  const handleAdd = (e) => {
    e.preventDefault();
    dispatch(addToCart(product));
  };

  return (
    <Link to={`/tovar/${product.slug}`} className="product-card">
      <div className="product-card__image-wrap">
        <img
          src={getProductMainImage(product)}
          alt={product.name}
          className="product-card__image"
          loading="lazy"
          onError={onImageError}
        />
        {product.featured && <span className="product-card__badge">Хит</span>}
      </div>
      <div className="product-card__body">
        <span className="product-card__category">
          <CategoryIcon slug={product.category} size="sm" />
          {category?.name}
        </span>
        <h3 className="product-card__title">{product.name}</h3>
        <div className="product-card__rating">
          <Stars rating={product.rating} size="sm" />
          <span>({product.numReviews})</span>
        </div>
        <div className="product-card__footer">
          <span className="product-card__price">{formatPrice(product.price)}</span>
          <button className="product-card__btn" onClick={handleAdd} aria-label="Добавить в корзину">
            В корзину
          </button>
        </div>
      </div>
    </Link>
  );
}
